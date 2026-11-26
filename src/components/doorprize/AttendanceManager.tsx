'use client';

import React, { useState, useMemo, useRef } from 'react';
import { Attendee } from '@/lib/doorprize-types';
import {
  Users,
  Search,
  CheckSquare,
  Square,
  Upload,
  Download,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle,
  Trophy,
  Filter,
  RefreshCw,
  Building2,
  Briefcase,
  Globe,
  Sparkles,
} from 'lucide-react';
import { exportAttendeesToExcel, parseAttendeeExcel } from '@/lib/doorprize-excel';
import { ApiSyncModal } from './ApiSyncModal';
import { DEFAULT_ATTENDEES } from '@/lib/doorprize-defaults';

interface AttendanceManagerProps {
  attendees: Attendee[];
  setAttendees: React.Dispatch<React.SetStateAction<Attendee[]>>;
}

export const AttendanceManager: React.FC<AttendanceManagerProps> = ({
  attendees,
  setAttendees,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent' | 'winner'>('all');
  const [classificationFilter, setClassificationFilter] = useState<string>('all');

  // Modal for add/edit
  const [editingAttendee, setEditingAttendee] = useState<Attendee | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isApiSyncModalOpen, setIsApiSyncModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formClassification, setFormClassification] = useState('Reguler');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Statistics
  const total = attendees.length;
  const presentCount = attendees.filter((a) => a.isPresent && !a.isWinner).length;
  const absentCount = attendees.filter((a) => !a.isPresent).length;
  const winnerCount = attendees.filter((a) => a.isWinner).length;

  // Filtered list
  const filteredAttendees = useMemo(() => {
    return attendees.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.organization && a.organization.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (a.position && a.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
        String(a.no).includes(searchTerm);

      if (!matchSearch) return false;

      if (statusFilter === 'present' && (!a.isPresent || a.isWinner)) return false;
      if (statusFilter === 'absent' && a.isPresent) return false;
      if (statusFilter === 'winner' && !a.isWinner) return false;

      if (classificationFilter !== 'all' && a.classification !== classificationFilter) {
        return false;
      }

      return true;
    });
  }, [attendees, searchTerm, statusFilter, classificationFilter]);

  // Actions
  const toggleAttendance = (id: string) => {
    setAttendees((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isPresent: !a.isPresent } : a))
    );
  };

  const setAllAttendance = (present: boolean) => {
    setAttendees((prev) => prev.map((a) => ({ ...a, isPresent: present })));
  };

  const handleLoadSampleAttendees = () => {
    if (
      confirm(
        `Isi daftar peserta dengan ${DEFAULT_ATTENDEES.length} sampel data tamu yang siap diundi? Semua peserta akan ditandai berstatus Hadir.`
      )
    ) {
      const sample = DEFAULT_ATTENDEES.map((a) => ({
        ...a,
        isPresent: true,
        isWinner: false,
      }));
      setAttendees(sample);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parseAttendeeExcel(file);
      if (parsed.length === 0) {
        alert('Tidak ada data undangan yang ditemukan dalam file ini.');
        return;
      }

      if (
        confirm(
          `Ditemukan ${parsed.length} tamu dalam file. Ganti daftar tamu yang ada sekarang? (Klik Cancel untuk menambahkan)`
        )
      ) {
        setAttendees(parsed);
      } else {
        setAttendees((prev) => [...prev, ...parsed]);
      }
    } catch (err: any) {
      alert(`Gagal membaca file: ${err.message || 'Format tidak didukung'}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttendee = (id: string, name: string) => {
    if (confirm(`Hapus tamu "${name}" dari daftar?`)) {
      setAttendees((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleApiImportSuccess = (newAttendees: Attendee[], mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setAttendees(newAttendees);
      alert(`Berhasil menarik ${newAttendees.length} data peserta dari server API!`);
    } else {
      setAttendees((prev) => {
        const existingMap = new Map(prev.map((a) => [String(a.no).toLowerCase(), a]));
        const merged = [...prev];
        let addedCount = 0;
        let updatedCount = 0;

        newAttendees.forEach((incoming) => {
          const key = String(incoming.no).toLowerCase();
          if (existingMap.has(key)) {
            const idx = merged.findIndex((m) => String(m.no).toLowerCase() === key);
            if (idx !== -1) {
              merged[idx] = { ...merged[idx], ...incoming };
              updatedCount++;
            }
          } else {
            merged.push(incoming);
            addedCount++;
          }
        });

        alert(`Sinkronisasi API selesai: ${addedCount} data baru ditambahkan, ${updatedCount} data diperbarui.`);
        return merged;
      });
    }
  };

  const handleOpenAddModal = () => {
    setFormName('');
    setFormPosition('');
    setFormOrg('');
    setFormClassification('Reguler');
    setEditingAttendee(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (attendee: Attendee) => {
    setEditingAttendee(attendee);
    setFormName(attendee.name);
    setFormPosition(attendee.position || '');
    setFormOrg(attendee.organization || '');
    setFormClassification(attendee.classification || 'Reguler');
    setIsAddModalOpen(true);
  };

  const handleSaveAttendee = () => {
    if (!formName.trim()) {
      alert('Nama tidak boleh kosong');
      return;
    }

    if (editingAttendee) {
      setAttendees((prev) =>
        prev.map((a) =>
          a.id === editingAttendee.id
            ? {
                ...a,
                name: formName.trim(),
                position: formPosition.trim() || undefined,
                organization: formOrg.trim() || undefined,
                classification: formClassification,
              }
            : a
        )
      );
    } else {
      const newAtt: Attendee = {
        id: `att-manual-${Date.now()}`,
        no: attendees.length + 1,
        name: formName.trim(),
        position: formPosition.trim() || undefined,
        organization: formOrg.trim() || undefined,
        classification: formClassification,
        isPresent: true,
        isWinner: false,
      };
      setAttendees((prev) => [newAtt, ...prev]);
    }

    setIsAddModalOpen(false);
  };

  return (
    <div className="w-full flex flex-col gap-5 max-w-7xl mx-auto">
      {/* 1. Header & Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
            Total Undangan
          </span>
          <span className="text-3xl font-black text-slate-900 dark:text-white mt-1">{total}</span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Daftar Afternoon Tea</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-emerald-200 dark:border-emerald-900/50 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Hadir (Siap Undi)</span>
          </span>
          <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{presentCount}</span>
          <span className="text-[11px] text-emerald-600/80 dark:text-emerald-500/80 mt-0.5">Akan masuk ke jackpot</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-rose-200 dark:border-rose-900/50 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-rose-700 dark:text-rose-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Tidak Hadir</span>
          </span>
          <span className="text-3xl font-black text-rose-600 dark:text-rose-400 mt-1">{absentCount}</span>
          <span className="text-[11px] text-rose-600/80 dark:text-rose-500/80 mt-0.5">Dilewati saat diundi</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-blue-200 dark:border-blue-900/50 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-blue-700 dark:text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span>Sudah Menang</span>
          </span>
          <span className="text-3xl font-black text-blue-700 dark:text-blue-400 mt-1">{winnerCount}</span>
          <span className="text-[11px] text-blue-600/80 dark:text-blue-500/80 mt-0.5">Terkunci dari undian</span>
        </div>
      </div>

      {/* 2. Control Toolbar */}
      <div className="bg-white/95 dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3 transition-colors">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, jabatan, instansi..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Semua ({total})
          </button>
          <button
            onClick={() => setStatusFilter('present')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'present'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
            }`}
          >
            Hadir ({presentCount})
          </button>
          <button
            onClick={() => setStatusFilter('absent')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'absent'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60'
            }`}
          >
            Tidak Hadir ({absentCount})
          </button>
          <button
            onClick={() => setStatusFilter('winner')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'winner'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60'
            }`}
          >
            Pemenang ({winnerCount})
          </button>
        </div>

        {/* Batch Checklist & Import/Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAllAttendance(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold transition-all"
            title="Tandai semua peserta hadir"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Semua Hadir</span>
          </button>

          <button
            onClick={() => setAllAttendance(false)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all"
            title="Kosongkan checklist kehadiran"
          >
            <Square className="w-4 h-4" />
            <span>Kosongkan Semua</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-blue-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all"
            title="Import daftar tamu dari file Excel / CSV"
          >
            <Upload className="w-4 h-4" />
            <span>Import Excel</span>
          </button>

          <button
            onClick={() => setIsApiSyncModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            title="Tarik & sinkronisasi data kehadiran langsung dari server REST API eksternal"
          >
            <span>Tarik dari API</span>
          </button>

          <button
            onClick={() => exportAttendeesToExcel(attendees)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all"
            title="Export daftar tamu ke file Excel"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>

          <button
            onClick={handleLoadSampleAttendees}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all cursor-pointer"
            title={`Isi dengan ${DEFAULT_ATTENDEES.length} sampel data peserta yang siap diundi`}
          >
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <span>Isi Sampel Data</span>
          </button>
        </div>
      </div>

      {/* 3. Attendees Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-[#0f172a] border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                <th className="py-3 px-4 w-12 text-center">Hadir?</th>
                <th className="py-3 px-3 w-16 text-center">No.</th>
                <th className="py-3 px-4">Nama Tamu / Penerima</th>
                <th className="py-3 px-4">Jabatan & Instansi</th>
                <th className="py-3 px-3 text-center">Klasifikasi</th>
                <th className="py-3 px-3 text-center">Status Undian</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 text-xs text-slate-700 dark:text-slate-300">
              {filteredAttendees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                        {attendees.length === 0
                          ? 'Belum ada data peserta yang terdaftar di sistem.'
                          : 'Tidak ada data tamu yang sesuai dengan filter.'}
                      </p>
                      {attendees.length === 0 && (
                        <button
                          onClick={handleLoadSampleAttendees}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Isi Sampel Data Peserta ({DEFAULT_ATTENDEES.length} Tamu Siap Diundi)</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAttendees.map((att) => (
                  <tr
                    key={att.id}
                    className={`hover:bg-blue-50/60 dark:hover:bg-slate-800/50 transition-colors ${
                      !att.isPresent ? 'bg-slate-50/60 dark:bg-slate-900/40 opacity-65' : ''
                    }`}
                  >
                    {/* Checklist kehadiran */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggleAttendance(att.id)}
                        disabled={att.isWinner}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                          att.isWinner
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-400 cursor-not-allowed'
                            : att.isPresent
                            ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30 hover:bg-emerald-600'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                        }`}
                        title={
                          att.isWinner
                            ? 'Sudah Menang'
                            : att.isPresent
                            ? 'Klik untuk tandai TIDAK HADIR'
                            : 'Klik untuk tandai HADIR'
                        }
                      >
                        {att.isPresent && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                    </td>

                    {/* Nomor */}
                    <td className="py-3 px-3 text-center font-bold text-slate-500 dark:text-slate-400">
                      #{att.no}
                    </td>

                    {/* Nama Tamu */}
                    <td className="py-3 px-4">
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug">
                        {att.name}
                      </div>
                      {att.personName && att.personName !== att.name && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                          Individu: {att.personName}
                        </div>
                      )}
                    </td>

                    {/* Jabatan & Instansi */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {att.organization || '-'}
                      </div>
                      {att.position && (
                        <div className="text-[11px] text-blue-600 dark:text-sky-400 font-semibold">
                          {att.position}
                        </div>
                      )}
                    </td>

                    {/* Klasifikasi */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          att.classification === 'VVIP'
                            ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                            : att.classification === 'VIP'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {att.classification || 'Reguler'}
                      </span>
                    </td>

                    {/* Status Undian */}
                    <td className="py-3 px-3 text-center">
                      {att.isWinner ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-xs">
                          <Trophy className="w-3 h-3 text-amber-500" />
                          <span>Pemenang ({att.wonPrizeName})</span>
                        </span>
                      ) : att.isPresent ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                          Siap Diundi
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          Dilewati
                        </span>
                      )}
                    </td>

                    {/* Action buttons */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(att)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                          title="Edit Tamu"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAttendee(att.id, att.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                          title="Hapus Tamu"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Modal Add/Edit Attendee */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4">
              {editingAttendee ? 'Edit Data Tamu' : 'Tambah Tamu Baru'}
            </h3>

            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Tamu / Perusahaan *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Contoh: PT Pan Brothers Tbk / Andra Soni"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Contoh: Direktur / Kepala / Ketua"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Instansi / Organisasi
                </label>
                <input
                  type="text"
                  value={formOrg}
                  onChange={(e) => setFormOrg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Contoh: Nama Instansi / Perusahaan"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Klasifikasi
                </label>
                <select
                  value={formClassification}
                  onChange={(e) => setFormClassification(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-white"
                >
                  <option value="Reguler">Reguler</option>
                  <option value="VIP">VIP</option>
                  <option value="VVIP">VVIP</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                onClick={handleSaveAttendee}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Tarik Data API Eksternal */}
      <ApiSyncModal
        isOpen={isApiSyncModalOpen}
        onClose={() => setIsApiSyncModalOpen(false)}
        currentAttendees={attendees}
        onImportSuccess={handleApiImportSuccess}
      />
    </div>
  );
};
