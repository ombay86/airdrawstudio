'use client';

import React, { useRef, useState, useEffect } from 'react';
import { EventConfig, ThemeColor, CurtainColor } from '@/lib/doorprize-types';
import { THEME_PALETTES, CURTAIN_PALETTES } from '@/lib/doorprize-themes';
import { DEFAULT_EVENT_CONFIG } from '@/lib/doorprize-defaults';
import { broadcastConfig } from '@/lib/doorprize-sync';
import { doorprizeSound } from '@/lib/doorprize-audio';
import { compressImageFile } from '@/lib/image-compress';
import {
  Palette,
  Image as ImageIcon,
  Type,
  Tv,
  RotateCcw,
  Sparkles,
  Upload,
  Check,
  AlertCircle,
  Eye,
  Sliders,
  Laptop,
  Maximize2,
  HelpCircle,
  Save,
  CheckCircle2,
  Radio,
} from 'lucide-react';

interface CustomizationManagerProps {
  config: EventConfig;
  onChangeConfig: (newConfig: EventConfig) => void;
}

export const CustomizationManager: React.FC<CustomizationManagerProps> = ({
  config,
  onChangeConfig,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draftConfig, setDraftConfig] = useState<EventConfig>(config);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync draft if external config changes (e.g. switching project)
  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  // Check if draft has unsaved edits
  const hasUnsavedChanges =
    draftConfig.eventName !== config.eventName ||
    draftConfig.eventBadge !== config.eventBadge ||
    draftConfig.eventSubtitle !== config.eventSubtitle ||
    draftConfig.logoUrl !== config.logoUrl ||
    draftConfig.themeColor !== config.themeColor ||
    draftConfig.curtainColor !== config.curtainColor;

  // Update draft state (perubahan HANYA aktif setelah tombol SIMPAN ditekan)
  const updateDraft = (updated: EventConfig) => {
    setDraftConfig(updated);
  };

  // Explicit Save Action
  const handleSaveAll = () => {
    onChangeConfig(draftConfig);
    broadcastConfig(draftConfig);
    doorprizeSound.playDing();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Keyboard shortcut Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveAll();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [draftConfig]);

  // Quick Preset Templates
  const handleApplyPreset = (preset: {
    eventName: string;
    eventBadge: string;
    eventSubtitle: string;
    themeColor: ThemeColor;
    curtainColor: CurtainColor;
  }) => {
    const next = {
      ...draftConfig,
      ...preset,
    };
    updateDraft(next);
  };

  // Handle Logo Upload (Compressed WebP/PNG data URL so it syncs fast via Vercel + Neon)
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (PNG, JPG, SVG, WebP)!');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Ukuran file maksimal 10 MB!');
      return;
    }

    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 1200,
        maxHeight: 500,
        preserveAlpha: true,
        quality: 0.9,
      });
      if (dataUrl) {
        updateDraft({ ...draftConfig, logoUrl: dataUrl });
      }
    } catch {
      alert('Gagal memproses file logo.');
    }
  };

  const handleResetLogo = () => {
    const next = {
      ...draftConfig,
      logoUrl: DEFAULT_EVENT_CONFIG.logoUrl,
    };
    updateDraft(next);
  };

  const handleResetAllConfig = () => {
    if (confirm('Pulihkan semua pengaturan branding, logo, dan warna ke default?')) {
      updateDraft(DEFAULT_EVENT_CONFIG);
      onChangeConfig(DEFAULT_EVENT_CONFIG);
      broadcastConfig(DEFAULT_EVENT_CONFIG);
      doorprizeSound.playDing();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 max-w-5xl mx-auto pb-10">
      {/* 1. Top Banner / Hero */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-bold uppercase tracking-wider mb-2">
              <Sliders className="w-3.5 h-3.5 text-amber-300" />
              <span>Event Customization Studio</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              Kustomisasi Branding & Tema Panggung
            </h2>
            <p className="text-sm text-sky-100 mt-1 max-w-2xl">
              Sesuaikan nama event, warna tema panggung, tirai penutup, serta ganti logo. Jangan lupa klik tombol <b>SIMPAN PERUBAHAN</b> agar tersimpan permanen dan diterapkan ke panggung undian.
            </p>
          </div>

          {/* Top Actions: Big Save Button */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleSaveAll}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl font-black text-sm shadow-xl transition-all ${
                hasUnsavedChanges
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 shadow-emerald-400/40 scale-105 ring-4 ring-emerald-300/50 animate-pulse'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-600/30'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>{hasUnsavedChanges ? '💾 SIMPAN PERUBAHAN *' : '✓ SIMPAN PERUBAHAN'}</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-sky-100 font-medium">
            💡 Seluruh perubahan kustomisasi hanya akan diterapkan ke panggung undian setelah tombol <b>SIMPAN PERUBAHAN</b> ditekan.
          </span>

          {hasUnsavedChanges ? (
            <span className="flex items-center gap-1.5 font-bold text-amber-300 bg-amber-400/20 px-3 py-1 rounded-full border border-amber-400/30">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              Ada perubahan belum disimpan — Klik &quot;Simpan Perubahan&quot;
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-bold text-emerald-300 bg-emerald-400/20 px-3 py-1 rounded-full border border-emerald-400/30">
              <Check className="w-3.5 h-3.5 text-emerald-300" />
              Semua pengaturan tersimpan
            </span>
          )}
        </div>

        {/* Success Alert Banner */}
        {saveSuccess && (
          <div className="mt-4 px-4 py-3 rounded-2xl bg-emerald-500 text-white text-xs sm:text-sm font-black flex items-center justify-between gap-3 shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
              <span>Perubahan kustomisasi berhasil disimpan dan disinkronkan ke layar On-Air!</span>
            </div>
            <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
              Tersimpan
            </span>
          </div>
        )}
      </div>

      {/* 2. Grid Form: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kolom Kiri: Identitas Acara */}
        <div className="bg-white/95 dark:bg-[#111827] backdrop-blur-md rounded-3xl p-6 border border-blue-100 dark:border-slate-800 shadow-sm flex flex-col gap-4 transition-colors">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">Identitas & Judul Acara</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Teks yang ditampilkan pada header panggung dan layar On-Air</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Badge / Edisi Singkat
              </label>
              <input
                type="text"
                value={draftConfig.eventBadge}
                onChange={(e) => updateDraft({ ...draftConfig, eventBadge: e.target.value })}
                placeholder="Contoh: KKB x BIF 2026 atau HUT KE-25"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 block">Tampil pada pil/badge di atas judul.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Judul Utama Acara
              </label>
              <input
                type="text"
                value={draftConfig.eventName}
                onChange={(e) => updateDraft({ ...draftConfig, eventName: e.target.value })}
                placeholder="Contoh: DOORPRIZE JACKPOT ARENA"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-sm font-black text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 block">Judul besar panggung undian jackpot.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subjudul / Deskripsi Acara
              </label>
              <input
                type="text"
                value={draftConfig.eventSubtitle}
                onChange={(e) => updateDraft({ ...draftConfig, eventSubtitle: e.target.value })}
                placeholder="Contoh: Afternoon Tea Edition / Grand Gathering Night"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0f19] text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 block">Keterangan sesi atau tema acara.</span>
            </div>
          </div>

          {/* Live Preview Box */}
          <div className="mt-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-slate-800 transition-colors">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1.5">
              Pratinjau Tampilan Header:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900/60">
                {draftConfig.eventBadge || 'EVENT BADGE'}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {draftConfig.eventSubtitle || 'Event Subtitle'}
              </span>
            </div>
            <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              {draftConfig.eventName || 'EVENT TITLE'}
            </h4>
          </div>
        </div>

        {/* Kolom Kanan: Pengelolaan Logo */}
        <div className="bg-white/95 dark:bg-[#111827] backdrop-blur-md rounded-3xl p-6 border border-blue-100 dark:border-slate-800 shadow-sm flex flex-col gap-4 transition-colors">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">Logo Acara (Header & Tirai)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Logo yang dipasang di penutup tirai panggung dan header</p>
            </div>
          </div>

          {/* Logo Preview Container */}
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 text-center relative overflow-hidden min-h-[170px]">
            {draftConfig.logoUrl ? (
              <div className="flex flex-col items-center gap-3">
                <img
                  src={draftConfig.logoUrl}
                  alt="Logo Preview"
                  className="max-h-24 sm:max-h-28 max-w-[260px] object-contain drop-shadow-[0_4px_12px_rgba(255,255,255,0.2)]"
                />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-white/10 px-2.5 py-0.5 rounded-full">
                  Pratinjau Logo Aktif
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <ImageIcon className="w-10 h-10 text-slate-600" />
                <span className="text-xs font-semibold">Belum ada logo kustom (menggunakan teks)</span>
              </div>
            )}
          </div>

          {/* Logo Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>Ganti / Upload Logo Baru</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />

            {draftConfig.logoUrl && (
              <button
                onClick={handleResetLogo}
                className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all"
                title="Gunakan Logo Default KKB x BIF"
              >
                Gunakan Logo Asli
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Format: PNG/JPG/SVG transparan direkomendasikan. Maksimal 5MB.
          </span>
        </div>
      </div>

      {/* 3. Theme Colors (Stage Cabinet Palette) */}
      <div className="bg-white/95 dark:bg-[#111827] backdrop-blur-md rounded-3xl p-6 border border-blue-100 dark:border-slate-800 shadow-sm flex flex-col gap-4 transition-colors">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">Tema Warna Panggung (Stage Cabinet)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pilih palet warna bingkai, ambient glow, dan kabinet panggung jackpot</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(Object.keys(THEME_PALETTES) as ThemeColor[]).map((themeKey) => {
            const themeItem = THEME_PALETTES[themeKey];
            const isSelected = draftConfig.themeColor === themeKey;

            return (
              <button
                key={themeKey}
                onClick={() => updateDraft({ ...draftConfig, themeColor: themeKey })}
                className={`p-3 rounded-2xl border-2 text-left transition-all relative flex flex-col gap-2 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 shadow-md ring-2 ring-blue-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#0b0f19]'
                }`}
              >
                <div className={`w-full h-12 rounded-xl ${themeItem.previewBg} shadow-inner flex items-center justify-center text-white`}>
                  {isSelected && <Check className="w-5 h-5 drop-shadow" />}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">{themeItem.name}</h4>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-mono">{themeKey}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Curtain Colors */}
      <div className="bg-white/95 dark:bg-[#111827] backdrop-blur-md rounded-3xl p-6 border border-blue-100 dark:border-slate-800 shadow-sm flex flex-col gap-4 transition-colors">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">Model & Warna Tirai Penutup (Theater Curtain)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Warna kain velvet tirai yang menutupi panggung sebelum diundi</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {(Object.keys(CURTAIN_PALETTES) as CurtainColor[]).map((curtainKey) => {
            const curtainItem = CURTAIN_PALETTES[curtainKey];
            const isSelected = draftConfig.curtainColor === curtainKey;

            return (
              <button
                key={curtainKey}
                onClick={() => updateDraft({ ...draftConfig, curtainColor: curtainKey })}
                className={`p-3 rounded-2xl border-2 text-left transition-all relative flex flex-col gap-2 ${
                  isSelected
                    ? 'border-rose-600 bg-rose-50/60 dark:bg-rose-950/40 shadow-md ring-2 ring-rose-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#0b0f19]'
                }`}
              >
                <div className={`w-full h-12 rounded-xl ${curtainItem.previewBg} shadow-inner flex items-center justify-center text-white`}>
                  {isSelected && <Check className="w-5 h-5 drop-shadow" />}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">{curtainItem.name}</h4>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-mono">{curtainKey}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Preset Cepat */}
      <div className="bg-white/95 dark:bg-[#111827] backdrop-blur-md rounded-3xl p-6 border border-blue-100 dark:border-slate-800 shadow-sm flex flex-col gap-4 transition-colors">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400">
            <Laptop className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">Preset Cepat Template Event</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Terapkan kombinasi nama, panggung, dan tirai siap pakai dalam 1-klik</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() =>
              handleApplyPreset({
                eventName: 'DOORPRIZE JACKPOT ARENA',
                eventBadge: 'KKB x BIF 2026',
                eventSubtitle: 'Afternoon Tea Edition',
                themeColor: 'blue',
                curtainColor: 'red',
              })
            }
            className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100/80 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-900/50 text-left transition-all flex flex-col gap-1"
          >
            <span className="text-xs font-black text-blue-900 dark:text-blue-200">1. KKB x BIF 2026 (Default)</span>
            <span className="text-[11px] text-blue-700/80 dark:text-blue-300/70">Tema Sapphire Blue & Tirai Merah Teater</span>
          </button>

          <button
            onClick={() =>
              handleApplyPreset({
                eventName: 'GALA DINNER GRAND DOORPRIZE',
                eventBadge: 'ANNUAL GALA 2026',
                eventSubtitle: 'Celebrating Excellence & Partnership',
                themeColor: 'amber',
                curtainColor: 'gold',
              })
            }
            className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900/50 text-left transition-all flex flex-col gap-1"
          >
            <span className="text-xs font-black text-amber-900 dark:text-amber-200">2. Corporate Gala Dinner</span>
            <span className="text-[11px] text-amber-700/80 dark:text-amber-300/70">Nuansa Emas Mewah & Tirai Imperial Gold</span>
          </button>

          <button
            onClick={() =>
              handleApplyPreset({
                eventName: 'LUCKY DRAW FAMILY GATHERING',
                eventBadge: 'FAMILY GATHERING',
                eventSubtitle: 'Kebersamaan & Kebahagiaan Bersama',
                themeColor: 'emerald',
                curtainColor: 'emerald',
              })
            }
            className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-900/50 text-left transition-all flex flex-col gap-1"
          >
            <span className="text-xs font-black text-emerald-900 dark:text-emerald-200">3. Gathering & Outing</span>
            <span className="text-[11px] text-emerald-700/80 dark:text-emerald-300/70">Nuansa Segar Emerald & Tirai Zamrud</span>
          </button>

          <button
            onClick={() =>
              handleApplyPreset({
                eventName: 'SPEKTAKULER DOORPRIZE ARENA',
                eventBadge: 'ANNIVERSARY EVENT',
                eventSubtitle: 'Pesta Apresiasi & Penganugerahan',
                themeColor: 'crimson',
                curtainColor: 'red',
              })
            }
            className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100/80 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900/50 text-left transition-all flex flex-col gap-1"
          >
            <span className="text-xs font-black text-rose-900 dark:text-rose-200">4. Anniversary Celebration</span>
            <span className="text-[11px] text-rose-700/80 dark:text-rose-300/70">Nuansa Merah Crimson & Tirai Teater</span>
          </button>
        </div>
      </div>

      {/* 6. Bottom Action Card (Non-floating, in normal flow) */}
      <div className="bg-slate-900 dark:bg-[#111827] text-white p-5 rounded-2xl border border-slate-700 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-2 transition-colors">
        <div className="flex items-center gap-3">
          {hasUnsavedChanges ? (
            <div className="flex items-center gap-2 text-amber-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0" />
              <span className="text-xs sm:text-sm font-bold">
                Ada perubahan kustomisasi yang belum disimpan. Tekan tombol untuk menerapkan.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-emerald-300">
                Semua pengaturan kustomisasi telah tersimpan dan diterapkan.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={() => setDraftConfig(config)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all border border-slate-700"
            >
              Batalkan
            </button>
          )}

          <button
            onClick={handleSaveAll}
            disabled={!hasUnsavedChanges}
            className={`flex items-center justify-center gap-2 px-7 py-3 rounded-xl font-black text-xs sm:text-sm tracking-wide transition-all shadow-lg ${
              hasUnsavedChanges
                ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/30 scale-102 ring-2 ring-emerald-300 cursor-pointer animate-pulse'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>SIMPAN PERUBAHAN</span>
          </button>
        </div>
      </div>

      {/* 7. Reset to Default Action */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={handleResetAllConfig}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Kembalikan Pengaturan ke Default Pabrik</span>
        </button>

        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Perubahan otomatis diterapkan ke Panggung Jackpot setelah disimpan.
        </span>
      </div>
    </div>
  );
};
