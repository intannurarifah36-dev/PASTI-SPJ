/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Upload, 
  Printer, 
  CheckCircle2, 
  XCircle, 
  Database, 
  CreditCard,
  Info,
  LayoutDashboard,
  RefreshCw,
  Clock,
  Search,
  ExternalLink,
  Plus,
  User,
  Lock,
  Power,
  MessageSquare,
  X,
  Send,
  FileDown,
  Map,
  Download,
  ArrowDown,
  Reply,
  CornerDownRight
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { io, Socket } from 'socket.io-client';
import { useRef } from 'react';
import { GoogleGenAI } from "@google/genai";

/**
 * Utility for Tailwind class merging
 */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type FlowType = 'GUP_TUP' | 'LS_BENDAHARA' | 'LS_PIHAK_KETIGA';

interface Step {
  id: string;
  label: string;
  role: 'SM' | 'BENDAHARA' | 'PPK' | 'PPSPM' | 'KPPN' | 'FINAL' | 'OPERATOR' | 'PIHAK_KETIGA';
  icon?: React.ReactNode;
  next?: string[];
  isDecision?: boolean;
}

import Papa from 'papaparse';

// --- Dashboard Types & Mock Data ---

interface SPJData {
  noSPPSPM: string;
  jenisSPPSPM: string;
  statusSPPSPM: string;
  tanggalSPP: string;
  tanggalSPM: string;
  tanggalSP2D: string;
  status: string;
  uraianSPPSPM: string;
}

const MOCK_DASHBOARD_DATA: SPJData[] = [
  { noSPPSPM: '001/SPP/2024', jenisSPPSPM: 'GUP', statusSPPSPM: 'Selesai', tanggalSPP: '2024-03-01', tanggalSPM: '2024-03-02', tanggalSP2D: '2024-03-03', status: 'Cair', uraianSPPSPM: 'Biaya Operasional Kantor' },
  { noSPPSPM: '002/SPP/2024', jenisSPPSPM: 'LS', statusSPPSPM: 'Proses', tanggalSPP: '2024-03-05', tanggalSPM: '2024-03-06', tanggalSP2D: '-', status: 'Proses', uraianSPPSPM: 'Pengadaan Alat Tulis Kantor' },
  { noSPPSPM: '003/SPP/2024', jenisSPPSPM: 'TUP', statusSPPSPM: 'Ditolak', tanggalSPP: '2024-03-10', tanggalSPM: '-', tanggalSP2D: '-', status: 'Ditolak', uraianSPPSPM: 'Perjalanan Dinas Luar Kota' },
  { noSPPSPM: '004/SPP/2024', jenisSPPSPM: 'LS', statusSPPSPM: 'Selesai', tanggalSPP: '2024-03-12', tanggalSPM: '2024-03-13', tanggalSP2D: '2024-03-14', status: 'Cair', uraianSPPSPM: 'Renovasi Gedung Utama' },
  { noSPPSPM: '005/SPP/2024', jenisSPPSPM: 'GUP', statusSPPSPM: 'Proses', tanggalSPP: '2024-03-15', tanggalSPM: '2024-03-16', tanggalSP2D: '-', status: 'Proses', uraianSPPSPM: 'Konsumsi Rapat Koordinasi' },
  { noSPPSPM: '006/SPP/2024', jenisSPPSPM: 'LS', statusSPPSPM: 'Selesai', tanggalSPP: '2024-03-18', tanggalSPM: '2024-03-19', tanggalSP2D: '2024-03-20', status: 'Cair', uraianSPPSPM: 'Sewa Kendaraan Operasional' },
  { noSPPSPM: '007/SPP/2024', jenisSPPSPM: 'TUP', statusSPPSPM: 'Proses', tanggalSPP: '2024-03-20', tanggalSPM: '2024-03-21', tanggalSP2D: '-', status: 'Proses', uraianSPPSPM: 'Kegiatan Sosialisasi Program' },
  { noSPPSPM: '008/SPP/2024', jenisSPPSPM: 'GUP', statusSPPSPM: 'Selesai', tanggalSPP: '2024-03-22', tanggalSPM: '2024-03-23', tanggalSP2D: '2024-03-24', status: 'Cair', uraianSPPSPM: 'Pembelian Materai dan Perangko' },
  { noSPPSPM: '009/SPP/2024', jenisSPPSPM: 'LS', statusSPPSPM: 'Proses', tanggalSPP: '2024-03-25', tanggalSPM: '2024-03-26', tanggalSP2D: '-', status: 'Proses', uraianSPPSPM: 'Pemeliharaan Jaringan IT' },
  { noSPPSPM: '010/SPP/2024', jenisSPPSPM: 'TUP', statusSPPSPM: 'Ditolak', tanggalSPP: '2024-03-28', tanggalSPM: '-', tanggalSP2D: '-', status: 'Ditolak', uraianSPPSPM: 'Honorarium Narasumber' },
];

// --- Flow Data ---

