'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Attendee, Prize, WinnerRecord, JackpotDuration, EventConfig, formatCandidateName } from '@/lib/doorprize-types';
import { THEME_PALETTES } from '@/lib/doorprize-themes';
import { PrizeSelectorModal } from './PrizeSelectorModal';
import { doorprizeSound } from '@/lib/doorprize-audio';
import { broadcastSyncMessage, saveLatestSyncState } from '@/lib/doorprize-sync';
import { copyTextToClipboard } from '@/lib/clipboard';
import {
  Sparkles,
  Trophy,
  Users,
  Building2,
  Briefcase,
  Flame,
  Zap,
  Gift,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  ExternalLink,
  Tv,
  Bike,
  Refrigerator,
  Footprints,
  Package,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface JackpotStageProps {
  config: EventConfig;
  attendees: Attendee[];
  prizes: Prize[];
  selectedPrizeId: string | null;
  onSelectPrize: (id: string) => void;
  onConfirmWinner: (winner: Attendee, prize: Prize) => void;
  recentWinners: WinnerRecord[];
  soundEnabled: boolean;
  onToggleSound?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onNavigateToDisplays?: () => void;
}

export const JackpotStage: React.FC<JackpotStageProps> = ({
  config,
  attendees,
  prizes,
  selectedPrizeId,
  onSelectPrize,
  onConfirmWinner,
  recentWinners,
  soundEnabled,
  onToggleSound,
  isFullscreen = false,
  onToggleFullscreen,
  onNavigateToDisplays,
}) => {
  const [durationMode, setDurationMode] = useState<JackpotDuration>('normal');
  const [isSpinning, setIsSpinning] = useState(false);
  const [isCurtainClosed, setIsCurtainClosed] = useState(true);
  const [spinPhase, setSpinPhase] = useState<'idle' | 'spinning' | 'stopping' | 'won'>('idle');
  const [isPrizeModalOpen, setIsPrizeModalOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [prizePage, setPrizePage] = useState(1);
  const PRIZES_PER_PAGE = 8;

  const theme = THEME_PALETTES[config?.themeColor] || THEME_PALETTES.blue;

  // Currently displayed item on reel
  const [reelItem, setReelItem] = useState<Attendee | null>(null);
  const [prevReelItem, setPrevReelItem] = useState<Attendee | null>(null);
  const [nextReelItem, setNextReelItem] = useState<Attendee | null>(null);

  // Winner modal state
  const [pendingWinner, setPendingWinner] = useState<Attendee | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmedAnnouncement, setConfirmedAnnouncement] = useState<{ winner: Attendee; prize: Prize } | null>(null);

  // Filter eligible participants (Hadir & Belum Menang)
  const eligibleAttendees = useMemo(() => {
    return attendees.filter((a) => a.isPresent && !a.isWinner);
  }, [attendees]);

  // Active prize
  const activePrize = useMemo(() => {
    if (selectedPrizeId) {
      return prizes.find((p) => p.id === selectedPrizeId) || null;
    }
    return prizes.find((p) => p.remainingQty > 0) || prizes[0] || null;
  }, [prizes, selectedPrizeId]);

  const getPrizeIcon = (category?: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('bike') || cat.includes('sepeda')) return <Bike className="w-3.5 h-3.5" />;
    if (cat.includes('tv') || cat.includes('elektronik') || cat.includes('electronic')) return <Tv className="w-3.5 h-3.5" />;
    if (cat.includes('kulkas') || cat.includes('refrigerator')) return <Refrigerator className="w-3.5 h-3.5" />;
    if (cat.includes('sepatu') || cat.includes('apparel') || cat.includes('footwear')) return <Footprints className="w-3.5 h-3.5" />;
    if (cat.includes('houseware') || cat.includes('box')) return <Package className="w-3.5 h-3.5" />;
    return <Gift className="w-3.5 h-3.5" />;
  };

  const totalPrizePages = Math.max(1, Math.ceil(prizes.length / PRIZES_PER_PAGE));
  const paginatedPrizes = useMemo(() => {
    return prizes.slice((prizePage - 1) * PRIZES_PER_PAGE, prizePage * PRIZES_PER_PAGE);
  }, [prizes, prizePage]);

  // Keep pagination valid if prizes change
  useEffect(() => {
    if (prizePage > totalPrizePages) {
      setPrizePage(totalPrizePages);
    }
  }, [totalPrizePages, prizePage]);

  // Auto-switch page to reveal selected prize if it's on another page
  useEffect(() => {
    if (activePrize) {
      const idx = prizes.findIndex((p) => p.id === activePrize.id);
      if (idx !== -1) {
        const targetPage = Math.floor(idx / PRIZES_PER_PAGE) + 1;
        setPrizePage(targetPage);
      }
    }
  }, [activePrize?.id, prizes.length]);

  // Set initial preview item
  useEffect(() => {
    if (!reelItem && eligibleAttendees.length > 0) {
      setReelItem(eligibleAttendees[0]);
      if (eligibleAttendees.length > 1) {
        setPrevReelItem(eligibleAttendees[eligibleAttendees.length - 1]);
        setNextReelItem(eligibleAttendees[1]);
      }
    }
  }, [eligibleAttendees, reelItem]);

  // Sync state to broadcast screens
  useEffect(() => {
    saveLatestSyncState({
      eventId: config?.eventName || 'doorprize',
      config,
      selectedPrize: activePrize,
      allPrizes: prizes,
      isCurtainClosed,
      isSpinning,
      spinningCandidate: reelItem,
      winnerCandidate: spinPhase === 'won' ? reelItem : null,
      spinDuration: durationMode,
      soundEnabled,
      winnerModalOpen: Boolean(confirmedAnnouncement),
      confirmedWinner: confirmedAnnouncement ? confirmedAnnouncement.winner : null,
      confirmedPrize: confirmedAnnouncement ? confirmedAnnouncement.prize : null,
      recentWinners,
      timestamp: Date.now(),
    });

    if (activePrize) {
      broadcastSyncMessage({
        type: 'CMD_SELECT_PRIZE',
        payload: { prize: activePrize, allPrizes: prizes },
        timestamp: Date.now(),
      });
    }
  }, [
    config,
    activePrize,
    prizes,
    isCurtainClosed,
    isSpinning,
    reelItem,
    spinPhase,
    durationMode,
    soundEnabled,
    confirmedAnnouncement,
    recentWinners,
  ]);

  // Toggle Curtain for On-Air Screens
  const toggleCurtain = () => {
    const next = !isCurtainClosed;
    setIsCurtainClosed(next);
    doorprizeSound.playCurtain();
    if (next) {
      // Jika operator menutup tirai, tutup pengumuman pemenang di layar
      setConfirmedAnnouncement(null);
    }
    broadcastSyncMessage({
      type: 'CMD_CURTAIN_TOGGLE',
      payload: { isClosed: next },
      timestamp: Date.now(),
    });
  };

  // Spin timer & animation refs
  const spinIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const spinTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    };
  }, []);

  const getDurationMs = (mode: JackpotDuration): number => {
    switch (mode) {
      case 'fast':
        return 3000;
      case 'dramatic':
        return 8000;
      default:
        return 5000;
    }
  };

  // Trigger Jackpot Spin
  const startJackpotSpin = () => {
    if (isSpinning || eligibleAttendees.length === 0 || !activePrize || activePrize.remainingQty <= 0) {
      return;
    }

    setConfirmedAnnouncement(null);
    setIsSpinning(true);
    setSpinPhase('spinning');
    setIsCurtainClosed(false);

    // Broadcast spin start to On-Air screens (include lightweight candidate sample for smooth Vercel reel animation)
    const sampleCandidates = eligibleAttendees.slice(0, 40).map((a) => ({
      id: a.id,
      no: a.no,
      name: a.name,
      position: a.position,
      organization: a.organization,
      classification: a.classification,
      isPresent: a.isPresent,
      isWinner: a.isWinner,
    }));

    broadcastSyncMessage({
      type: 'CMD_SPIN_START',
      payload: { prize: activePrize, duration: durationMode, sampleCandidates },
      timestamp: Date.now(),
    });

    // Play lever sound
    doorprizeSound.playLeverPull();

    // Pick final winner fairly in advance
    const winnerIndex = Math.floor(Math.random() * eligibleAttendees.length);
    const chosenWinner = eligibleAttendees[winnerIndex];

    const totalDuration = getDurationMs(durationMode);
    const startTime = Date.now();
    let currentSpeed = 40;

    const runReelStep = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / totalDuration);

      if (progress < 0.65) {
        currentSpeed = 35 + Math.floor(progress * 40);
        const randIdx = Math.floor(Math.random() * eligibleAttendees.length);
        const curr = eligibleAttendees[randIdx];
        setReelItem(curr);
        setPrevReelItem(eligibleAttendees[(randIdx - 1 + eligibleAttendees.length) % eligibleAttendees.length]);
        setNextReelItem(eligibleAttendees[(randIdx + 1) % eligibleAttendees.length]);

        doorprizeSound.playTick(1.1);
        broadcastSyncMessage({
          type: 'CMD_SPIN_TICK',
          payload: { candidate: curr },
          timestamp: Date.now(),
        });
      } else if (progress < 0.9) {
        setSpinPhase('stopping');
        currentSpeed = 70 + Math.floor((progress - 0.65) * 350);
        const randIdx = Math.floor(Math.random() * eligibleAttendees.length);
        const curr = eligibleAttendees[randIdx];
        setReelItem(curr);
        setPrevReelItem(eligibleAttendees[(randIdx - 1 + eligibleAttendees.length) % eligibleAttendees.length]);
        setNextReelItem(eligibleAttendees[(randIdx + 1) % eligibleAttendees.length]);

        doorprizeSound.playTick(0.9);
        broadcastSyncMessage({
          type: 'CMD_SPIN_TICK',
          payload: { candidate: curr },
          timestamp: Date.now(),
        });
      } else {
        // Final slow down to chosen winner
        currentSpeed = 200 + Math.floor((progress - 0.9) * 800);
        setReelItem(chosenWinner);
        const winnerOriginalIdx = eligibleAttendees.findIndex((a) => a.id === chosenWinner.id);
        setPrevReelItem(eligibleAttendees[(winnerOriginalIdx - 1 + eligibleAttendees.length) % eligibleAttendees.length]);
        setNextReelItem(eligibleAttendees[(winnerOriginalIdx + 1) % eligibleAttendees.length]);

        doorprizeSound.playDing();
        broadcastSyncMessage({
          type: 'CMD_SPIN_TICK',
          payload: { candidate: chosenWinner },
          timestamp: Date.now(),
        });
      }

      if (elapsed < totalDuration) {
        spinTimeoutRef.current = setTimeout(runReelStep, currentSpeed);
      } else {
        // FINISHED! Lock on winner
        setIsSpinning(false);
        setSpinPhase('won');
        setReelItem(chosenWinner);

        doorprizeSound.playJackpotWin();

        broadcastSyncMessage({
          type: 'CMD_SPIN_FINISH',
          payload: { winner: chosenWinner, prize: activePrize },
          timestamp: Date.now(),
        });

        setPendingWinner(chosenWinner);
      }
    };

    spinTimeoutRef.current = setTimeout(runReelStep, currentSpeed);
  };

  // Keyboard Shortcuts: [SPASI] to Spin / [ENTER] to Confirm / [R] to Reroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        isPrizeModalOpen
      ) {
        return;
      }

      // Shortcut konfirmasi inline tanpa popup
      if (pendingWinner) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleConfirmWinner();
          return;
        }
        if (e.code === 'KeyR' || e.code === 'Escape') {
          e.preventDefault();
          handleReroll();
          return;
        }
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!isSpinning && activePrize && activePrize.remainingQty > 0 && eligibleAttendees.length > 0) {
          startJackpotSpin();
        }
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        toggleCurtain();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSpinning, activePrize, eligibleAttendees.length, isPrizeModalOpen, isCurtainClosed, pendingWinner]);

  // Winner Confirmation & Reroll Handlers (Inline - No Popup)
  const handleConfirmWinner = () => {
    if (pendingWinner && activePrize) {
      doorprizeSound.playConfirmWinner();
      setIsCurtainClosed(false); // Pastikan tirai tetap terbuka untuk podium pemenang!
      setConfirmedAnnouncement({ winner: pendingWinner, prize: activePrize });
      broadcastSyncMessage({
        type: 'CMD_CONFIRM_WINNER',
        payload: { winner: pendingWinner, prize: activePrize },
        timestamp: Date.now(),
      });
      onConfirmWinner(pendingWinner, activePrize);
      setPendingWinner(null);
      setSpinPhase('idle');
    }
  };

  const handleReroll = () => {
    setConfirmedAnnouncement(null);
    setPendingWinner(null);
    setSpinPhase('idle');
    setTimeout(() => {
      startJackpotSpin();
    }, 400);
  };

  const displayScreenUrl = typeof window !== 'undefined' ? `${window.location.origin}/on-air` : 'http://localhost:3002/on-air';

  const handleCopyScreenUrl = async () => {
    const copied = await copyTextToClipboard(displayScreenUrl);
    if (copied) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 flex flex-col gap-2 overflow-hidden bg-slate-950 text-white select-none">
      {/* 1. TOP HEADER & OPERATOR CONTROLS */}
      <header className="h-13 sm:h-14 px-3 sm:px-4 bg-slate-950 border-b border-slate-800/90 flex items-center justify-between gap-2 shrink-0 z-20">
        {/* Left: Section Title */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
          <h1 className="text-sm sm:text-base font-black tracking-wider text-white uppercase">
            Kontrol Operator
          </h1>
        </div>

        {/* Center: Target Hadiah Badge */}
        {activePrize && (
          <div className="hidden sm:flex items-center gap-2 bg-slate-900/90 border border-slate-700/80 px-3 py-1.5 rounded-full shadow-inner">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs text-slate-400">Target Hadiah:</span>
            <span className="text-xs font-black text-white truncate max-w-[160px] md:max-w-[260px]">
              {activePrize.name}
            </span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
              Sisa {activePrize.remainingQty}
            </span>
          </div>
        )}

        {/* Right: Stage Operator Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* TOMBOL COPY URL LAYAR (Kembalikan tombol copy URL) */}
          <button
            onClick={handleCopyScreenUrl}
            title="Salin URL Layar untuk vMix / OBS / Resolume / Projector"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-black text-[11px] sm:text-xs transition-all shadow-md shadow-blue-600/30 active:scale-95 shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Tersalin!' : 'Salin URL Layar'}</span>
          </button>

          {/* PILIH HADIAH Button (Opens Modal) */}
          <button
            onClick={() => setIsPrizeModalOpen(true)}
            title="Pilih hadiah undian aktif"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-amber-300 hover:text-amber-200 border border-amber-500/40 hover:border-amber-400 font-bold text-[11px] sm:text-xs transition-all active:scale-95 shrink-0"
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Pilih Hadiah</span>
          </button>

          {/* Sound Toggle */}
          {onToggleSound && (
            <button
              onClick={onToggleSound}
              title={soundEnabled ? 'Matikan Efek Suara' : 'Aktifkan Efek Suara'}
              className={`p-2 rounded-xl transition-all border shrink-0 ${
                soundEnabled
                  ? 'bg-slate-900 text-sky-400 border-slate-700 hover:bg-slate-800'
                  : 'bg-slate-900 text-slate-500 border-slate-800 hover:bg-slate-800'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}

          {/* Fullscreen Toggle */}
          {onToggleFullscreen && (
            <button
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Keluar Fullscreen' : 'Layar Penuh (F11)'}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-all shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </header>

      {/* 2. OPERATOR MASTER CONTROL CANVAS (NO CURTAIN - FULL CONTROL) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-2.5 sm:gap-3 flex-1 min-h-0 px-2 sm:px-3 pb-2 sm:pb-3 overflow-hidden">
        {/* Left 3 cols: Prize Selector (Kotak Hijau) + Compact Jackpot Stage (Kotak Biru) */}
        <div className="lg:col-span-3 flex flex-col h-full min-h-0 gap-2.5 overflow-hidden">
          {/* A. KOTAK HIJAU: EMBEDDED PRIZE SELECTOR (FIXED HEIGHT DENGAN PAGINATION) */}
          <div className="bg-slate-900/95 rounded-2xl p-2.5 sm:p-3 border border-slate-800 shadow-xl flex flex-col shrink-0 h-[215px] justify-between overflow-hidden">
            {/* Header: Title, Active Target & Pagination Controls */}
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Gift className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <span>PILIH TARGET HADIAH UNDIAN</span>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    {prizes.length} Hadiah
                  </span>
                </h3>
              </div>

              {/* Right: Active Target & Pagination */}
              <div className="flex items-center gap-2.5">
                <div className="text-[11px] text-slate-400 hidden md:inline">
                  Target Terpilih:{' '}
                  <span className="text-amber-300 font-extrabold">{activePrize?.name || '-'}</span>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-1 bg-slate-950/90 border border-slate-800 px-2 py-0.5 rounded-xl">
                  <button
                    type="button"
                    disabled={prizePage <= 1}
                    onClick={() => setPrizePage((p) => Math.max(1, p - 1))}
                    title="Halaman Sebelumnya"
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  {/* Page indicator & direct page dots/numbers */}
                  <div className="flex items-center gap-1 px-1">
                    {totalPrizePages > 1 ? (
                      Array.from({ length: totalPrizePages }).map((_, i) => {
                        const pageNum = i + 1;
                        const isCurrent = prizePage === pageNum;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setPrizePage(pageNum)}
                            className={`w-5 h-5 rounded-md text-[10px] font-black transition-all ${
                              isCurrent
                                ? 'bg-amber-400 text-slate-950 shadow-sm'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400 font-mono">1/1</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={prizePage >= totalPrizePages}
                    onClick={() => setPrizePage((p) => Math.min(totalPrizePages, p + 1))}
                    title="Halaman Berikutnya"
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Grid of Prize Selector Buttons (Fixed 2 Rows, Paginated) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 min-h-0 overflow-hidden">
              {paginatedPrizes.map((p) => {
                const isSelected = activePrize?.id === p.id;
                const isDepleted = p.remainingQty <= 0;

                return (
                  <button
                    key={p.id}
                    disabled={isSpinning}
                    onClick={() => {
                      onSelectPrize(p.id);
                      doorprizeSound.playDing();
                    }}
                    className={`p-2 rounded-xl text-left transition-all relative flex flex-col justify-between border cursor-pointer h-full min-h-0 ${
                      isSelected
                        ? 'border-amber-400 bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-slate-900 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/40'
                        : isDepleted
                        ? 'border-slate-800/60 bg-slate-950/40 opacity-50 hover:opacity-80'
                        : 'border-slate-800 hover:border-slate-700 bg-slate-950/80 hover:bg-slate-900'
                    }`}
                  >
                    {/* Top Row: Category + Quota */}
                    <div className="flex items-center justify-between gap-1 w-full shrink-0">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-slate-800/90 text-slate-400 truncate max-w-[90px]">
                        {p.category || 'Hadiah'}
                      </span>
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.2 rounded-full shrink-0 ${
                          isDepleted
                            ? 'bg-rose-950/80 text-rose-400 border border-rose-800/60'
                            : isSelected
                            ? 'bg-amber-400 text-slate-950 font-black'
                            : 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                        }`}
                      >
                        {isDepleted ? 'HABIS' : `Sisa ${p.remainingQty}`}
                      </span>
                    </div>

                    {/* Middle Row: Image/Icon + Name */}
                    <div className="flex items-center gap-2 min-w-0 my-0.5 flex-1">
                      {p.imageUrl ? (
                        <div className="w-7 h-7 rounded-lg overflow-hidden bg-slate-900 border border-slate-700/80 shrink-0 flex items-center justify-center">
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className={`w-7 h-7 rounded-lg border shrink-0 flex items-center justify-center ${
                          isSelected ? 'bg-amber-400/20 text-amber-300 border-amber-400/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {getPrizeIcon(p.category)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h4 className={`text-xs font-black truncate leading-tight ${isSelected ? 'text-amber-200' : 'text-white'}`}>
                          {p.name}
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">
                          {p.sponsor || 'Sponsor Event'}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Status Indicator */}
                    <div className="pt-0.5 border-t border-slate-800/60 flex items-center justify-between text-[9px] shrink-0">
                      <span className="text-slate-500 font-medium">Total: {p.totalQty} Unit</span>
                      {isSelected && (
                        <span className="text-amber-300 font-extrabold flex items-center gap-0.5">
                          ● AKTIF
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* B. KOTAK BIRU: COMPACT JACKPOT CABINET & CONTROLS */}
          <div className="relative bg-slate-900/90 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 shadow-2xl border-2 sm:border-3 border-sky-500/30 overflow-hidden text-white flex flex-col flex-1 min-h-0 justify-between">
            {/* Ambient Lights */}
            <div className={`absolute -top-32 -right-32 w-80 h-80 ${theme.glow1} rounded-full blur-3xl pointer-events-none opacity-30`} />
            <div className={`absolute -bottom-32 -left-32 w-80 h-80 ${theme.glow2} rounded-full blur-3xl pointer-events-none opacity-30`} />

            {/* Arena Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-1.5 sm:mb-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-[11px] sm:text-xs uppercase font-black tracking-widest text-sky-200">
                  PANGGUNG OPERATOR (LIVE CONTROL)
                </span>
                <span className="bg-white/10 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white">
                  {eligibleAttendees.length} Tamu Siap Diundi
                </span>
              </div>

              {/* Shortcut Hints */}
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-semibold tracking-wide">
                Shortcut: <span className="text-amber-300 font-bold bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">[SPASI]</span> = Putar Jackpot • <span className="text-amber-300 font-bold bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">[T]</span> = Tutup/Buka Tirai
              </div>
            </div>

            {/* THE JACKPOT CABINET / REEL FRAME (OPEN & CLEAR - NO CURTAIN) */}
            <div className="relative bg-slate-950/95 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border-2 border-sky-400/40 shadow-inner overflow-hidden flex-1 min-h-0 flex flex-col justify-between">
              {/* LED dots top & bottom */}
              <div className="absolute top-1.5 left-4 right-4 flex justify-between pointer-events-none">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-all duration-300 ${
                      isSpinning
                        ? i % 2 === 0
                          ? 'bg-amber-300 shadow-amber-300 shadow-md animate-pulse'
                          : 'bg-sky-400 shadow-sky-400 shadow-md'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              <div className="absolute bottom-1.5 left-4 right-4 flex justify-between pointer-events-none">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-all duration-300 ${
                      isSpinning
                        ? i % 2 === 1
                          ? 'bg-amber-300 shadow-amber-300 shadow-md animate-pulse'
                          : 'bg-sky-400 shadow-sky-400 shadow-md'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Viewport Window - DIRECT LIVE DISPLAY FOR OPERATOR */}
              <div className="relative my-1.5 sm:my-2 overflow-hidden rounded-xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 shadow-2xl flex-1 min-h-0 flex items-center justify-center">
                {/* Vignette Gradients */}
                <div className="absolute inset-x-0 top-0 h-10 sm:h-14 bg-gradient-to-b from-slate-950 via-slate-950/80 to-transparent z-10 pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-10 sm:h-14 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent z-10 pointer-events-none" />

                {/* Center Glowing Win Reticle */}
                <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 h-16 sm:h-20 md:h-24 rounded-xl sm:rounded-2xl border-2 border-amber-400/90 bg-gradient-to-r from-amber-500/10 via-sky-400/15 to-amber-500/10 z-10 pointer-events-none shadow-[0_0_25px_rgba(251,191,36,0.25)] flex items-center justify-between px-3">
                  <div className="text-amber-400 font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1 drop-shadow animate-pulse">
                    <span>▶</span>
                    <span className="hidden sm:inline">WINNER</span>
                  </div>
                  <div className="text-amber-400 font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1 drop-shadow animate-pulse">
                    <span className="hidden sm:inline">WINNER</span>
                    <span>◀</span>
                  </div>
                </div>

                {/* Animated Roller Items */}
                <div className="w-full h-full flex flex-col items-center justify-between py-2 select-none">
                  {/* Previous peek item */}
                  <div className="h-5 sm:h-6 flex items-center justify-center px-4 w-full shrink-0">
                    {prevReelItem ? (
                      <div
                        className={`text-slate-500 text-[11px] sm:text-xs font-semibold truncate max-w-md transition-all duration-100 ${
                          isSpinning ? 'blur-[1.5px] opacity-40' : 'opacity-50'
                        }`}
                      >
                        #{prevReelItem.no} {prevReelItem.name} {prevReelItem.organization ? `(${prevReelItem.organization})` : ''}
                      </div>
                    ) : (
                      <div className="h-5 sm:h-6" />
                    )}
                  </div>

                  {/* ACTIVE FOCUS REEL ITEM */}
                  <div
                    className={`relative z-20 flex flex-col items-center justify-center text-center px-4 w-full max-w-2xl flex-1 min-h-0 transition-all ${
                      isSpinning && spinPhase === 'spinning'
                        ? 'blur-[1.5px] scale-98 opacity-90'
                        : 'scale-100 opacity-100'
                    }`}
                  >
                    {reelItem ? (
                      <>
                        {/* 1. Badge slot */}
                        <div className="flex items-center justify-center mb-1 shrink-0">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-sky-200 text-[11px] sm:text-xs font-bold">
                            <span>No. Undangan #{reelItem.no}</span>
                            {reelItem.classification && (
                              <span className="text-amber-300 font-extrabold">• {reelItem.classification}</span>
                            )}
                          </div>
                        </div>

                        {/* 2. Winner Name slot (Konsisten 1 baris fix, tidak geser naik-turun) */}
                        <div className="w-full h-10 sm:h-12 flex items-center justify-center px-3 overflow-hidden my-0.5 shrink-0">
                          <h2 className="w-full text-lg sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-none whitespace-nowrap truncate text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                            {formatCandidateName(reelItem.name, 34)}
                          </h2>
                        </div>

                        {/* 3. Position & Organization slot */}
                        <div className="w-full flex items-center justify-center px-2 shrink-0 mt-0.5">
                          {(reelItem.position || reelItem.organization) ? (
                            <div className="flex flex-wrap items-center justify-center gap-1.5 text-sky-200 font-semibold text-[11px] sm:text-xs line-clamp-1">
                              {reelItem.position && (
                                <span className="inline-flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-lg backdrop-blur-sm truncate max-w-[240px]">
                                  <Briefcase className="w-3 h-3 text-amber-300 shrink-0" />
                                  <span className="truncate">{reelItem.position}</span>
                                </span>
                              )}
                              {reelItem.organization && (
                                <span className="inline-flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-lg backdrop-blur-sm truncate max-w-[280px]">
                                  <Building2 className="w-3 h-3 text-sky-300 shrink-0" />
                                  <span className="truncate">{reelItem.organization}</span>
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px] font-medium">
                              Tamu Undangan Sah
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="text-slate-400 text-xs sm:text-sm italic">
                        Belum ada peserta yang siap diundi.
                      </div>
                    )}
                  </div>

                  {/* Next peek item */}
                  <div className="h-5 sm:h-6 flex items-center justify-center px-4 w-full shrink-0">
                    {nextReelItem ? (
                      <div
                        className={`text-slate-500 text-[11px] sm:text-xs font-semibold truncate max-w-md transition-all duration-100 ${
                          isSpinning ? 'blur-[1.5px] opacity-40' : 'opacity-50'
                        }`}
                      >
                        #{nextReelItem.no} {nextReelItem.name} {nextReelItem.organization ? `(${nextReelItem.organization})` : ''}
                      </div>
                    ) : (
                      <div className="h-5 sm:h-6" />
                    )}
                  </div>
                </div>
              </div>

              {/* Action Bar (Duration + Big Spin Button OR Inline Winner Confirmation) */}
              {pendingWinner ? (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-950/70 via-slate-900 to-emerald-950/70 border-2 border-amber-400 shadow-xl shadow-amber-500/20 animate-fade-in w-full shrink-0">
                  {/* Left: Winner info banner */}
                  <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xl shrink-0 shadow-md">
                      🏆
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-800">
                          HASIL UNDIAN TERPILIH
                        </span>
                        <span className="text-xs sm:text-sm font-black text-white truncate">
                          #{pendingWinner.no} {pendingWinner.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 truncate mt-0.5">
                        Target Hadiah: <span className="text-amber-300 font-extrabold">{activePrize?.name}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Inline Confirmation Actions (Tanpa Popup) */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={handleReroll}
                      className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white border border-slate-700 hover:border-rose-500/50 font-black text-xs transition-all active:scale-95 cursor-pointer"
                      title="Batalkan hasil ini dan putar jackpot lagi [R / Esc]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Putar Ulang [R]</span>
                    </button>

                    <button
                      onClick={handleConfirmWinner}
                      className="flex items-center gap-2 px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-slate-950 font-black text-xs sm:text-sm tracking-wide transition-all shadow-lg shadow-emerald-500/30 border-2 border-emerald-300 active:scale-95 cursor-pointer animate-pulse"
                      title="Sahkan pemenang dan simpan ke daftar pemenang sah [Enter]"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>SAHKAN PEMENANG [ENTER]</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pt-1.5 sm:pt-2 shrink-0">
                  {/* Duration Mode Selector */}
                  <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-slate-800">
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 px-1.5">Durasi:</span>
                    {(['fast', 'normal', 'dramatic'] as JackpotDuration[]).map((mode) => (
                      <button
                        key={mode}
                        disabled={isSpinning}
                        onClick={() => setDurationMode(mode)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-all ${
                          durationMode === mode
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {mode === 'fast' ? 'Cepat (3s)' : mode === 'normal' ? 'Normal (5s)' : 'Dramatis (8s)'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {confirmedAnnouncement && !isCurtainClosed && (
                      <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-300 text-xs font-bold animate-pulse">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pemenang tayang di layar On-Air. Tekan <b>Tutup Tirai [T]</b> untuk kembali.</span>
                      </div>
                    )}

                    {/* TOMBOL TUTUP / BUKA TIRAI ON-AIR */}
                    <button
                      disabled={isSpinning}
                      onClick={toggleCurtain}
                      title="Tutup / Buka Tirai Teater pada Layar On-Air [T]"
                      className={`flex items-center gap-1.5 px-3.5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all border shadow-md active:scale-95 shrink-0 disabled:opacity-50 ${
                        confirmedAnnouncement && !isCurtainClosed
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/30 animate-bounce'
                          : isCurtainClosed
                          ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-400/50 shadow-amber-500/10'
                          : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      <span>🎭</span>
                      <span>{isCurtainClosed ? 'Buka Tirai [T]' : 'Tutup Tirai [T]'}</span>
                    </button>

                    {/* THE GIANT SPIN BUTTON */}
                    <button
                      disabled={isSpinning || !activePrize || activePrize.remainingQty <= 0 || eligibleAttendees.length === 0}
                      onClick={startJackpotSpin}
                      className={`group relative flex items-center justify-center gap-2.5 px-8 sm:px-12 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base md:text-lg tracking-wider uppercase transition-all shadow-xl ${
                        isSpinning
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed border-2 border-slate-700'
                          : !activePrize || activePrize.remainingQty <= 0 || eligibleAttendees.length === 0
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed border-2 border-slate-700'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:via-amber-400 hover:to-yellow-400 text-slate-950 border-2 border-yellow-200 shadow-amber-500/40 hover:scale-[1.02] active:scale-95 animate-pulse'
                      }`}
                    >
                      <Flame
                        className={`w-5 h-5 ${
                          isSpinning ? 'animate-spin text-slate-400' : 'text-slate-950'
                        }`}
                      />
                      <span>{isSpinning ? 'MEMUTAR JACKPOT...' : 'PUTAR UNDIAN [SPASI]'}</span>
                      <Zap className="w-4 h-4 text-slate-950" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 col: Live Winner Feed & Active Prize Card */}
        <div className="flex flex-col h-full min-h-0 gap-2.5 sm:gap-3 overflow-hidden">
          {/* Active Prize Focus Display */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-lg flex flex-col justify-between shrink-0">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400 bg-sky-950/80 px-2.5 py-0.5 rounded-full border border-sky-800/60">
                  HADIAH AKTIF
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  {activePrize?.category || 'Electronic'}
                </span>
              </div>

              {/* Prize Image if available (1:1 Ratio with transparent alpha support) */}
              {activePrize?.imageUrl && (
                <div className="my-2 w-full h-28 rounded-xl overflow-hidden bg-slate-900/80 border border-slate-800 flex items-center justify-center p-1.5">
                  <img
                    src={activePrize.imageUrl}
                    alt={activePrize.name}
                    className="w-full h-full object-contain drop-shadow-md"
                  />
                </div>
              )}

              <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug line-clamp-1">
                {activePrize?.name || 'Pilih Hadiah'}
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-medium line-clamp-1">
                Sponsor: <span className="text-sky-300 font-bold">{activePrize?.sponsor || '-'}</span>
              </p>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 block font-medium">Sisa Kuota</span>
                <span className="text-xl sm:text-2xl font-black text-white">
                  {activePrize?.remainingQty ?? 0}{' '}
                  <span className="text-xs text-slate-500 font-semibold">/ {activePrize?.totalQty ?? 0}</span>
                </span>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-500 block font-medium">Sudah Diundi</span>
                <span className="text-xl sm:text-2xl font-black text-emerald-400">
                  {(activePrize?.totalQty ?? 0) - (activePrize?.remainingQty ?? 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Recent Winners Mini Ticker */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-lg flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-black text-white uppercase tracking-wide">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>PEMENANG TERKINI</span>
              </div>
              <span className="text-[10px] font-bold text-sky-300 bg-sky-950/80 px-2 py-0.5 rounded-full border border-sky-800/60">
                Total: {recentWinners.length}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {recentWinners.length === 0 ? (
                <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center text-slate-500 text-xs px-2">
                  <Sparkles className="w-6 h-6 text-slate-600 mb-1.5" />
                  <span>Belum ada pemenang yang disahkan.</span>
                  <span className="text-[10px] text-slate-600 mt-0.5">
                    Putar jackpot untuk menentukan pemenang!
                  </span>
                </div>
              ) : (
                recentWinners.map((winner) => (
                  <div
                    key={winner.id}
                    className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition-all text-left"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-black text-amber-400 uppercase">
                        #{winner.attendeeNo}
                      </span>
                      <span className="text-[10px] text-slate-500 truncate">
                        {winner.timestamp.slice(11, 16) || winner.timestamp}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-white leading-snug line-clamp-1">
                      {winner.attendeeName}
                    </div>
                    {winner.attendeeOrg && (
                      <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        {winner.attendeeOrg}
                      </div>
                    )}
                    <div className="mt-1.5 pt-1 border-t border-slate-800/80 text-[10px] font-bold text-amber-300 line-clamp-1 flex items-center gap-1">
                      <Gift className="w-3 h-3 text-amber-400 shrink-0" />
                      <span>{winner.prizeName}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Prize Selection Modal */}
      <PrizeSelectorModal
        isOpen={isPrizeModalOpen}
        onClose={() => setIsPrizeModalOpen(false)}
        prizes={prizes}
        selectedPrizeId={activePrize?.id || null}
        onSelectPrize={onSelectPrize}
        isSpinning={isSpinning}
      />
    </div>
  );
};
