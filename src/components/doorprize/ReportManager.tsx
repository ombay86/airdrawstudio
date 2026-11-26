'use client';

import React, { useState } from 'react';
import { EventProject } from '@/lib/doorprize-types';
import {
  exportWinnersToExcel,
  exportAttendeesToExcel,
  exportPrizesToExcel,
  exportFullEventReportToExcel,
} from '@/lib/doorprize-excel';
import { exportProjectToJson } from '@/lib/doorprize-projects';
import { printProjectBeritaAcara } from '@/lib/doorprize-print';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Trophy,
  Users,
  Gift,
  FileText,
  Calendar,
  CheckCircle2,
  Sparkles,
  Building2,
  ShieldCheck,
} from 'lucide-react';

interface ReportManagerProps {
  project: EventProject;
}

export const ReportManager: React.FC<ReportManagerProps> = ({ project }) => {
  const [witness1, setWitness1] = useState('Saksi 1');
  const [witness2, setWitness2] = useState('Saksi 2');
  const [chairman, setChairman] = useState('Ketua Panitia');

  const totalAttendees = project.attendees.length;
  const totalPresent = project.attendees.filter((a) => a.isPresent).length;
  const totalPrizes = project.prizes.reduce((sum, p) => sum + p.totalQty, 0);
  const totalRemainingPrizes = project.prizes.reduce((sum, p) => sum + p.remainingQty, 0);
  const totalWinners = project.winners.length;

  const handlePrint = () => {
    printProjectBeritaAcara(project, { witness1, witness2, chairman });
  };

  return (
    <div className="w-full flex flex-col gap-6 max-w-7xl mx-auto">
      {/* 1. Header Banner */}
      <div className="bg-white dark:bg-[#111827] rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4 print:hidden transition-colors">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-wider bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800/60">
                PUSAT LAPORAN & BERITA ACARA
              </span>
              <span className="text-xs text-slate-400 font-bold">
                {project.name}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              Unduh Laporan & Cetak Berita Acara
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dokumentasi resmi hasil pengundian doorprize format Excel (.xlsx) dan Berita Acara siap cetak/PDF
            </p>
          </div>
        </div>

        {/* Quick Print Button */}
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Berita Acara Resmi (PDF)</span>
        </button>
      </div>

      {/* 2. Download Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* Card 1: Full Master Report */}
        <div className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white rounded-3xl p-5 border border-indigo-500/30 shadow-lg flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-amber-300 mb-3">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
              PAKET LENGKAP
            </span>
            <h3 className="text-base font-extrabold mt-1">Laporan Lengkap Master (4-in-1)</h3>
            <p className="text-xs text-blue-100/80 mt-1 leading-relaxed">
              Semua sheet (Ringkasan, Pemenang, Rekap Hadiah, dan Kehadiran) dalam 1 file Excel.
            </p>
          </div>
          <button
            onClick={() => exportFullEventReportToExcel(project)}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Master Excel</span>
          </button>
        </div>

        {/* Card 2: Winners Log */}
        <div className="bg-white dark:bg-[#111827] rounded-3xl p-5 border border-amber-200 dark:border-amber-900/50 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-700 dark:text-amber-400 mb-3">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
              DATA PEMENANG
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">Daftar Sah Pemenang</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Daftar {totalWinners} pemenang sah doorprize beserta sponsor hadiah dan jam undian.
            </p>
          </div>
          <button
            onClick={() => exportWinnersToExcel(project.winners, project.name)}
            disabled={totalWinners === 0}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Excel Pemenang</span>
          </button>
        </div>

        {/* Card 3: Prizes Audit */}
        <div className="bg-white dark:bg-[#111827] rounded-3xl p-5 border border-blue-200 dark:border-blue-900/50 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-700 dark:text-sky-300 mb-3">
              <Gift className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
              ALOKASI HADIAH
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">Rekap Kuota Hadiah</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Status {totalPrizes} hadiah: kuota awal, jumlah sudah keluar, dan sisa stok.
            </p>
          </div>
          <button
            onClick={() => exportPrizesToExcel(project.prizes, project.name)}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Excel Hadiah</span>
          </button>
        </div>

        {/* Card 4: Attendance Roster */}
        <div className="bg-white dark:bg-[#111827] rounded-3xl p-5 border border-emerald-200 dark:border-emerald-900/50 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400 mb-3">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
              DAFTAR KEHADIRAN
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">Status Kehadiran Tamu</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Roster {totalPresent}/{totalAttendees} tamu hadir dan riwayat status undian masing-masing.
            </p>
          </div>
          <button
            onClick={() => exportAttendeesToExcel(project.attendees, project.name)}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Excel Kehadiran</span>
          </button>
        </div>
      </div>

      {/* 3. Official Deed / Printable Section */}
      <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-sm print:border-none print:shadow-none print:p-0 transition-colors">
        {/* Print Header */}
        <div className="border-b-2 border-slate-800 dark:border-slate-700 pb-6 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {project.config?.logoUrl ? (
              <img
                src={project.config.logoUrl}
                alt="Logo"
                className="max-h-16 max-w-[200px] object-contain"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black text-xl">
                {project.config.eventBadge || 'KKB'}
              </div>
            )}
            <div>
              <span className="text-xs uppercase font-extrabold tracking-widest text-blue-700 dark:text-sky-400">
                BERITA ACARA RESMI PENGUNDIAN DOORPRIZE
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {project.config.eventName || project.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {project.config.eventSubtitle || 'Official Lucky Draw Record'} • Dicetak pada: {new Date().toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <div className="text-right print:text-left">
            <span className="text-xs font-bold text-slate-400 block">Total Pemenang Disahkan:</span>
            <span className="text-3xl font-black text-slate-900 dark:text-white">{totalWinners} Tamu</span>
          </div>
        </div>

        {/* Narrative / Context */}
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
          Pada hari ini, bertempat di lokasi pelaksanaan kegiatan <b>{project.name}</b>, telah diselenggarakan pengundian doorprize secara acak dan sah dengan data pemenang sebagai berikut:
        </p>

        {/* Official Winners Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 mb-8">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0f172a] text-slate-800 dark:text-slate-200 font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-3 w-12 text-center">No.</th>
                <th className="py-3 px-3 w-20 text-center">No. Tamu</th>
                <th className="py-3 px-4">Nama Pemenang</th>
                <th className="py-3 px-4">Instansi / Perusahaan</th>
                <th className="py-3 px-4">Jabatan</th>
                <th className="py-3 px-4 font-black text-blue-900 dark:text-sky-300">Hadiah Dimenangkan</th>
                <th className="py-3 px-4">Sponsor</th>
                <th className="py-3 px-3 text-center">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {project.winners.length > 0 ? (
                project.winners.map((win, idx) => (
                  <tr key={win.id} className={idx % 2 === 0 ? 'bg-white dark:bg-[#111827]' : 'bg-slate-50/50 dark:bg-[#0b0f19]'}>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-500 dark:text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 text-center font-black text-blue-600 dark:text-sky-400 bg-blue-50/50 dark:bg-blue-950/40 rounded">
                      #{win.attendeeNo}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">{win.attendeeName}</td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{win.attendeeOrg || '-'}</td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{win.attendeePosition || '-'}</td>
                    <td className="py-2.5 px-4 font-extrabold text-blue-700 dark:text-sky-300">{win.prizeName}</td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{win.prizeSponsor}</td>
                    <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">{win.timestamp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 dark:text-slate-500 font-semibold">
                    Belum ada riwayat pemenang yang diundi untuk event ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Verification Signatures */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 italic">
            Demikian Berita Acara ini dibuat dengan sebenarnya dan disahkan oleh pihak-pihak terkait:
          </p>

          <div className="grid grid-cols-3 gap-6 text-center">
            {/* Saksi 1 */}
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-16">Saksi I</p>
              <input
                type="text"
                value={witness1}
                onChange={(e) => setWitness1(e.target.value)}
                className="w-full text-center text-xs font-extrabold text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700 pb-1 focus:outline-none focus:border-blue-500 bg-transparent"
              />
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">(Tanda Tangan & Nama Terang)</span>
            </div>

            {/* Saksi 2 */}
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-16">Saksi II</p>
              <input
                type="text"
                value={witness2}
                onChange={(e) => setWitness2(e.target.value)}
                className="w-full text-center text-xs font-extrabold text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700 pb-1 focus:outline-none focus:border-blue-500 bg-transparent"
              />
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">(Tanda Tangan & Nama Terang)</span>
            </div>

            {/* Ketua Panitia */}
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-16">Ketua Penyelenggara</p>
              <input
                type="text"
                value={chairman}
                onChange={(e) => setChairman(e.target.value)}
                className="w-full text-center text-xs font-extrabold text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700 pb-1 focus:outline-none focus:border-blue-500 bg-transparent"
              />
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">(Tanda Tangan & Nama Terang)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