const FLOW_DATA: Record<FlowType, { title: string; subtitle: string; steps: Step[] }> = {
  GUP_TUP: {
    title: 'ALUR PROSES PENCAIRAN SPJ',
    subtitle: 'GUP/ TUP',
    steps: [
      { id: 'sm_dokumen', label: 'Dokumen SPJ UP/TUP', role: 'SM', icon: <FileText size={18} />, next: ['bend_input_spby'] },
      { id: 'bend_input_spby', label: 'Input SPBY', role: 'BENDAHARA', next: ['bend_validasi_spby'] },
      { id: 'bend_validasi_spby', label: 'Validasi SPBY', role: 'BENDAHARA', next: ['bend_input_spp'] },
      { id: 'bend_input_spp', label: 'Input SPP', role: 'BENDAHARA', next: ['bend_cetak_spp'] },
      { id: 'bend_cetak_spp', label: 'Cetak SPP', role: 'BENDAHARA', icon: <Printer size={18} />, next: ['ppk_approval'] },
      { id: 'ppk_approval', label: 'Approval & Validasi SPP', role: 'PPK', next: ['ppk_adk'] },
      { id: 'ppk_adk', label: 'ADK SPP', role: 'PPK', icon: <Database size={18} />, next: ['ppspm_cetak_spm'] },
      { id: 'ppspm_cetak_spm', label: 'Cetak SPM', role: 'PPSPM', icon: <Printer size={18} />, next: ['ppspm_approval'] },
      { id: 'ppspm_approval', label: 'Approval & Validasi SPM', role: 'PPSPM', next: ['ppspm_adk'] },
      { id: 'ppspm_adk', label: 'ADK SPM', role: 'PPSPM', icon: <Database size={18} />, next: ['kppn_proses'] },
      { id: 'kppn_proses', label: 'Proses KPPN', role: 'KPPN', next: ['kppn_decision'] },
      { id: 'kppn_decision', label: 'Keputusan', role: 'KPPN', isDecision: true, next: ['kppn_terbit_sp2d', 'ppspm_adk'] },
      { id: 'kppn_terbit_sp2d', label: 'Terbit SP2D', role: 'KPPN', icon: <CheckCircle2 size={18} />, next: ['final_cair'] },
      { id: 'final_cair', label: 'Dana cair ke rekening bendahara', role: 'FINAL', icon: <CreditCard size={18} /> },
    ]
  },
  LS_BENDAHARA: {
    title: 'ALUR PROSES PENCAIRAN SPJ',
    subtitle: 'LS BENDAHARA',
    steps: [
      { id: 'sm_dokumen', label: 'Dokumen SPJ', role: 'SM', icon: <FileText size={18} />, next: ['bend_input_spp'] },
      { id: 'bend_input_spp', label: 'Input SPP', role: 'OPERATOR', next: ['bend_cetak_spp'] },
      { id: 'bend_cetak_spp', label: 'Cetak SPP', role: 'OPERATOR', icon: <Printer size={18} />, next: ['ppk_approval'] },
      { id: 'ppk_approval', label: 'Approval & Validasi SPP', role: 'PPK', next: ['ppk_adk'] },
      { id: 'ppk_adk', label: 'ADK SPP', role: 'PPK', icon: <Database size={18} />, next: ['ppspm_cetak_spm'] },
      { id: 'ppspm_cetak_spm', label: 'Cetak SPM', role: 'PPSPM', icon: <Printer size={18} />, next: ['ppspm_approval'] },
      { id: 'ppspm_approval', label: 'Approval & Validasi SPM', role: 'PPSPM', next: ['ppspm_adk'] },
      { id: 'ppspm_adk', label: 'ADK SPM', role: 'PPSPM', icon: <Database size={18} />, next: ['kppn_proses'] },
      { id: 'kppn_proses', label: 'Proses KPPN', role: 'KPPN', next: ['kppn_decision'] },
      { id: 'kppn_decision', label: 'Keputusan', role: 'KPPN', isDecision: true, next: ['kppn_terbit_sp2d', 'ppspm_adk'] },
      { id: 'kppn_terbit_sp2d', label: 'Terbit SP2D', role: 'KPPN', icon: <CheckCircle2 size={18} />, next: ['final_cair_bend'] },
      { id: 'final_cair_bend', label: 'Dana cair ke rekening bendahara', role: 'BENDAHARA', icon: <CreditCard size={18} />, next: ['final_cms'] },
      { id: 'final_cms', label: 'CMS ke penerima', role: 'BENDAHARA', next: ['final_cair'] },
      { id: 'final_cair', label: 'Dana cair', role: 'FINAL', icon: <CheckCircle2 size={18} /> },
    ]
  },
  LS_PIHAK_KETIGA: {
    title: 'ALUR PROSES PENCAIRAN SPJ',
    subtitle: 'LS PIHAK KETIGA',
    steps: [
      { id: 'sm_dokumen', label: 'Dokumen SPJ', role: 'SM', icon: <FileText size={18} />, next: ['bend_input_spp'] },
      { id: 'bend_input_spp', label: 'Input SPP', role: 'OPERATOR', next: ['bend_cetak_spp'] },
      { id: 'bend_cetak_spp', label: 'Cetak SPP', role: 'OPERATOR', icon: <Printer size={18} />, next: ['ppk_approval'] },
      { id: 'ppk_approval', label: 'Approval & Validasi SPP', role: 'PPK', next: ['ppk_adk'] },
      { id: 'ppk_adk', label: 'ADK SPP', role: 'PPK', icon: <Database size={18} />, next: ['ppspm_cetak_spm'] },
      { id: 'ppspm_cetak_spm', label: 'Cetak SPM', role: 'PPSPM', icon: <Printer size={18} />, next: ['ppspm_approval'] },
      { id: 'ppspm_approval', label: 'Approval & Validasi SPM', role: 'PPSPM', next: ['ppspm_adk'] },
      { id: 'ppspm_adk', label: 'ADK SPM', role: 'PPSPM', icon: <Database size={18} />, next: ['kppn_proses'] },
      { id: 'kppn_proses', label: 'Proses KPPN', role: 'KPPN', next: ['kppn_decision'] },
      { id: 'kppn_decision', label: 'Keputusan', role: 'KPPN', isDecision: true, next: ['kppn_terbit_sp2d', 'ppspm_adk'] },
      { id: 'kppn_terbit_sp2d', label: 'Terbit SP2D', role: 'KPPN', icon: <CheckCircle2 size={18} />, next: ['final_info'] },
      { id: 'final_info', label: 'Informasi dana cair', role: 'PIHAK_KETIGA', icon: <Info size={18} /> },
    ]
  }
};

// --- Components ---

const RoleHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="flex flex-col items-center justify-center p-4 border-b border-orange-200 bg-orange-50 h-24">
    <span className="text-sm font-bold text-gray-800 text-center uppercase leading-tight">
      {title}
    </span>
    {subtitle && (
      <span className="text-xs text-gray-500 text-center mt-1">
        {subtitle}
      </span>
    )}
  </div>
);

const StepCard = ({ step }: { step: Step }) => {
  const isDecision = step.isDecision;
  
  if (isDecision) {
    return (
      <div className="flex flex-col items-center my-4 relative w-full px-2">
        <div className="w-20 h-20 bg-orange-500 rotate-45 flex items-center justify-center shadow-lg border-2 border-white">
          <div className="-rotate-45 text-[10px] font-bold text-white text-center px-1">
            Ditolak / Disetujui
          </div>
        </div>
        <div className="flex justify-between w-full mt-4 text-[10px] font-bold text-gray-600">
          <div className="flex items-center gap-1"><XCircle size={12} className="text-red-500" /> Ditolak</div>
          <div className="flex items-center gap-1">Disetujui <CheckCircle2 size={12} className="text-green-500" /></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex items-center gap-2 p-2 rounded-xl shadow-sm border-2 w-auto min-w-fit max-w-[150px] my-2 break-words",
        step.role === 'FINAL' ? 'bg-orange-600 text-white border-orange-700' : 'bg-orange-500 text-white border-white'
      )}
    >
      {step.icon && <div className="flex-shrink-0">{step.icon}</div>}
      <span className="text-[11px] font-bold leading-tight break-words">{step.label}</span>
    </motion.div>
  );
};

