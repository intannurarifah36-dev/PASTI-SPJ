import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  // Store chat history and active users
  const messages: any[] = [];
  let onlineUsers = 0;

  io.on("connection", (socket) => {
    onlineUsers++;
    console.log("A user connected:", socket.id);
    io.emit("chat:presence", onlineUsers);

    // Send existing messages to the new user
    socket.emit("chat:history", messages);

    socket.on("chat:message", (msg) => {
      const messageWithId = { ...msg, id: Date.now(), timestamp: new Date().toISOString() };
      messages.push(messageWithId);
      if (messages.length > 50) messages.shift();
      io.emit("chat:message", messageWithId);
    });

    socket.on("chat:typing", (data) => {
      socket.broadcast.emit("chat:typing", data);
    });

    socket.on("disconnect", () => {
      onlineUsers--;
      console.log("User disconnected:", socket.id);
      io.emit("chat:presence", onlineUsers);
    });
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
