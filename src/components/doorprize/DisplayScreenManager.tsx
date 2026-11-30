'use client';

import React, { useState, useEffect } from 'react';
import { DisplayScreen, ScreenRatio } from '@/lib/doorprize-types';
import {
  loadAllScreens,
  fetchScreensFromCloud,
  createScreen,
  updateScreen,
  deleteScreen,
  restoreDefaultScreens,
  clearAllScreens,
  addPresetScreen,
  getScreenUrl,
  DEFAULT_SCREENS,
} from '@/lib/doorprize-screens';
import { copyTextToClipboard } from '@/lib/clipboard';
import { compressImageFile } from '@/lib/image-compress';
import {
  Tv,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Edit,
  Sliders,
  Sparkles,
  Monitor,
  Smartphone,
  Maximize,
  HelpCircle,
  X,
  Layers,
  RotateCcw,
} from 'lucide-react';

export const DisplayScreenManager: React.FC = () => {
  const [screens, setScreens] = useState<DisplayScreen[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScreen, setEditingScreen] = useState<DisplayScreen | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formRatio, setFormRatio] = useState<ScreenRatio>('16:9');
  const [formWidth, setFormWidth] = useState(1920);
  const [formHeight, setFormHeight] = useState(1080);
  const [formShowCurtain, setFormShowCurtain] = useState(true);
  const [formBgMode, setBgModeState] = useState<'default' | 'black' | 'transparent'>('default');
  const [formBackdropUrl, setFormBackdropUrl] = useState<string>('');
  const [formDesc, setFormDesc] = useState('');

  const refreshScreens = () => {
    setScreens(loadAllScreens());
  };

  useEffect(() => {
    refreshScreens();
    fetchScreensFromCloud().then((cloudScreens) => {
      if (cloudScreens && cloudScreens.length > 0) {
        setScreens(cloudScreens);
      }
    });
  }, []);

  const handleCopy = async (screen: DisplayScreen) => {
    const url = getScreenUrl(screen);
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedId(screen.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleOpenAddModal = () => {
    setEditingScreen(null);
    setFormName('');
    setFormRatio('16:9');
    setFormWidth(1920);
    setFormHeight(1080);
    setFormShowCurtain(true);
    setBgModeState('default');
    setFormBackdropUrl('');
    setFormDesc('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (screen: DisplayScreen) => {
    setEditingScreen(screen);
    setFormName(screen.name);
    setFormRatio(screen.ratio);
    setFormWidth(screen.width);
    setFormHeight(screen.height);
    setFormShowCurtain(screen.showCurtain);
    setBgModeState(screen.bgMode);
    setFormBackdropUrl(screen.backdropUrl || '');
    setFormDesc(screen.description || '');
    setIsModalOpen(true);
  };

  const handleRatioChange = (ratio: ScreenRatio) => {
    setFormRatio(ratio);
    if (ratio === '16:9') {
      setFormWidth(1920);
      setFormHeight(1080);
    } else if (ratio === '9:16') {
      setFormWidth(1080);
      setFormHeight(1920);
    } else if (ratio === '4:3') {
      setFormWidth(1440);
      setFormHeight(1080);
    } else if (ratio === '21:9') {
      setFormWidth(2560);
      setFormHeight(1080);
    } else if (ratio === '10:3.5') {
      setFormWidth(2836);
      setFormHeight(993);
    }
  };

  const handleSaveScreen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Nama layar tidak boleh kosong');
      return;
    }

    if (editingScreen) {
      updateScreen({
        ...editingScreen,
        name: formName.trim(),
        ratio: formRatio,
        width: Math.max(200, formWidth),
        height: Math.max(200, formHeight),
        showCurtain: formShowCurtain,
        bgMode: formBgMode,
        backdropUrl: formBackdropUrl.trim() || undefined,
        description: formDesc.trim(),
      });
    } else {
      createScreen(
        formName.trim(),
        formRatio,
        Math.max(200, formWidth),
        Math.max(200, formHeight),
        formShowCurtain,
        formBgMode,
        formDesc.trim(),
        formBackdropUrl.trim() || undefined
      );
    }

    refreshScreens();
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Hapus konfigurasi layar "${name}"?`)) {
      deleteScreen(id);
      refreshScreens();
      if (editingScreen?.id === id) {
        setIsModalOpen(false);
      }
    }
  };

  const handleRestoreDefaults = () => {
    if (
      confirm(
        'Pulihkan 6 preset layar tampilan bawaan (LED Panggung 10x3.5m, LED 16:9, Standing Totem 9:16, Projector 4:3, Videotron Panorama 21:9, Overlay Transparan)?'
      )
    ) {
      restoreDefaultScreens();
      refreshScreens();
    }
  };

  const handleClearScreens = () => {
    if (confirm('Kosongkan semua daftar layar tampilan? Anda dapat menambahkan layar custom atau memulihkan preset kapan saja.')) {
      clearAllScreens();
      refreshScreens();
    }
  };

  const handleAddPreset = (ratio: ScreenRatio = '10:3.5') => {
    addPresetScreen(ratio);
    refreshScreens();
  };

  const getRatioBadge = (ratio: ScreenRatio) => {
    switch (ratio) {
      case '16:9':
        return { label: '16:9 Widescreen', icon: <Monitor className="w-3.5 h-3.5 text-sky-400" />, color: 'bg-sky-500/10 text-sky-400 border-sky-500/20' };
      case '9:16':
        return { label: '9:16 Vertikal', icon: <Smartphone className="w-3.5 h-3.5 text-purple-400" />, color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' };
      case '4:3':
        return { label: '4:3 Standar', icon: <Tv className="w-3.5 h-3.5 text-amber-400" />, color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
      case '21:9':
        return { label: '21:9 Ultrawide', icon: <Maximize className="w-3.5 h-3.5 text-emerald-400" />, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
      case '10:3.5':
        return { label: '10:3.5 LED Panggung', icon: <Maximize className="w-3.5 h-3.5 text-blue-400" />, color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };
      default:
        return { label: 'Custom Ratio', icon: <Sliders className="w-3.5 h-3.5 text-rose-400" />, color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' };
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 max-w-6xl mx-auto pb-10 select-none">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-bold uppercase tracking-wider mb-2">
              <Tv className="w-3.5 h-3.5 text-amber-300" />
              <span>Display & Aspect Ratio Manager</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              Kelola Layar Tampilan (On-Air / LED Wall)
            </h2>
            <p className="text-sm text-sky-100 mt-1 max-w-2xl">
              Buat URL tampilan panggung dengan <b>rasio aspek fixed/terkunci</b> (16:9, 9:16, 4:3, 21:9, atau custom) untuk disalurkan ke vMix, OBS Studio, Resolume Arena, atau Projector tanpa distorsi.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {screens.length > 0 && (
              <button
                onClick={handleClearScreens}
                title="Kosongkan seluruh daftar layar tampilan"
                className="flex items-center gap-1.5 px-3.5 py-3 rounded-2xl bg-white/10 hover:bg-rose-500/20 text-white font-bold text-xs sm:text-sm border border-white/20 hover:border-rose-400/40 backdrop-blur-sm transition-all active:scale-95 shrink-0"
              >
                <Trash2 className="w-4 h-4 text-rose-300" />
                <span>Kosongkan</span>
              </button>
            )}

            <button
              onClick={handleRestoreDefaults}
              title="Pulihkan seluruh preset layar bawaan"
              className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm border border-white/20 backdrop-blur-sm transition-all active:scale-95 shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Pulihkan Preset Bawaan</span>
            </button>

            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-slate-900 hover:bg-sky-50 font-black text-xs sm:text-sm shadow-xl transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Tambah Layar Custom</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Instructions Pill */}
      <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-3 transition-colors">
        <HelpCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-blue-950 dark:text-blue-100">
            Cara Menggunakan URL Layar di Software Broadcasting (vMix / OBS / Resolume):
          </p>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            1. Salin URL layar yang diinginkan menggunakan tombol <b>Salin URL</b> di bawah.<br />
            2. Di vMix atau OBS, tambahkan input jenis <b>Browser Source</b>.<br />
            3. Tempelkan URL tersebut dan atur resolusi sesuai yang tertera (misal: Width 1920, Height 1080). Layar akan tampil dengan rasio terkunci, bersih tanpa tombol kontrol admin, dan otomatis tersinkronisasi saat undian diputar!
          </p>
        </div>
      </div>

      {/* 3. Screen List / Empty State */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Daftar Layar Tampilan ({screens.length})</span>
          </h3>
        </div>

        {screens.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-8 sm:p-14 border-2 border-dashed border-slate-300 dark:border-slate-800 text-center flex flex-col items-center justify-center shadow-sm">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-500 text-white flex items-center justify-center mb-5 shadow-xl shadow-blue-500/25">
              <Tv className="w-10 h-10" />
            </div>
            <h4 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mb-2">
              Belum Ada Layar Tampilan
            </h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mb-6 leading-relaxed">
              Mulai buat tampilan layar panggung (On-Air / LED Wall) sesuai kebutuhan panggung acara Anda, atau gunakan template preset rasio panggung yang tersedia.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handleOpenAddModal}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm shadow-xl shadow-blue-600/30 transition-all active:scale-95"
              >
                <Plus className="w-5 h-5" />
                <span>+ Mulai Buat Layar Baru</span>
              </button>
              <button
                onClick={() => handleAddPreset('10:3.5')}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm border border-slate-300 dark:border-slate-700 transition-all active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Gunakan Preset Layar (10 x 3.5 m)</span>
              </button>
              <button
                onClick={handleRestoreDefaults}
                className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-xs border border-slate-200 dark:border-slate-800 transition-all active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Muat Semua Preset Bawaan</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {screens.map((screen) => {
              const ratioInfo = getRatioBadge(screen.ratio);
              const url = getScreenUrl(screen);
              const isCopied = copiedId === screen.id;

              return (
                <div
                  key={screen.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700 shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Left: Info */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Aspect Ratio Miniature Box */}
                    <div className="w-14 h-14 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center p-2 shrink-0">
                      <div
                        className="border border-amber-400 bg-amber-400/20 rounded flex items-center justify-center text-[9px] font-black text-amber-300"
                        style={{
                          width: screen.ratio === '9:16' ? '20px' : '44px',
                          height: screen.ratio === '9:16' ? '36px' : screen.ratio === '21:9' ? '18px' : screen.ratio === '4:3' ? '32px' : '25px',
                        }}
                      >
                        {screen.ratio}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 truncate">
                          {screen.name}
                        </h4>

                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${ratioInfo.color}`}>
                          {ratioInfo.icon}
                          <span>{ratioInfo.label}</span>
                        </span>

                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {screen.width} × {screen.height} px
                        </span>

                        {screen.showCurtain ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50">
                            🎭 Tirai Teater Aktif
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400">
                            Tanpa Tirai
                          </span>
                        )}

                        {screen.bgMode === 'transparent' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50">
                            Background Transparan
                          </span>
                        )}

                        {screen.backdropUrl && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-900/50">
                            🖼️ Backdrop Kustom
                          </span>
                        )}
                      </div>

                      {screen.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mb-2">
                          {screen.description}
                        </p>
                      )}

                      {/* URL display code */}
                      <div className="flex items-center gap-2 max-w-xl">
                        <code className="text-[11px] font-mono bg-slate-100 dark:bg-[#0b0f19] text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 truncate select-all block">
                          {url}
                        </code>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                    {/* Salin URL Button */}
                    <button
                      onClick={() => handleCopy(screen)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-sm active:scale-95 shrink-0"
                      title="Salin URL Layar untuk ditempelkan ke vMix / OBS / Resolume"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Tersalin!' : 'Salin URL'}</span>
                    </button>

                    {/* Buka di Tab Baru */}
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all border border-slate-200 dark:border-slate-700 shrink-0"
                      title="Buka pratinjau layar di tab baru"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Buka Layar</span>
                    </a>

                    {/* Edit & Delete Actions */}
                    <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-1.5">
                      <button
                        onClick={() => handleOpenEditModal(screen)}
                        title="Edit Konfigurasi Layar"
                        className="p-2 rounded-xl text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-all"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(screen.id, screen.name)}
                        title="Hapus Layar ini"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Modal Add / Edit Screen */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 transition-colors">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Tv className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span>{editingScreen ? 'Edit Konfigurasi Layar' : 'Tambah Layar Tampilan Baru'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveScreen} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Layar Tampilan *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: LED Videotron Sayap Kiri"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Ratio Preset Buttons */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Pilihan Rasio Aspek (Fixed Ratio)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {(['10:3.5', '16:9', '9:16', '4:3', '21:9', 'custom'] as ScreenRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRatioChange(r)}
                      className={`p-2 rounded-xl text-center border text-xs font-bold transition-all ${
                        formRatio === r
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-[#0b0f19] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Width & Height */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Lebar / Width (px)
                  </label>
                  <input
                    type="number"
                    min="200"
                    value={formWidth}
                    onChange={(e) => setFormWidth(parseInt(e.target.value, 10) || 1920)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tinggi / Height (px)
                  </label>
                  <input
                    type="number"
                    min="200"
                    value={formHeight}
                    onChange={(e) => setFormHeight(parseInt(e.target.value, 10) || 1080)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Options: Curtain & Background */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tirai Penutup Teater
                  </label>
                  <select
                    value={formShowCurtain ? 'yes' : 'no'}
                    onChange={(e) => setFormShowCurtain(e.target.value === 'yes')}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="yes">Gunakan Tirai Pembuka</option>
                    <option value="no">Tanpa Tirai (Langsung Panggung)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Mode Background Dasar
                  </label>
                  <select
                    value={formBgMode}
                    onChange={(e) => setBgModeState(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="default">Default Tema Acara / Backdrop Gambar</option>
                    <option value="black">Hitam Pekat (Blackout)</option>
                    <option value="transparent">Transparan (Lower-Third / Overlay)</option>
                  </select>
                </div>
              </div>

              {/* Backdrop Image Customizer per Screen */}
              <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f19]">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    <span>Gambar Backdrop Layar (Kustomisasi Panggung)</span>
                  </label>
                  {formBackdropUrl && (
                    <button
                      type="button"
                      onClick={() => setFormBackdropUrl('')}
                      className="text-[10px] font-bold text-rose-500 hover:underline"
                    >
                      Hapus Backdrop
                    </button>
                  )}
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={formBackdropUrl}
                    onChange={(e) => setFormBackdropUrl(e.target.value)}
                    placeholder="URL gambar (https://...) atau klik Upload"
                    className="flex-1 text-xs p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <label className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer shrink-0 transition-colors">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImageFile(file, {
                              maxWidth: 2048,
                              maxHeight: 1200,
                              preserveAlpha: false,
                              quality: 0.84,
                            });
                            if (compressed) {
                              setFormBackdropUrl(compressed);
                            }
                          } catch {
                            alert('Gagal memproses file gambar backdrop.');
                          }
                        }
                      }}
                    />
                  </label>
                </div>
                {formBackdropUrl && (
                  <div className="mt-2 w-full h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative group">
                    <img
                      src={formBackdropUrl}
                      alt="Backdrop Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[11px] font-bold text-white bg-black/60 px-2 py-0.5 rounded-full">
                        Preview Backdrop Layar
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan / Lokasi Layar (Opsional)
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Contoh: Layar panggung sayap kiri untuk tamu VIP"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                {editingScreen ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingScreen.id, editingScreen.name)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Layar</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20"
                  >
                    Simpan Layar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