const FlowColumn = ({ steps, roleTitle, roleSubtitle }: { role: string; steps: Step[]; roleTitle: string; roleSubtitle?: string }) => (
  <div className="flex flex-col border-r border-orange-200 last:border-r-0 min-h-[600px] bg-white/50">
    <RoleHeader title={roleTitle} subtitle={roleSubtitle} />
    <div className="flex flex-col items-center p-4 flex-grow">
      {steps.map((step, idx) => (
        <React.Fragment key={step.id}>
          <StepCard step={step} />
          {idx < steps.length - 1 && !step.isDecision && (
            <ArrowDown size={16} className="text-gray-400 my-1" />
          )}
        </React.Fragment>
      ))}
    </div>
  </div>
);

const FlowDescription = ({ flowType }: { flowType: FlowType }) => {
  const descriptions: Record<FlowType, React.ReactNode> = {
    GUP_TUP: (
      <div className="space-y-4 text-sm text-gray-700">
        <p className="font-bold text-orange-700">Tahapan Alur GUP/TUP:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><span className="font-semibold">Subject Matter (SM):</span> Menyiapkan dokumen SPJ UP/TUP sebagai dasar pengajuan.</li>
          <li><span className="font-semibold">Bendahara:</span> Melakukan input SPBY (Surat Perintah Bayar), validasi, input SPP (Surat Permintaan Pembayaran), dan mencetak dokumen SPP.</li>
          <li><span className="font-semibold">PPK (Pejabat Pembuat Komitmen):</span> Melakukan approval dan validasi atas SPP yang diajukan, kemudian menghasilkan ADK (Arsip Data Komputer) SPP.</li>
          <li><span className="font-semibold">PPSPM (Pejabat Penandatangan SPM):</span> Mencetak SPM (Surat Perintah Membayar), melakukan approval/validasi, dan menghasilkan ADK SPM.</li>
          <li><span className="font-semibold">KPPN:</span> Memproses ADK SPM. Jika disetujui, akan diterbitkan SP2D (Surat Perintah Pencairan Dana).</li>
          <li><span className="font-semibold">Hasil Akhir:</span> Dana akan dicairkan langsung ke rekening Bendahara untuk dikelola kembali.</li>
        </ul>
      </div>
    ),
    LS_BENDAHARA: (
      <div className="space-y-4 text-sm text-gray-700">
        <p className="font-bold text-orange-700">Tahapan Alur LS Bendahara:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><span className="font-semibold">Subject Matter (SM):</span> Menyiapkan dokumen SPJ.</li>
          <li><span className="font-semibold">Operator Anggaran:</span> Melakukan input SPP, cetak SPP, dan mengunggah dokumen pendukung ke sistem.</li>
          <li><span className="font-semibold">PPK:</span> Melakukan approval dan validasi SPP serta menghasilkan ADK SPP.</li>
          <li><span className="font-semibold">PPSPM:</span> Mencetak SPM, validasi, dan menghasilkan ADK SPM untuk dikirim ke KPPN.</li>
          <li><span className="font-semibold">KPPN:</span> Memproses pengajuan dan menerbitkan SP2D jika dokumen dinyatakan valid.</li>
          <li><span className="font-semibold">Bendahara:</span> Dana cair ke rekening Bendahara, kemudian Bendahara melakukan transfer ke penerima akhir melalui sistem CMS (Cash Management System).</li>
        </ul>
      </div>
    ),
    LS_PIHAK_KETIGA: (
      <div className="space-y-4 text-sm text-gray-700">
        <p className="font-bold text-orange-700">Tahapan Alur LS Pihak Ketiga:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><span className="font-semibold">Subject Matter (SM):</span> Menyiapkan dokumen SPJ sebagai bukti transaksi dengan pihak ketiga.</li>
          <li><span className="font-semibold">Operator Anggaran:</span> Melakukan input dan cetak SPP serta mengunggah dokumen pendukung.</li>
          <li><span className="font-semibold">PPK & PPSPM:</span> Melakukan verifikasi berjenjang (Approval SPP → ADK SPP → Cetak SPM → Approval SPM → ADK SPM).</li>
          <li><span className="font-semibold">KPPN:</span> Memvalidasi ADK SPM dan menerbitkan SP2D.</li>
          <li><span className="font-semibold">Hasil Akhir:</span> Dana dicairkan langsung ke rekening Pihak Ketiga.</li>
        </ul>
      </div>
    )
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-6 bg-orange-50 rounded-2xl border border-orange-100 mt-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <Info className="text-orange-500" size={20} />
        <h3 className="text-lg font-bold text-gray-800">Deskripsi Proses</h3>
      </div>
      {descriptions[flowType]}
    </motion.div>
  );
};

// --- Dashboard Component ---

