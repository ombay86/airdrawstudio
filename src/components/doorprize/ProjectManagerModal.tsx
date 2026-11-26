'use client';

import React, { useState, useRef, useEffect } from 'react';
import { EventProject } from '@/lib/doorprize-types';
import {
  loadAllProjects,
  createNewProject,
  duplicateProject,
  deleteProject,
  exportProjectToJson,
  importProjectFromJson,
} from '@/lib/doorprize-projects';
import {
  FolderKanban,
  Plus,
  Copy,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  X,
  Calendar,
  Users,
  Gift,
  Trophy,
} from 'lucide-react';

interface ProjectManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProject: EventProject;
  onSwitchProject: (project: EventProject) => void;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  isOpen,
  onClose,
  activeProject,
  onSwitchProject,
}) => {
  const [projects, setProjects] = useState<EventProject[]>(() => loadAllProjects());
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectTemplate, setNewProjectTemplate] = useState<'empty' | 'kkb-bif'>('empty');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setProjects(loadAllProjects());
    }
  }, [isOpen, activeProject.id]);

  if (!isOpen) return null;

  const refreshList = () => {
    setProjects(loadAllProjects());
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    const created = createNewProject(newProjectName.trim(), newProjectTemplate);
    refreshList();
    setIsCreating(false);
    setNewProjectName('');
    onSwitchProject(created);
  };

  const handleDuplicate = (id: string) => {
    const cloned = duplicateProject(id);
    refreshList();
    onSwitchProject(cloned);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus event "${name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      const ok = deleteProject(id);
      if (ok) {
        refreshList();
        const updated = loadAllProjects();
        if (activeProject.id === id) {
          onSwitchProject(updated[0]);
        }
      }
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const imported = await importProjectFromJson(file);
      refreshList();
      onSwitchProject(imported);
      alert(`Berhasil mengimpor project: "${imported.name}"!`);
    } catch (err: any) {
      alert(`Gagal mengimpor project: ${err.message}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-[#111827] rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-blue-100 dark:border-slate-800 overflow-hidden transition-colors">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <FolderKanban className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Kelola Daftar Event & Project Doorprize
              </h2>
              <p className="text-xs text-blue-100/90 mt-0.5">
                Pilih, buat baru, salin, atau backup multi-event doorprize Anda
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Action Toolbar: Create & Import */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Daftar Event Tersimpan ({projects.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih event yang ingin diaktifkan pada panggung jackpot
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Event Baru</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {/* New Event Form (Collapsible) */}
          {isCreating && (
            <form onSubmit={handleCreate} className="bg-blue-50/80 dark:bg-blue-950/40 p-4 sm:p-5 rounded-2xl border border-blue-200 dark:border-blue-900/60 animate-in slide-in-from-top-2">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold text-blue-900 dark:text-blue-200 uppercase tracking-wider">
                  Tambah Event Baru
                </h4>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold"
                >
                  Batal
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Event / Project <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="Contoh: Gathering PT Maju Bersama 2026"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Template Awal Data
                  </label>
                  <select
                    value={newProjectTemplate}
                    onChange={(e) => setNewProjectTemplate(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="empty">Proyek Kosong (Mulai dari Nol)</option>
                    <option value="kkb-bif">Gunakan Sampel Data (151 Tamu & Hadiah)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md"
                >
                  Simpan & Buka Event
                </button>
              </div>
            </form>
          )}

          {/* Project List (Row Items) */}
          <div className="space-y-2.5">
            {projects.map((proj) => {
              const isActive = proj.id === activeProject.id;
              const totalPresents = proj.attendees.filter((a) => a.isPresent).length;
              const totalPrizes = proj.prizes.reduce((sum, p) => sum + p.totalQty, 0);

              return (
                <div
                  key={proj.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all ${
                    isActive
                      ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700 shadow-sm ring-1 ring-blue-500/20'
                      : 'bg-white dark:bg-[#0b0f19] hover:bg-slate-50/80 dark:hover:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Left: Info & Badges */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="mt-0.5 sm:mt-0 shrink-0">
                      {isActive ? (
                        <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 text-white shadow-sm">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                          <FolderKanban className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                          {proj.name}
                        </h4>
                        {isActive && (
                          <span className="text-[10px] font-black uppercase tracking-wider bg-blue-600 text-white px-2 py-0.5 rounded-full shadow-sm">
                            Aktif Sekarang
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                          {proj.config?.eventBadge || 'EVENT'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 sm:gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(proj.updatedAt || proj.createdAt).toLocaleDateString('id-ID')}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">•</span>
                        <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          <Users className="w-3.5 h-3.5 text-sky-500" />
                          Tamu: <b className="text-slate-900 dark:text-slate-100">{totalPresents}/{proj.attendees.length}</b>
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">•</span>
                        <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          <Gift className="w-3.5 h-3.5 text-rose-500" />
                          Hadiah: <b className="text-slate-900 dark:text-slate-100">{totalPrizes}</b>
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">•</span>
                        <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                          <Trophy className="w-3.5 h-3.5 text-amber-500" />
                          Pemenang: <b className="text-amber-700 dark:text-amber-300">{proj.winners.length}</b>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    {!isActive ? (
                      <button
                        onClick={() => onSwitchProject(proj)}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm active:scale-95"
                      >
                        Pilih & Aktifkan
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-900/40 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800">
                        Sedang Digunakan
                      </span>
                    )}

                    <div className="flex items-center gap-0.5 border-l border-slate-200 dark:border-slate-800 pl-1.5">
                      <button
                        onClick={() => handleDuplicate(proj.id)}
                        title="Duplikasi Event ini"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                      >
                        <Copy className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => exportProjectToJson(proj)}
                        title="Download Backup JSON"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      {projects.length > 1 && (
                        <button
                          onClick={() => handleDelete(proj.id, proj.name)}
                          title="Hapus Event ini"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0b0f19] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 transition-colors">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Perubahan data tersimpan otomatis di browser secara offline.
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
