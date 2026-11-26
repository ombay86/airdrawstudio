'use client';

import React, { useState, useRef } from 'react';
import { Prize } from '@/lib/doorprize-types';
import { DEFAULT_PRIZES } from '@/lib/doorprize-defaults';
import {
  Gift,
  Plus,
  Trash2,
  Edit,
  RotateCcw,
  Upload,
  Download,
  Building2,
  Package,
  Bike,
  Tv,
  Refrigerator,
  Footprints,
  Sparkles,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { parsePrizeExcel } from '@/lib/doorprize-excel';

interface PrizeManagerProps {
  prizes: Prize[];
  setPrizes: React.Dispatch<React.SetStateAction<Prize[]>>;
}

export const PrizeManager: React.FC<PrizeManagerProps> = ({ prizes, setPrizes }) => {
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [formName, setFormName] = useState('');
  const [formSponsor, setFormSponsor] = useState('');
  const [formQty, setFormQty] = useState(1);
  const [formCategory, setFormCategory] = useState('Doorprize');
  const [formIcon, setFormIcon] = useState('gift');
  const [formImageUrl, setFormImageUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prizeImageInputRef = useRef<HTMLInputElement | null>(null);

  const totalPrizeItems = prizes.reduce((sum, p) => sum + p.totalQty, 0);
  const remainingPrizeItems = prizes.reduce((sum, p) => sum + p.remainingQty, 0);
  const awardedPrizeItems = totalPrizeItems - remainingPrizeItems;

  const handleOpenAddModal = () => {
    setEditingPrize(null);
    setFormName('');
    setFormSponsor('');
    setFormQty(1);
    setFormCategory('Doorprize');
    setFormIcon('gift');
    setFormImageUrl('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (prize: Prize) => {
    setEditingPrize(prize);
    setFormName(prize.name);
    setFormSponsor(prize.sponsor);
    setFormQty(prize.totalQty);
    setFormCategory(prize.category);
    setFormIcon(prize.icon || 'gift');
    setFormImageUrl(prize.imageUrl || '');
    setIsModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (PNG, JPG, SVG, WebP)!');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      alert('Ukuran file maksimal 8 MB!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) return;

      // Create an image to perform automatic center-crop to 1:1 square ratio
      const img = new Image();
      img.onload = () => {
        const minDim = Math.min(img.width, img.height);
        const startX = (img.width - minDim) / 2;
        const startY = (img.height - minDim) / 2;

        // Target 1:1 canvas size (max 800x800 for crisp HD without bloat)
        const targetDim = Math.min(minDim, 800);
        const canvas = document.createElement('canvas');
        canvas.width = targetDim;
        canvas.height = targetDim;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, targetDim, targetDim);
          const square1to1Url = canvas.toDataURL('image/png', 0.92);
          setFormImageUrl(square1to1Url);
        } else {
          setFormImageUrl(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSavePrize = () => {
    if (!formName.trim()) {
      alert('Nama hadiah tidak boleh kosong');
      return;
    }
    const qty = Math.max(1, formQty);

    if (editingPrize) {
      const diff = qty - editingPrize.totalQty;
      setPrizes((prev) =>
        prev.map((p) =>
          p.id === editingPrize.id
            ? {
                ...p,
                name: formName.trim(),
                sponsor: formSponsor.trim() || 'Panitia',
                totalQty: qty,
                remainingQty: Math.max(0, p.remainingQty + diff),
                category: formCategory,
                icon: formIcon,
                imageUrl: formImageUrl.trim() || undefined,
              }
            : p
        )
      );
    } else {
      const newPrize: Prize = {
        id: `prize-manual-${Date.now()}`,
        name: formName.trim(),
        sponsor: formSponsor.trim() || 'Panitia',
        totalQty: qty,
        remainingQty: qty,
        category: formCategory,
        icon: formIcon,
        imageUrl: formImageUrl.trim() || undefined,
      };
      setPrizes((prev) => [...prev, newPrize]);
    }

    setIsModalOpen(false);
  };

  const handleDeletePrize = (id: string, name: string) => {
    if (confirm(`Hapus hadiah "${name}" dari daftar?`)) {
      setPrizes((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const handleResetStock = () => {
    if (confirm('Kembalikan kuota seluruh hadiah ke jumlah awal?')) {
      setPrizes((prev) =>
        prev.map((p) => ({
          ...p,
          remainingQty: p.totalQty,
        }))
      );
    }
  };

  const handleRestoreDefaults = () => {
    if (
      confirm(
        'Isi daftar hadiah dengan sampel data bawaan (Total 8 jenis hadiah, 44 unit)?'
      )
    ) {
      setPrizes(DEFAULT_PRIZES);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parsePrizeExcel(file);
      if (parsed.length === 0) {
        alert('Tidak ada data hadiah yang terbaca.');
        return;
      }

      if (
        confirm(
          `Ditemukan ${parsed.length} jenis hadiah. Ganti daftar hadiah yang ada? (Pilih Cancel untuk menambahkan)`
        )
      ) {
        setPrizes(parsed);
      } else {
        setPrizes((prev) => [...prev, ...parsed]);
      }
    } catch (err: any) {
      alert(`Gagal membaca file: ${err.message || 'Format tidak didukung'}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getPrizeIcon = (iconName?: string) => {
    switch (iconName) {
      case 'bike':
        return <Bike className="w-5 h-5" />;
      case 'tv':
        return <Tv className="w-5 h-5" />;
      case 'refrigerator':
        return <Refrigerator className="w-5 h-5" />;
      case 'footwear':
        return <Footprints className="w-5 h-5" />;
      case 'box':
        return <Package className="w-5 h-5" />;
      default:
        return <Gift className="w-5 h-5" />;
    }
  };

  return (
    <div className="w-full flex flex-col gap-5 max-w-7xl mx-auto">
      {/* 1. Header Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
            Total Jenis & Unit Hadiah
          </span>
          <span className="text-3xl font-black text-slate-900 dark:text-white mt-1">
            {prizes.length} <span className="text-sm font-bold text-slate-500 dark:text-slate-400">Jenis</span> ({totalPrizeItems}{' '}
            <span className="text-sm font-bold text-slate-500 dark:text-slate-400">Unit</span>)
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Prize pool terdaftar</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-emerald-200 dark:border-emerald-900/50 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider">
            Sisa Kuota Tersedia
          </span>
          <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {remainingPrizeItems}{' '}
            <span className="text-sm font-bold text-emerald-600/70 dark:text-emerald-500/70">Unit</span>
          </span>
          <span className="text-[11px] text-emerald-600/80 dark:text-emerald-500/80 mt-0.5">Siap diundi di panggung</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-blue-200 dark:border-blue-900/50 shadow-sm flex flex-col transition-colors">
          <span className="text-xs text-blue-700 dark:text-blue-400 font-bold uppercase tracking-wider">
            Hadiah Terundi
          </span>
          <span className="text-3xl font-black text-blue-700 dark:text-blue-400 mt-1">
            {awardedPrizeItems}{' '}
            <span className="text-sm font-bold text-blue-600/70 dark:text-blue-500/70">Unit</span>
          </span>
          <span className="text-[11px] text-blue-600/80 dark:text-blue-500/80 mt-0.5">Telah memiliki pemenang sah</span>
        </div>
      </div>

      {/* 2. Toolbar */}
      <div className="bg-white/95 dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3 transition-colors">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Manajemen Prize Pool</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Kelola kuota, donatur/sponsor, dan nama hadiah doorprize</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Hadiah</span>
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
          >
            <Upload className="w-4 h-4" />
            <span>Import Excel</span>
          </button>

          <button
            onClick={handleResetStock}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-xs font-bold transition-all"
            title="Reset sisa kuota ke jumlah total"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Kuota</span>
          </button>

          <button
            onClick={handleRestoreDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Isi dengan sampel data hadiah"
          >
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <span>Isi Sampel Data</span>
          </button>
        </div>
      </div>

      {/* 3. Prize Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {prizes.map((prize, idx) => {
          const percentRemaining = Math.round((prize.remainingQty / prize.totalQty) * 100);
          const isDepleted = prize.remainingQty === 0;

          return (
            <div
              key={prize.id}
              className={`rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                isDepleted
                  ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/60 opacity-60'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-slate-700 text-slate-900 dark:text-slate-100'
              }`}
            >
              <div>
                {/* Prize Image Preview on Card if present (1:1 Ratio) */}
                {prize.imageUrl ? (
                  <div className="mb-3 w-full aspect-square max-h-44 rounded-xl overflow-hidden bg-slate-50 dark:bg-[#0b0f19] border border-slate-100 dark:border-slate-800 flex items-center justify-center p-2">
                    <img
                      src={prize.imageUrl}
                      alt={prize.name}
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                ) : null}

                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`p-2 rounded-xl ${
                      isDepleted
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                    }`}
                  >
                    {getPrizeIcon(prize.icon)}
                  </div>

                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isDepleted
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        : prize.category === 'Grand Prize'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                        : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800/50'
                    }`}
                  >
                    {prize.category}
                  </span>
                </div>

                <h4 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                  {prize.name}
                </h4>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300 line-clamp-1">{prize.sponsor}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
                  <span className="text-slate-500 dark:text-slate-400">Sisa Kuota:</span>
                  <span className={isDepleted ? 'text-red-500 dark:text-rose-400' : 'text-blue-700 dark:text-sky-400'}>
                    {prize.remainingQty} dari {prize.totalQty} Unit
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isDepleted
                        ? 'bg-slate-300 dark:bg-slate-700'
                        : percentRemaining > 50
                        ? 'bg-emerald-500'
                        : percentRemaining > 20
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${percentRemaining}%` }}
                  />
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-between gap-1 pt-1">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setPrizes((prev) =>
                          prev.map((p) =>
                            p.id === prize.id
                              ? { ...p, remainingQty: Math.max(0, p.remainingQty - 1) }
                              : p
                          )
                        )
                      }
                      disabled={prize.remainingQty <= 0}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold disabled:opacity-40"
                      title="Kurangi sisa kuota manual -1"
                    >
                      -1
                    </button>
                    <button
                      onClick={() =>
                        setPrizes((prev) =>
                          prev.map((p) =>
                            p.id === prize.id
                              ? { ...p, remainingQty: Math.min(p.totalQty, p.remainingQty + 1) }
                              : p
                          )
                        )
                      }
                      disabled={prize.remainingQty >= prize.totalQty}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold disabled:opacity-40"
                      title="Tambah sisa kuota manual +1"
                    >
                      +1
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(prize)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                      title="Edit Hadiah"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePrize(prize.id, prize.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                      title="Hapus Hadiah"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Add/Edit Prize Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4">
              {editingPrize ? 'Edit Data Hadiah' : 'Tambah Hadiah Baru'}
            </h3>

            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Hadiah / Barang *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Contoh: Sepeda Listrik UWINFLY D66I01"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Sponsor / Donatur / Perusahaan
                </label>
                <input
                  type="text"
                  value={formSponsor}
                  onChange={(e) => setFormSponsor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Contoh: PT Panarub Industry"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jumlah (Qty) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formQty}
                    onChange={(e) => setFormQty(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Kategori
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-white"
                  >
                    <option value="Grand Prize">Grand Prize</option>
                    <option value="Electronic">Electronic</option>
                    <option value="Apparel & Shoes">Apparel & Shoes</option>
                    <option value="Houseware">Houseware</option>
                    <option value="Beauty & Hampers">Beauty & Hampers</option>
                    <option value="Doorprize">Doorprize</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Icon Visual
                </label>
                <select
                  value={formIcon}
                  onChange={(e) => setFormIcon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-white"
                >
                  <option value="gift">Hadiah Umum (Gift)</option>
                  <option value="bike">Sepeda / Kendaraan (Bike)</option>
                  <option value="tv">Televisi / Layar (TV)</option>
                  <option value="refrigerator">Kulkas / Elektronik (Refrigerator)</option>
                  <option value="footwear">Sepatu / Fashion (Shoes)</option>
                  <option value="box">Paket / Box (Houseware)</option>
                </select>
              </div>

              {/* Foto / Gambar Hadiah (Rasio Wajib 1:1) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Foto Hadiah (Rasio 1:1)
                  </label>
                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    Wajib Rasio 1:1 (Persegi)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Gambar akan otomatis dipotong menjadi rasio persegi 1:1 (Square) agar proporsional di panggung undian.
                </p>

                {formImageUrl ? (
                  <div className="relative mb-3 rounded-2xl overflow-hidden border-2 border-blue-400 bg-slate-900 flex items-center justify-center w-36 h-36 mx-auto aspect-square group shadow-lg">
                    <img
                      src={formImageUrl}
                      alt="Pratinjau Hadiah 1:1"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-1.5 bg-black/75 backdrop-blur-sm text-[9px] font-bold text-white px-2 py-0.5 rounded-full border border-white/20">
                      1:1 Square
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormImageUrl('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-md transition-all"
                      title="Hapus Gambar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => prizeImageInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all border border-blue-200"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Foto 1:1 (PNG / JPG)</span>
                  </button>
                  <input
                    type="file"
                    ref={prizeImageInputRef}
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <span className="text-[11px] text-slate-400">atau paste link gambar</span>
                </div>

                <input
                  type="text"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="https://... atau data:image/..."
                  className="mt-2 w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                onClick={handleSavePrize}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
