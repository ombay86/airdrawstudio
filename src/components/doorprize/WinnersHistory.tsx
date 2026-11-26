'use client';

import React, { useState, useMemo } from 'react';
import { WinnerRecord, EventProject } from '@/lib/doorprize-types';
import {
  Trophy,
  Search,
  Download,
  Printer,
  RotateCcw,
  Building2,
  Briefcase,
  Gift,
  Clock,
  Sparkles,
  Globe,
  Send,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { exportWinnersToExcel } from '@/lib/doorprize-excel';
import { reportWinnerToApi, syncAllWinnersToApi } from '@/lib/doorprize-api';
import { printOfficialBeritaAcara, printProjectBeritaAcara } from '@/lib/doorprize-print';

interface WinnersHistoryProps {
  winners: WinnerRecord[];
  setWinners?: React.Dispatch<React.SetStateAction<WinnerRecord[]>>;
  onRevertWinner: (winnerRecordId: string) => void;
  project?: EventProject;
}

export const WinnersHistory: React.FC<WinnersHistoryProps> = ({
  winners,
  setWinners,
  onRevertWinner,
  project,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [prizeFilter, setPrizeFilter] = useState('all');
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Unique prizes in winner records
  const uniquePrizes = useMemo(() => {
    const set = new Set<string>();
    winners.forEach((w) => set.add(w.prizeName));
    return Array.from(set);
  }, [winners]);

  const filteredWinners = useMemo(() => {
    return winners.filter((w) => {
      const matchSearch =
        w.attendeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (w.attendeeOrg && w.attendeeOrg.toLowerCase().includes(searchTerm.toLowerCase())) ||
        w.prizeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        w.prizeSponsor.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchSearch) return false;
      if (prizeFilter !== 'all' && w.prizeName !== prizeFilter) return false;

      return true;
    });
  }, [winners, searchTerm, prizeFilter]);

  const handlePrint = () => {
    if (project) {
      printProjectBeritaAcara(project);
    } else {
      printOfficialBeritaAcara({
        eventName: 'Pengundian Doorprize',
        winners,
      });
    }
  };

  const handleSyncSingleToApi = async (winner: WinnerRecord) => {
    setSyncingId(winner.id);
    const res = await reportWinnerToApi(String(winner.attendeeNo), winner.prizeName);
    setSyncingId(null);
    if (res.ok) {
      if (setWinners) {
        setWinners((prev) =>
          prev.map((w) => (w.id === winner.id ? { ...w, isApiSynced: true, apiSyncMessage: res.message } : w))
        );
      }
      alert(`Berhasil mengirim pemenang ${winner.attendeeName} (#${winner.attendeeNo}) ke server API!`);
    } else {
      alert(`Gagal mengirim ke API: ${res.message}`);
    }
  };

  const handleSyncAllToApi = async () => {
    if (winners.length === 0) return;
    setIsSyncingAll(true);
    const summary = await syncAllWinnersToApi(winners);
    setIsSyncingAll(false);

    if (setWinners) {
      const successIds = new Set(summary.results.filter((r) => r.ok).map((r) => r.id));
      setWinners((prev) =>
        prev.map((w) => (successIds.has(w.id) ? { ...w, isApiSynced: true } : w))
      );
    }

    alert(
      `Hasil Sinkronisasi API Pemenang:\n- Total: ${summary.total}\n- Berhasil: ${summary.success}\n- Gagal/Lewat: ${summary.failed}`
    );
  };

  return (
    <div className="w-full flex flex-col gap-5 max-w-7xl mx-auto">
      {/* 1. Header & Summary */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 flex items-center justify-center text-slate-900 shadow-md shadow-amber-500/20">
            <Trophy className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/60">
                OFFICIAL WINNERS RECORD
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Daftar Pemenang Sah Doorprize
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total {winners.length} tamu telah berhasil memenangkan hadiah doorprize
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={handleSyncAllToApi}
            disabled={isSyncingAll || winners.length === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 text-white text-xs font-black shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            title="Kirim dan sinkronkan semua pemenang yang belum tercatat ke server API"
          >
            {isSyncingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4 text-sky-200" />}
            <span>{isSyncingAll ? 'Menyinkronkan...' : 'Sinkronkan ke API'}</span>
          </button>

          <button
            onClick={() => exportWinnersToExcel(winners)}
            disabled={winners.length === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export ke Excel</span>
          </button>

          <button
            onClick={handlePrint}
            disabled={winners.length === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Berita Acara</span>
          </button>
        </div>
      </div>

      {/* 2. Search & Filter Bar (hidden on print) */}
      <div className="bg-white/95 dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden transition-colors">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari pemenang, instansi, atau hadiah..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {uniquePrizes.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Filter Hadiah:</span>
            <select
              value={prizeFilter}
              onChange={(e) => setPrizeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0b0f19] focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Hadiah ({winners.length})</option>
              {uniquePrizes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 3. Official Winner Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-[#0f172a] border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                <th className="py-3.5 px-4 w-12 text-center">No.</th>
                <th className="py-3.5 px-3 w-20 text-center">No. Tamu</th>
                <th className="py-3.5 px-4">Nama Pemenang</th>
                <th className="py-3.5 px-4">Instansi & Jabatan</th>
                <th className="py-3.5 px-4">Hadiah yang Didapatkan</th>
                <th className="py-3.5 px-4">Sponsor / Donatur</th>
                <th className="py-3.5 px-4 text-center">Waktu Undian</th>
                <th className="py-3.5 px-3 text-center print:hidden">Status API</th>
                <th className="py-3.5 px-3 text-right print:hidden">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 text-xs text-slate-700 dark:text-slate-300">
              {filteredWinners.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400 dark:text-slate-500">
                    <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <span className="text-sm font-semibold">Belum ada pemenang yang tercatat.</span>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Pemenang yang disahkan pada Panggung Undian akan otomatis tersimpan di sini.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredWinners.map((winner, idx) => (
                  <tr key={winner.id} className="hover:bg-blue-50/60 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4 text-center font-bold text-slate-500 dark:text-slate-400">
                      {idx + 1}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300">
                        #{winner.attendeeNo}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-sm text-slate-900 dark:text-white">
                      {winner.attendeeName}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {winner.attendeeOrg || '-'}
                      </div>
                      {winner.attendeePosition && (
                        <div className="text-[11px] text-blue-600 dark:text-sky-400 font-medium">
                          {winner.attendeePosition}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-1.5 font-black text-blue-800 dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-xl border border-blue-200 dark:border-blue-800/60">
                        <Gift className="w-3.5 h-3.5 text-amber-500" />
                        <span>{winner.prizeName}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-600 dark:text-slate-300">
                      {winner.prizeSponsor}
                    </td>

                    <td className="py-3.5 px-4 text-center text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      {winner.timestamp}
                    </td>

                    <td className="py-3.5 px-3 text-center print:hidden">
                      {winner.isApiSynced ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-full"
                          title={winner.apiSyncMessage || 'Tersimpan di API server'}
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          <span>Tersinkron</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSyncSingleToApi(winner)}
                          disabled={syncingId === winner.id}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-300 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-full transition-all cursor-pointer"
                          title="Klik untuk mengirim pemenang ini ke server API"
                        >
                          {syncingId === winner.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3 text-blue-500" />
                          )}
                          <span>Kirim API</span>
                        </button>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-right print:hidden">
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `Batalkan kemenangan untuk ${winner.attendeeName}? Hadiah "${winner.prizeName}" akan dikembalikan ke stok dan tamu dapat diundi lagi.`
                            )
                          ) {
                            onRevertWinner(winner.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                        title="Batalkan Pemenang (Kembalikan ke pool)"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Footer Notice */}
      <div className="hidden print:block mt-8 pt-6 border-t border-slate-300 text-xs text-slate-600">
        <div className="flex justify-between items-end">
          <div>
            <p>Dicetak pada: {new Date().toLocaleString('id-ID')}</p>
            <p className="font-bold">Panitia Afternoon Tea KKB x BIF 2026</p>
          </div>
          <div className="text-center w-48">
            <p className="mb-14">Mengetahui / Mengesahkan,</p>
            <p className="border-t border-slate-800 pt-1 font-bold">( ........................................ )</p>
          </div>
        </div>
      </div>
    </div>
  );
};