const DashboardView = ({ 
  data, 
  stats, 
  loading, 
  handleRefresh, 
  isConfiguring, 
  setIsConfiguring, 
  sheetUrl, 
  setSheetUrl,
  isAddModalOpen,
  setIsAddModalOpen,
  newSPJ,
  setNewSPJ,
  handleAddSPJ,
  trackingId,
  setTrackingId,
  handleTrack,
  showTrackingResult,
  setShowTrackingResult,
  trackingResult,
  searchTerm,
  setSearchTerm
}: any) => {
  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter((item: SPJData) => 
      item.noSPPSPM.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.uraianSPPSPM.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  return (
    <div className="space-y-6 relative">
      {/* Add Data Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="bg-blue-700 p-6 text-white flex justify-between items-center">
                <h3 className="text-xl font-bold">Tambah Pengajuan SPJ</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="hover:rotate-90 transition-transform">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddSPJ} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">No. SPP/SPM</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Contoh: 001/SPP/2024"
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.noSPPSPM}
                      onChange={(e) => setNewSPJ({...newSPJ, noSPPSPM: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Jenis SPP/SPM</label>
                    <select 
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.jenisSPPSPM}
                      onChange={(e) => setNewSPJ({...newSPJ, jenisSPPSPM: e.target.value})}
                    >
                      <option value="GUP">GUP</option>
                      <option value="TUP">TUP</option>
                      <option value="LS">LS</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Status SPP/SPM</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: Selesai"
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.statusSPPSPM}
                      onChange={(e) => setNewSPJ({...newSPJ, statusSPPSPM: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Tanggal SPP</label>
                    <input 
                      type="date" 
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.tanggalSPP}
                      onChange={(e) => setNewSPJ({...newSPJ, tanggalSPP: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Tanggal SPM</label>
                    <input 
                      type="date" 
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.tanggalSPM}
                      onChange={(e) => setNewSPJ({...newSPJ, tanggalSPM: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Tanggal SP2D</label>
                    <input 
                      type="date" 
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.tanggalSP2D}
                      onChange={(e) => setNewSPJ({...newSPJ, tanggalSP2D: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Status</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: Cair"
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.status}
                      onChange={(e) => setNewSPJ({...newSPJ, status: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Uraian SPP/SPM</label>
                    <textarea 
                      rows={2}
                      placeholder="Deskripsi..."
                      className="w-full p-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={newSPJ.uraianSPPSPM}
                      onChange={(e) => setNewSPJ({...newSPJ, uraianSPPSPM: e.target.value})}
                    ></textarea>
                  </div>
                </div>
                <button 
                  type="submit"
                  className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={20} />
                  Simpan Pengajuan
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total SPJ Diajukan', value: stats.total, icon: <FileText className="text-blue-500" />, color: 'border-blue-500' },
          { label: 'Sedang Diproses', value: stats.proses, icon: <Clock className="text-yellow-500" />, color: 'border-yellow-500' },
          { label: 'Berhasil Dicairkan', value: stats.selesai, icon: <CheckCircle2 className="text-green-500" />, color: 'border-green-500' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={cn("bg-white rounded-xl p-6 shadow-sm border-l-4 flex items-center justify-between", stat.color)}
          >
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{stat.value}</p>
            </div>
            <div className="opacity-20">{stat.icon}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tracking Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Search size={20} className="text-orange-500" />
            Lacak Status SPP/SPM
          </h3>
          <div className="flex flex-col md:flex-row gap-3">
            <input 
              type="text" 
              placeholder="Masukkan Nomor SPP/SPM..." 
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 bg-gray-50 outline-none text-sm"
            />
            <button 
              onClick={handleTrack}
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-8 rounded-xl transition shadow-md flex items-center justify-center gap-2 text-sm"
            >
              {loading && <RefreshCw className="animate-spin" size={18} />}
              Cek Status
            </button>
          </div>

          <AnimatePresence>
            {showTrackingResult && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-6 overflow-hidden"
              >
                {trackingResult ? (
                  <div className="p-4 bg-orange-50 rounded-xl border border-orange-100 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-orange-900">Status: <span className="text-orange-600">{trackingResult.status}</span></h4>
                        <p className="text-xs text-orange-800 mt-1">No. SPP/SPM: {trackingResult.noSPPSPM}</p>
                      </div>
                      <button onClick={() => setShowTrackingResult(false)} className="text-orange-400 hover:text-orange-600">
                        <X size={18} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-gray-500 uppercase font-bold">Jenis</p>
                        <p className="font-semibold">{trackingResult.jenisSPPSPM}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 uppercase font-bold">Status Dokumen</p>
                        <p className="font-semibold">{trackingResult.statusSPPSPM}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 uppercase font-bold">Tgl SP2D</p>
                        <p className="font-semibold">{trackingResult.tanggalSP2D}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 uppercase font-bold">Uraian</p>
                        <p className="font-semibold truncate">{trackingResult.uraianSPPSPM}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-red-50 rounded-xl border border-red-100 flex justify-between items-center">
                    <div className="flex items-center gap-2 text-red-700 text-sm">
                      <XCircle size={18} />
                      Data tidak ditemukan. Pastikan nomor SPP/SPM benar.
                    </div>
                    <button onClick={() => setShowTrackingResult(false)} className="text-red-400 hover:text-red-600">
                      <X size={18} />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Chart Section */}
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-6">Persentase Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Selesai', value: stats.selesai },
                    { name: 'Proses', value: stats.proses }
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-xs font-medium text-gray-600">Selesai</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className="text-xs font-medium text-gray-600">Proses</span>
            </div>
          </div>
        </div>

        {/* Integration Control */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Database size={20} className="text-blue-500" />
              Integrasi Google Sheets
            </h3>
            <button 
              onClick={() => setIsConfiguring(!isConfiguring)}
              className="text-sm font-bold text-blue-600 hover:underline"
            >
              {isConfiguring ? 'Tutup' : 'Konfigurasi'}
            </button>
          </div>

          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 mb-4">
            <p className="text-xs text-blue-800 leading-relaxed">
              <strong>Status:</strong> {data.length > 3 ? 'Terhubung' : 'Menggunakan Data Simulasi'}
            </p>
          </div>

          {isConfiguring ? (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <h4 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <Info size={16} className="text-blue-500" />
                  Cara Mendapatkan URL CSV:
                </h4>
                <ol className="text-xs text-gray-600 space-y-2 list-decimal ml-4">
                  <li>Buka file Google Sheets Anda.</li>
                  <li>Pastikan urutan kolom adalah: <strong>No. SPP/SPM, Jenis, Status SPP/SPM, Tgl SPP, Tgl SPM, Tgl SP2D, Status, Uraian</strong>.</li>
                  <li>Klik menu <strong>File</strong> &gt; <strong>Share</strong> &gt; <strong>Publish to web</strong>.</li>
                  <li>Pilih tab <strong>Link</strong>, lalu ubah "Entire Document" menjadi sheet yang diinginkan.</li>
                  <li>Ubah "Web page" menjadi <strong>Comma-separated values (.csv)</strong>.</li>
                  <li>Klik <strong>Publish</strong> dan salin link yang muncul.</li>
                </ol>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Tempel URL CSV di sini..." 
                  className="flex-1 p-3 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                />
                <button 
                  onClick={handleRefresh}
                  disabled={loading || !sheetUrl}
                  className="px-6 bg-blue-600 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {loading ? <RefreshCw className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                  Sinkron
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">Data Terkini</p>
                  <p className="text-xs text-gray-500">Terakhir diperbarui: Baru saja</p>
                </div>
              </div>
              <button 
                onClick={handleRefresh}
                className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="text-lg font-bold text-gray-800">Pengajuan Terbaru</h3>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Cari SPJ..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-gray-50 rounded-full text-sm border-none focus:ring-1 focus:ring-blue-500 outline-none w-full md:w-64"
              />
            </div>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-md"
            >
              <Plus size={16} />
              Tambah Data
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-800 font-bold border-b">
                <th className="px-6 py-4">No. SPP/SPM</th>
                <th className="px-6 py-4">Jenis SPP/SPM</th>
                <th className="px-6 py-4">Status SPP/SPM</th>
                <th className="px-6 py-4">Tanggal SPP</th>
                <th className="px-6 py-4">Tanggal SPM</th>
                <th className="px-6 py-4">Tanggal SP2D</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 min-w-[300px]">Uraian SPP/SPM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredData.map((item: SPJData, i: number) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-700">{item.noSPPSPM}</td>
                  <td className="px-6 py-4 text-gray-600">{item.jenisSPPSPM}</td>
                  <td className="px-6 py-4 text-gray-600">{item.statusSPPSPM}</td>
                  <td className="px-6 py-4 text-gray-500">{item.tanggalSPP}</td>
                  <td className="px-6 py-4 text-gray-500">{item.tanggalSPM}</td>
                  <td className="px-6 py-4 text-gray-500">{item.tanggalSP2D}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded text-xs font-bold",
                      item.status.toLowerCase().includes('cair') || item.status.toLowerCase().includes('selesai') ? 'bg-green-100 text-green-700' :
                      item.status.toLowerCase().includes('tolak') ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    )}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{item.uraianSPPSPM}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeFlow, setActiveFlow] = useState<FlowType>('GUP_TUP');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ text: string; sender: string; isBot: boolean; replyTo?: { text: string; sender: string }; timestamp?: string }[]>([]);
  const [aiMessages, setAiMessages] = useState<{ text: string; isBot: boolean }[]>([
    { text: "Halo! Saya Asisten AI Portal. Ada yang bisa saya bantu terkait alur SPJ atau penggunaan portal?", isBot: true }
  ]);
  const [chatMode, setChatMode] = useState<'live' | 'ai'>('live');
  const [onlineCount, setOnlineCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [replyingTo, setReplyingTo] = useState<{ text: string; sender: string } | null>(null);
  const [trackingId, setTrackingId] = useState('');
  const [showTrackingResult, setShowTrackingResult] = useState(false);
  const [trackingResult, setTrackingResult] = useState<SPJData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dashboard State
  const [data, setData] = useState<SPJData[]>(MOCK_DASHBOARD_DATA);
  const [loading, setLoading] = useState(false);
  const [sheetUrl, setSheetUrl] = useState('');
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, typingUsers]);

  useEffect(() => {
    socketRef.current = io();

    socketRef.current.on('chat:message', (msg: any) => {
      setChatMessages(prev => [...prev, msg]);
    });

    socketRef.current.on('chat:history', (history: any[]) => {
      setChatMessages(history);
    });

    socketRef.current.on('chat:presence', (count: number) => {
      setOnlineCount(count);
    });

    socketRef.current.on('chat:typing', (data: { user: string; isTyping: boolean }) => {
      setTypingUsers(prev => ({ ...prev, [data.user]: data.isTyping }));
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const handleTyping = () => {
    if (!socketRef.current) return;
    
    socketRef.current.emit('chat:typing', { user: username || 'User', isTyping: true });
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit('chat:typing', { user: username || 'User', isTyping: false });
    }, 2000);
  };

  const [newSPJ, setNewSPJ] = useState<Partial<SPJData>>({
    noSPPSPM: '',
    jenisSPPSPM: 'GUP',
    statusSPPSPM: 'Proses',
    tanggalSPP: new Date().toISOString().split('T')[0],
    tanggalSPM: '',
    tanggalSP2D: '',
    status: 'Proses',
    uraianSPPSPM: ''
  });

  // Stats calculation
  const stats = useMemo(() => {
    const total = data.length;
    const selesai = data.filter(d => d.status.toLowerCase().includes('cair') || d.status.toLowerCase().includes('selesai')).length;
    const proses = total - selesai;
    return { total, selesai, proses };
  }, [data]);

  const handleRefresh = async () => {
    if (!sheetUrl) return;
    setLoading(true);
    try {
      const response = await fetch(sheetUrl);
      const csvText = await response.text();
      
      Papa.parse(csvText, {
        header: false,
        skipEmptyLines: true,
        complete: (results) => {
          const rows = results.data as string[][];
          if (rows.length > 1) {
            const jsonData: SPJData[] = rows.slice(1)
              .filter(row => row.length >= 4)
              .map((row, index) => ({
                noSPPSPM: row[0] || `SPP-${index}`,
                jenisSPPSPM: row[1] || 'GUP',
                statusSPPSPM: row[2] || 'Proses',
                tanggalSPP: row[3] || '',
                tanggalSPM: row[4] || '',
                tanggalSP2D: row[5] || '',
                status: row[6] || 'Proses',
                uraianSPPSPM: row[7] || ''
              }));
            if (jsonData.length > 0) setData(jsonData);
          }
        },
        error: (error: any) => {
          console.error('Error parsing CSV:', error);
        }
      });
    } catch (error) {
      console.error('Error fetching Google Sheets data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setIsLoggedIn(true);
      setLoading(false);
    }, 1000);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentPage('dashboard');
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    
    if (chatMode === 'live') {
      const msg = {
        text: chatInput,
        sender: username || 'User',
        isBot: false,
        replyTo: replyingTo || undefined
      };
      socketRef.current?.emit('chat:message', msg);
      setChatInput('');
      setReplyingTo(null);
    } else {
      handleAISendMessage();
    }
  };

  const handleAISendMessage = async () => {
    const userMsg = chatInput.trim();
    if (!userMsg) return;

    setAiMessages(prev => [...prev, { text: userMsg, isBot: false }]);
    setChatInput('');
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = "gemini-3-flash-preview";
      
      const systemInstruction = `
        Anda adalah asisten AI untuk "Portal Monitoring & Tracking SPJ".
        Tugas Anda adalah membantu pengguna memahami alur pencairan dana (SPJ).
        
        Konteks Portal:
        1. GUP/TUP: Alur untuk Ganti Uang Persediaan / Tambahan Uang Persediaan. Melibatkan SM, Bendahara, PPK, PPSPM, dan KPPN.
        2. LS Bendahara: Pembayaran Langsung melalui Bendahara.
        3. LS Pihak Ketiga: Pembayaran Langsung ke rekening rekanan/pihak ketiga.
        
        Fitur Portal:
        - Dashboard: Menampilkan statistik total SPJ, Selesai, dan Proses.
        - Tracking: Pengguna bisa melacak status SPJ dengan nomor SPP/SPM.
        - Informasi: Berisi link Sinaran, Panduan Kelengkapan SPJ, Scanan SPJ, dan Panduan Portal.
        
        Jawablah dengan ramah, profesional, dan ringkas dalam Bahasa Indonesia.
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: userMsg,
        config: {
          systemInstruction: systemInstruction,
        },
      });

      const aiText = response.text || "Maaf, saya sedang mengalami kendala teknis. Silakan coba lagi nanti.";
      setAiMessages(prev => [...prev, { text: aiText, isBot: true }]);
    } catch (error) {
      console.error("AI Error:", error);
      setAiMessages(prev => [...prev, { text: "Terjadi kesalahan saat menghubungi asisten AI.", isBot: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleTrack = () => {
    if (!trackingId) return;
    setLoading(true);
    setTimeout(() => {
      const result = data.find(item => 
        item.noSPPSPM.toLowerCase().includes(trackingId.toLowerCase())
      );
      setTrackingResult(result || null);
      setShowTrackingResult(true);
      setLoading(false);
    }, 800);
  };

  const handleAddSPJ = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSPJ.noSPPSPM) return;
    
    const spjToAdd: SPJData = {
      noSPPSPM: newSPJ.noSPPSPM || '',
      jenisSPPSPM: newSPJ.jenisSPPSPM || 'GUP',
      statusSPPSPM: newSPJ.statusSPPSPM || 'Proses',
      tanggalSPP: newSPJ.tanggalSPP || '',
      tanggalSPM: newSPJ.tanggalSPM || '',
      tanggalSP2D: newSPJ.tanggalSP2D || '',
      status: newSPJ.status || 'Proses',
      uraianSPPSPM: newSPJ.uraianSPPSPM || ''
    };

    setData([spjToAdd, ...data]);
    setIsAddModalOpen(false);
    setNewSPJ({
      noSPPSPM: '',
      jenisSPPSPM: 'GUP',
      statusSPPSPM: 'Proses',
      tanggalSPP: new Date().toISOString().split('T')[0],
      tanggalSPM: '',
      tanggalSP2D: '',
      status: 'Proses',
      uraianSPPSPM: ''
    });
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center relative bg-blue-900 font-sans">
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md z-10 mx-4"
        >
          <div className="text-center mb-8">
            <div className="bg-orange-800 text-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <FileText size={40} />
            </div>
            <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight text-center">PASTI SPJ</h1>
            <p className="text-sm text-gray-500 mt-2 font-medium text-center">Portal Akses Status Terintegrasi Informasi SPJ</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">NIP / Username</label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 text-gray-400" size={18} />
                <input 
                  type="text" 
                  required 
                  placeholder="Masukkan NIP Anda" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-lg bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-gray-400" size={18} />
                <input 
                  type="password" 
                  required 
                  placeholder="Masukkan Password" 
                  className="w-full pl-12 pr-4 py-3 rounded-lg bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-700 hover:bg-orange-800 text-white font-bold py-3 px-4 rounded-lg transition duration-300 shadow-md flex items-center justify-center gap-2"
            >
              {loading && <RefreshCw className="animate-spin" size={18} />}
              Masuk ke Portal
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-blue-900 text-white flex flex-col shadow-xl md:min-h-screen">
        <div className="p-6 flex items-center justify-center border-b border-blue-800">
          <FileText className="mr-3 text-yellow-400" size={24} />
          <span className="text-xl font-bold tracking-wider">PASTI SPJ</span>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
            { id: 'alur', label: 'Alur Pencairan', icon: <Map size={20} /> },
            { id: 'status', label: 'Status Pencairan', icon: <Search size={20} /> },
            { id: 'informasi', label: 'Info & Panduan', icon: <Info size={20} /> },
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={cn(
                "w-full flex items-center text-left py-3 px-4 rounded-lg transition font-semibold",
                currentPage === item.id ? "bg-blue-800 text-white" : "text-blue-200 hover:bg-blue-800 hover:text-white"
              )}
            >
              <span className="mr-3">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-blue-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-white text-blue-900 flex items-center justify-center font-bold">
                {username ? username[0].toUpperCase() : 'A'}
              </div>
              <div className="ml-3">
                <p className="text-sm font-bold truncate w-24">{username || 'Admin'}</p>
                <p className="text-xs text-blue-300">Pegawai</p>
              </div>
            </div>
            <button onClick={handleLogout} className="text-red-400 hover:text-red-300" title="Keluar">
              <Power size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto h-screen">
        <header className="flex justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 capitalize">
              {currentPage === 'dashboard' ? 'Dashboard Utama' : 
               currentPage === 'alur' ? 'Alur Pencairan' : 
               currentPage === 'status' ? 'Status Pencairan' : 'Informasi & Panduan'}
            </h2>
            <p className="text-sm text-gray-500">Selamat datang kembali di sistem terintegrasi SPJ.</p>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-sm font-semibold text-gray-600">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {currentPage === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <DashboardView 
                data={data} 
                stats={stats} 
                loading={loading} 
                handleRefresh={handleRefresh}
                isConfiguring={isConfiguring}
                setIsConfiguring={setIsConfiguring}
                sheetUrl={sheetUrl}
                setSheetUrl={setSheetUrl}
                isAddModalOpen={isAddModalOpen}
                setIsAddModalOpen={setIsAddModalOpen}
                newSPJ={newSPJ}
                setNewSPJ={setNewSPJ}
                handleAddSPJ={handleAddSPJ}
                trackingId={trackingId}
                setTrackingId={setTrackingId}
                handleTrack={handleTrack}
                showTrackingResult={showTrackingResult}
                setShowTrackingResult={setShowTrackingResult}
                trackingResult={trackingResult}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
              />
            </motion.div>
          )}

          {currentPage === 'alur' && (
            <motion.div 
              key="alur"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
            >
              {/* Navigation Tabs */}
              <div className="flex justify-center gap-2 p-4 bg-blue-50 border-b border-blue-100">
                {(Object.keys(FLOW_DATA) as FlowType[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => setActiveFlow(key)}
                    className={cn(
                      "px-6 py-2 rounded-full text-xs font-bold transition-all duration-200",
                      activeFlow === key 
                        ? 'bg-blue-600 text-white shadow-md scale-105' 
                        : 'bg-white text-blue-600 border border-blue-200 hover:bg-blue-50'
                    )}
                  >
                    {FLOW_DATA[key].subtitle}
                  </button>
                ))}
              </div>

              {/* Flow Grid */}
              <div className={cn(
                "grid grid-cols-1 bg-gray-50/30 overflow-x-auto",
                (activeFlow === 'LS_BENDAHARA' || activeFlow === 'LS_PIHAK_KETIGA') ? "md:grid-cols-6" : "md:grid-cols-5"
              )}>
                <FlowColumn 
                  role="SM" 
                  roleTitle="Subject Matter" 
                  roleSubtitle="(SM)" 
                  steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'SM')} 
                />
                
                {activeFlow === 'LS_BENDAHARA' ? (
                  <>
                    <FlowColumn 
                      role="OPERATOR" 
                      roleTitle="Operator Anggaran" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'OPERATOR')} 
                    />
                    <FlowColumn 
                      role="PPK" 
                      roleTitle="PPK" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPK')} 
                    />
                    <FlowColumn 
                      role="PPSPM" 
                      roleTitle="PPSPM" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPSPM')} 
                    />
                    <FlowColumn 
                      role="KPPN" 
                      roleTitle="KPPN" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'KPPN')} 
                    />
                    <FlowColumn 
                      role="BENDAHARA" 
                      roleTitle="Bendahara" 
                      steps={[...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'BENDAHARA'), ...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'FINAL')]} 
                    />
                  </>
                ) : activeFlow === 'LS_PIHAK_KETIGA' ? (
                  <>
                    <FlowColumn 
                      role="OPERATOR" 
                      roleTitle="Operator Anggaran" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'OPERATOR')} 
                    />
                    <FlowColumn 
                      role="PPK" 
                      roleTitle="PPK" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPK')} 
                    />
                    <FlowColumn 
                      role="PPSPM" 
                      roleTitle="PPSPM" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPSPM')} 
                    />
                    <FlowColumn 
                      role="KPPN" 
                      roleTitle="KPPN" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'KPPN')} 
                    />
                    <FlowColumn 
                      role="PIHAK_KETIGA" 
                      roleTitle="Pihak Ketiga" 
                      steps={[...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PIHAK_KETIGA'), ...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'FINAL')]} 
                    />
                  </>
                ) : (
                  <>
                    <FlowColumn 
                      role="BENDAHARA" 
                      roleTitle={activeFlow === 'GUP_TUP' ? "Bendahara" : "Operator Anggaran"} 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'BENDAHARA')} 
                    />
                    <FlowColumn 
                      role="PPK" 
                      roleTitle="PPK" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPK')} 
                    />
                    <FlowColumn 
                      role="PPSPM" 
                      roleTitle="PPSPM" 
                      steps={FLOW_DATA[activeFlow].steps.filter(s => s.role === 'PPSPM')} 
                    />
                    <FlowColumn 
                      role="KPPN" 
                      roleTitle="KPPN" 
                      steps={[...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'KPPN'), ...FLOW_DATA[activeFlow].steps.filter(s => s.role === 'FINAL')]} 
                    />
                  </>
                )}
              </div>

              {/* Description Section */}
              <div className="p-8 bg-white border-t border-gray-100">
                <FlowDescription flowType={activeFlow} />
              </div>
            </motion.div>
          )}

          {currentPage === 'status' && (
            <motion.div 
              key="status"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 max-w-3xl mx-auto"
            >
              <div className="text-center mb-6">
                <Search className="mx-auto text-5xl text-blue-500 mb-4" size={64} />
                <h3 className="text-2xl font-bold text-gray-800">Lacak Status Dokumen SPJ</h3>
                <p className="text-gray-500 text-sm mt-2">Masukkan Nomor Registrasi / NIP untuk melihat posisi berkas Anda.</p>
              </div>

              <div className="flex flex-col md:flex-row gap-3 mb-6">
                <input 
                  type="text" 
                  placeholder="Contoh: REG-2603-001" 
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 bg-gray-50 outline-none"
                />
                <button 
                  onClick={handleTrack}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition shadow-md flex items-center justify-center gap-2"
                >
                  {loading && <RefreshCw className="animate-spin" size={18} />}
                  Lacak Berkas
                </button>
              </div>

              {showTrackingResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 border-t pt-6"
                >
                  {trackingResult ? (
                    <div className="space-y-6">
                      <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                        <h4 className="font-bold text-blue-900 text-lg mb-2">Detail Pengajuan: <span className="text-blue-600">{trackingResult.noSPPSPM}</span></h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500 uppercase font-bold text-xs">Jenis</p>
                            <p className="font-semibold text-blue-800">{trackingResult.jenisSPPSPM}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 uppercase font-bold text-xs">Status Dokumen</p>
                            <p className="font-semibold text-blue-800">{trackingResult.statusSPPSPM}</p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-gray-500 uppercase font-bold text-xs">Uraian</p>
                            <p className="font-semibold text-blue-800">{trackingResult.uraianSPPSPM}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="relative">
                        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-blue-100"></div>
                        <div className="space-y-8 relative">
                          {[
                            { label: 'SPP Terbit', date: trackingResult.tanggalSPP, done: !!trackingResult.tanggalSPP },
                            { label: 'SPM Terbit', date: trackingResult.tanggalSPM, done: !!trackingResult.tanggalSPM },
                            { label: 'SP2D Terbit', date: trackingResult.tanggalSP2D, done: trackingResult.tanggalSP2D !== '-' },
                            { label: 'Dana Cair', date: trackingResult.tanggalSP2D, done: trackingResult.status.toLowerCase().includes('cair') }
                          ].map((step, i) => (
                            <div key={i} className="flex items-center ml-1">
                              <div className={cn(
                                "w-6 h-6 rounded-full flex items-center justify-center z-10",
                                step.done ? "bg-green-500 text-white" : "bg-gray-200 text-gray-400"
                              )}>
                                {step.done ? <CheckCircle2 size={14} /> : <div className="w-2 h-2 rounded-full bg-current"></div>}
                              </div>
                              <div className="ml-4">
                                <p className={cn("font-bold text-sm", step.done ? "text-gray-800" : "text-gray-400")}>{step.label}</p>
                                {step.date && step.date !== '-' && <p className="text-xs text-gray-500">{step.date}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <p className="text-center text-sm text-gray-600 mt-6 bg-yellow-50 p-3 rounded text-yellow-800 border border-yellow-200">
                        <Info className="inline mr-1" size={16} />
                        Status saat ini: <strong>{trackingResult.status}</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-red-50 p-6 rounded-xl border border-red-100 text-center">
                      <XCircle className="mx-auto text-red-500 mb-2" size={32} />
                      <p className="text-red-800 font-bold">Data tidak ditemukan</p>
                      <p className="text-red-600 text-sm">Pastikan nomor SPP/SPM yang Anda masukkan sudah benar.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {currentPage === 'informasi' && (
            <motion.div 
              key="informasi"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {[
                { title: 'Sinaran', icon: <ExternalLink className="text-blue-600" />, bg: 'bg-blue-100', url: 'https://linktr.ee/rina2171', isLink: true },
                { title: 'Panduan Kelengkapan SPJ', icon: <FileDown className="text-green-600" />, bg: 'bg-green-100', url: 'https://drive.google.com/file/d/1eGKA8VAlW-_96HaBaJBbY2m4LNg5s10A/view', isLink: false },
                { title: 'Scanan SPJ', icon: <Upload className="text-orange-600" />, bg: 'bg-orange-100', url: 'https://drive.google.com/drive/folders/1nHv4eW8CZKWPs4kouUduWdO8zfneNq4z?usp=sharing', isLink: false },
                { title: 'Panduan Penggunaan Portal', icon: <FileDown className="text-purple-600" />, bg: 'bg-purple-100', url: 'https://docs.google.com/document/d/16wNt1ZBh8y8uCxPh4IUbapXyV9NlVMhO/edit?rtpof=true', isLink: false },
              ].map((doc, i) => (
                <div 
                  key={i} 
                  onClick={() => doc.url !== '#' && window.open(doc.url, '_blank')}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition cursor-pointer group"
                >
                  <div className={cn("p-3 rounded-xl mr-4 group-hover:scale-110 transition-transform", doc.bg)}>
                    {doc.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800">{doc.title}</h4>
                  </div>
                  {doc.isLink ? <ExternalLink size={18} className="text-gray-400" /> : <Download size={18} className="text-gray-400" />}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Chatbot */}
      <button 
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-6 right-6 bg-blue-600 text-white w-14 h-14 rounded-full shadow-2xl flex items-center justify-center z-50 hover:scale-110 transition-transform"
      >
        <MessageSquare size={24} />
      </button>

      <AnimatePresence>
        {isChatOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 right-6 w-80 bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border z-50"
          >
            <div className="bg-blue-700 text-white p-4 flex justify-between items-center">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <div className={cn("w-2 h-2 rounded-full", chatMode === 'live' ? "bg-green-400 animate-pulse" : "bg-purple-400")}></div>
                  <h4 className="font-bold text-sm">{chatMode === 'live' ? 'Live Chat Portal' : 'AI Assistant'}</h4>
                </div>
                <span className="text-[10px] text-blue-200 mt-0.5">
                  {chatMode === 'live' ? `${onlineCount} User Online` : 'Powered by Gemini'}
                </span>
              </div>
              <button onClick={() => setIsChatOpen(false)}><X size={18} /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b text-xs font-medium">
              <button 
                onClick={() => setChatMode('live')}
                className={cn("flex-1 py-2 text-center transition", chatMode === 'live' ? "bg-white text-blue-600 border-b-2 border-blue-600" : "bg-gray-50 text-gray-500 hover:bg-gray-100")}
              >
                Live Chat
              </button>
              <button 
                onClick={() => setChatMode('ai')}
                className={cn("flex-1 py-2 text-center transition", chatMode === 'ai' ? "bg-white text-blue-600 border-b-2 border-blue-600" : "bg-gray-50 text-gray-500 hover:bg-gray-100")}
              >
                Asisten AI
              </button>
            </div>

            <div className="p-4 h-64 overflow-y-auto bg-gray-50 flex flex-col space-y-3">
              {chatMode === 'live' ? (
                <>
                  {chatMessages.length === 0 && (
                    <p className="text-xs text-gray-400 text-center mt-10">Belum ada pesan. Mulai percakapan!</p>
                  )}
                  {chatMessages.map((msg, i) => {
                    const isMe = msg.sender === (username || 'User');
                    return (
                      <div key={i} className={cn("flex flex-col group", isMe ? "items-end" : "items-start")}>
                        <div className="flex items-center gap-2 mb-1 px-1">
                          {!isMe && <span className="text-[10px] text-gray-400">{msg.sender}</span>}
                          <button 
                            onClick={() => setReplyingTo({ text: msg.text, sender: msg.sender })}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-blue-600"
                            title="Balas"
                          >
                            <Reply size={12} />
                          </button>
                          {isMe && <span className="text-[10px] text-gray-400">{msg.sender}</span>}
                        </div>
                        
                        {msg.replyTo && (
                          <div className={cn(
                            "text-[10px] py-1 px-2 mb-1 border-l-2 bg-gray-100 text-gray-500 max-w-[70%] truncate rounded-r-md flex items-center gap-1",
                            isMe ? "border-blue-400" : "border-gray-300"
                          )}>
                            <CornerDownRight size={10} />
                            <span className="font-semibold">{msg.replyTo.sender}:</span> {msg.replyTo.text}
                          </div>
                        )}

                        <div className={cn(
                          "text-sm py-2 px-3 rounded-lg shadow-sm max-w-[85%]",
                          isMe ? "bg-blue-600 text-white rounded-tr-none" : "bg-white text-gray-800 border border-gray-100 rounded-tl-none"
                        )}>
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                  
                  {Object.entries(typingUsers).map(([user, isTyping]) => (
                    isTyping && user !== (username || 'User') && (
                      <div key={user} className="flex items-center gap-2 text-[10px] text-gray-400 italic animate-pulse">
                        <div className="flex gap-0.5">
                          <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                          <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                        {user} sedang mengetik...
                      </div>
                    )
                  ))}
                </>
              ) : (
                <>
                  {aiMessages.map((msg, i) => (
                    <div key={i} className={cn("flex", msg.isBot ? "justify-start" : "justify-end")}>
                      <div className={cn(
                        "text-sm py-2 px-3 rounded-lg shadow-sm max-w-[85%]",
                        msg.isBot ? "bg-purple-100 text-purple-900 rounded-tl-none" : "bg-blue-600 text-white rounded-tr-none"
                      )}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-purple-50 p-2 rounded-lg flex gap-1 items-center">
                        <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-75"></div>
                        <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-150"></div>
                      </div>
                    </div>
                  )}
                </>
              )}
              <div ref={chatEndRef} />
            </div>
            
            {replyingTo && (
              <div className="px-4 py-2 bg-blue-50 border-t border-blue-100 flex justify-between items-center">
                <div className="flex flex-col truncate pr-4">
                  <span className="text-[10px] font-bold text-blue-700">Membalas {replyingTo.sender}</span>
                  <span className="text-[10px] text-blue-600 truncate italic">"{replyingTo.text}"</span>
                </div>
                <button onClick={() => setReplyingTo(null)} className="text-blue-400 hover:text-blue-600">
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="p-3 bg-white border-t flex gap-2">
              <input 
                type="text" 
                placeholder="Ketik..." 
                className="flex-1 text-sm outline-none px-2 py-1"
                value={chatInput}
                onChange={(e) => {
                  setChatInput(e.target.value);
                  handleTyping();
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <button onClick={handleSendMessage} className="text-blue-600"><Send size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
