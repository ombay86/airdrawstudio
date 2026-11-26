'use client';

import React, { useState } from 'react';
import { Prize } from '@/lib/doorprize-types';
import {
  Gift,
  Tv,
  Bike,
  Refrigerator,
  Footprints,
  Package,
  X,
  Search,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface PrizeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  prizes: Prize[];
  selectedPrizeId: string | null;
  onSelectPrize: (prizeId: string) => void;
  isSpinning: boolean;
}

export const PrizeSelectorModal: React.FC<PrizeSelectorModalProps> = ({
  isOpen,
  onClose,
  prizes,
  selectedPrizeId,
  onSelectPrize,
  isSpinning,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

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

  const filteredPrizes = prizes.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sponsor && p.sponsor.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in select-none">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                Pilih Hadiah Undian
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  Total {prizes.length} Hadiah
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik kartu hadiah untuk mengaktifkannya di panggung jackpot
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all border border-slate-700/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-3 sm:p-4 border-b border-slate-800/80 bg-slate-900/60 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama hadiah, sponsor, atau kategori..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>
        </div>

        {/* Prize Cards Grid (Scrollable) */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredPrizes.map((prize) => {
              const isSelected = selectedPrizeId === prize.id;
              const isDepleted = prize.remainingQty <= 0;

              return (
                <button
                  key={prize.id}
                  disabled={isSpinning || isDepleted}
                  onClick={() => {
                    onSelectPrize(prize.id);
                    onClose();
                  }}
                  className={`group relative flex flex-col justify-between p-3.5 rounded-2xl text-left border transition-all ${
                    isSelected
                      ? 'bg-gradient-to-b from-amber-500/20 via-amber-600/15 to-slate-900 border-amber-400 shadow-lg shadow-amber-500/10 ring-2 ring-amber-400/50 scale-[1.02]'
                      : isDepleted
                      ? 'bg-slate-950/40 text-slate-500 border-slate-800/60 opacity-50 cursor-not-allowed'
                      : 'bg-slate-950/70 hover:bg-slate-800/80 text-white border-slate-800 hover:border-slate-700 shadow-sm'
                  }`}
                >
                  {/* Prize Image if available (1:1 Aspect Ratio with alpha support) */}
                  {prize.imageUrl ? (
                    <div className="w-full h-28 mb-2 rounded-xl overflow-hidden bg-slate-950/70 border border-slate-800 flex items-center justify-center p-1.5">
                      <img
                        src={prize.imageUrl}
                        alt={prize.name}
                        className="w-full h-full object-contain drop-shadow"
                      />
                    </div>
                  ) : null}

                  {/* Top: Icon + Kuota Badge */}
                  <div className="flex items-center justify-between w-full mb-2">
                    <div
                      className={`p-2 rounded-xl ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950'
                          : isDepleted
                          ? 'bg-slate-800 text-slate-500'
                          : 'bg-slate-800 text-amber-400 group-hover:scale-105 transition-transform'
                      }`}
                    >
                      {getPrizeIcon(prize.icon)}
                    </div>

                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950'
                          : isDepleted
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {isDepleted ? 'Habis (0)' : `Sisa ${prize.remainingQty}/${prize.totalQty}`}
                    </span>
                  </div>

                  {/* Middle: Name & Sponsor */}
                  <div className="my-1">
                    <h4
                      className={`font-black text-sm leading-snug line-clamp-2 ${
                        isSelected ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {prize.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {prize.sponsor ? `Sponsor: ${prize.sponsor}` : prize.category || 'Doorprize'}
                    </p>
                  </div>

                  {/* Bottom: Selection Status */}
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                      {prize.category || 'Hadiah'}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Aktif
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {filteredPrizes.length === 0 && (
            <div className="py-12 text-center text-slate-500 text-sm">
              Tidak ada hadiah yang cocok dengan &quot;{searchQuery}&quot;
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            Pilih hadiah untuk melanjutkan undian jackpot
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
