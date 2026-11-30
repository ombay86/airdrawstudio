'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Attendee, Prize, EventConfig, OnAirSyncState, SyncMessage, formatCandidateName } from '@/lib/doorprize-types';
import { CURTAIN_PALETTES } from '@/lib/doorprize-themes';
import { DEFAULT_EVENT_CONFIG, DEFAULT_PRIZES } from '@/lib/doorprize-defaults';
import { getStoredSyncState, subscribeToSyncMessages, fetchServerSyncState } from '@/lib/doorprize-sync';
import { getActiveProject } from '@/lib/doorprize-projects';
import { loadAllScreens, fetchScreensFromCloud } from '@/lib/doorprize-screens';
import { doorprizeSound } from '@/lib/doorprize-audio';
import { Gift, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';

const REPEAT_COUNT = 5; // Untuk infinite loop carousel yang selalu bisa centering

function triggerCelebrationConfetti() {
  if (typeof window === 'undefined') return;
  const count = 220;
  const defaults = {
    origin: { y: 0.6 },
    colors: ['#f59e0b', '#3b82f6', '#ec4899', '#10b981', '#ffffff', '#eab308'],
    zIndex: 9999,
  };

  const fire = (particleRatio: number, opts: confetti.Options) => {
    try {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    } catch {}
  };

  fire(0.25, { spread: 26, startVelocity: 55 });
  fire(0.2, { spread: 60 });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
  fire(0.1, { spread: 120, startVelocity: 45 });

  setTimeout(() => {
    try {
      confetti({
        particleCount: 90,
        angle: 60,
        spread: 60,
        origin: { x: 0.05, y: 0.65 },
        colors: defaults.colors,
        zIndex: 9999,
      });
      confetti({
        particleCount: 90,
        angle: 120,
        spread: 60,
        origin: { x: 0.95, y: 0.65 },
        colors: defaults.colors,
        zIndex: 9999,
      });
    } catch {}
  }, 350);
}

export default function DedicatedOnAirPage() {
  const [config, setConfig] = useState<EventConfig>(DEFAULT_EVENT_CONFIG);
  const [prizes, setPrizes] = useState<Prize[]>(DEFAULT_PRIZES);
  const [selectedPrize, setSelectedPrize] = useState<Prize | null>(null);
  const [isCurtainClosed, setIsCurtainClosed] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningCandidate, setSpinningCandidate] = useState<Attendee | null>(null);
  const [winnerCandidate, setWinnerCandidate] = useState<Attendee | null>(null);
  const [winnerModalOpen, setWinnerModalOpen] = useState(false);
  const [confirmedWinner, setConfirmedWinner] = useState<Attendee | null>(null);
  const [confirmedPrize, setConfirmedPrize] = useState<Prize | null>(null);
  const [, setIsConnected] = useState(false);

  // Screen layout & styling params
  const [bgMode, setBgMode] = useState<'default' | 'transparent' | 'black'>('default');
  const [backdropUrl, setBackdropUrl] = useState<string>('');
  const [aspectRatioStr, setAspectRatioStr] = useState<string>('10 / 3.5');
  const [boxDimensions, setBoxDimensions] = useState<{ width: string; height: string }>({
    width: '100vw',
    height: '35vw',
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const curtainStyle = CURTAIN_PALETTES[config.curtainColor] || CURTAIN_PALETTES.red;

  // 1. Parse URL query params (?ratio=10:3.5&w=2836&h=993&curtain=1&bg=default&sound=1&screenId=...&bgUrl=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const bg = params.get('bg');
    if (bg === 'transparent') setBgMode('transparent');
    else if (bg === 'black') setBgMode('black');

    const sound = params.get('sound');
    if (sound === '0' || sound === 'false') {
      doorprizeSound.enabled = false;
    }

    const curtainParam = params.get('curtain');
    if (curtainParam === '0' || curtainParam === 'false') {
      setIsCurtainClosed(false);
    }

    // Custom backdrop per screen settings (local + Cloud DB Neon Postgres)
    const bgUrlParam = params.get('bgUrl');
    const screenIdParam = params.get('screenId') || params.get('id');

    const applyScreenBackdrop = (screensList: ReturnType<typeof loadAllScreens>) => {
      if (!screensList || screensList.length === 0) return;
      const match = screenIdParam
        ? screensList.find((s) => s.id === screenIdParam)
        : screensList.find((s) => Boolean(s.backdropUrl));
      if (match && match.backdropUrl !== undefined) {
        setBackdropUrl(match.backdropUrl || '');
      }
    };

    if (bgUrlParam && !bgUrlParam.startsWith('data:')) {
      setBackdropUrl(bgUrlParam);
    } else {
      applyScreenBackdrop(loadAllScreens());
      fetchScreensFromCloud().then((cloudScreens) => {
        if (cloudScreens) applyScreenBackdrop(cloudScreens);
      });
    }

    const ratioParam = params.get('ratio');
    const w = parseInt(params.get('w') || '0', 10);
    const h = parseInt(params.get('h') || '0', 10);

    let rw = 10;
    let rh = 3.5;

    if (w > 0 && h > 0) {
      rw = w;
      rh = h;
    } else if (ratioParam) {
      if (ratioParam === '10:3.5') {
        rw = 10;
        rh = 3.5;
      } else if (ratioParam === '16:9') {
        rw = 16;
        rh = 9;
      } else if (ratioParam === '9:16') {
        rw = 9;
        rh = 16;
      } else if (ratioParam === '4:3') {
        rw = 4;
        rh = 3;
      } else if (ratioParam === '21:9') {
        rw = 21;
        rh = 9;
      } else if (ratioParam.includes(':')) {
        const parts = ratioParam.split(':');
        const pw = parseFloat(parts[0]);
        const ph = parseFloat(parts[1]);
        if (pw > 0 && ph > 0) {
          rw = pw;
          rh = ph;
        }
      }
    }

    setAspectRatioStr(`${rw} / ${rh}`);

    // Dynamic pixel-perfect scaling to maintain fixed aspect ratio in OBS/vMix viewport
    const calculateBoxSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const targetRatio = rw / rh;

      let calcWidth = vw;
      let calcHeight = vw / targetRatio;

      if (calcHeight > vh) {
        calcHeight = vh;
        calcWidth = vh * targetRatio;
      }

      setBoxDimensions({
        width: `${Math.floor(calcWidth)}px`,
        height: `${Math.floor(calcHeight)}px`,
      });
    };

    calculateBoxSize();
    window.addEventListener('resize', calculateBoxSize);
    return () => window.removeEventListener('resize', calculateBoxSize);
  }, []);

  // 2. Initial state hydration from active project, localStorage, and Server (LAN cross-device)
  useEffect(() => {
    try {
      const active = getActiveProject();
      if (active && active.config) {
        setConfig(active.config);
      }
      if (active && active.prizes && active.prizes.length > 0) {
        setPrizes(active.prizes);
        setSelectedPrize(active.prizes[0]);
      }
    } catch {}

    const applyState = (state: OnAirSyncState) => {
      if (state.config) setConfig(state.config);
      if (state.allPrizes && state.allPrizes.length > 0) {
        setPrizes(state.allPrizes);
      }
      if (state.selectedPrize) setSelectedPrize(state.selectedPrize);
      setIsCurtainClosed(state.isCurtainClosed ?? true);
      setIsSpinning(state.isSpinning ?? false);
      setSpinningCandidate(state.spinningCandidate ?? null);
      setWinnerCandidate(state.winnerCandidate ?? null);
      setWinnerModalOpen(state.winnerModalOpen ?? false);
      setConfirmedWinner(state.confirmedWinner ?? null);
      setConfirmedPrize(state.confirmedPrize ?? null);
      setIsConnected(true);
    };

    const initialState = getStoredSyncState();
    if (initialState) {
      applyState(initialState);
    }

    // Hydrate directly from Next.js server (crucial for remote PCs / vMix on LAN!)
    fetchServerSyncState().then((res) => {
      if (res?.latestState) {
        applyState(res.latestState);
      }
    });

    // Periodic poll from server as network fallback
    const pollTimer = setInterval(() => {
      fetchServerSyncState().then((res) => {
        if (res?.latestState) {
          const s = res.latestState;
          if (s.config) {
            setConfig((prev) => (JSON.stringify(prev) !== JSON.stringify(s.config) ? s.config : prev));
          }
          if (s.allPrizes && s.allPrizes.length > 0) {
            setPrizes((prev) => (JSON.stringify(prev) !== JSON.stringify(s.allPrizes) ? s.allPrizes! : prev));
          }
          if (s.selectedPrize) {
            setSelectedPrize((prev) => (prev?.id !== s.selectedPrize?.id ? s.selectedPrize! : prev));
          }
        }
      });
    }, 2000);

    return () => clearInterval(pollTimer);
  }, []);

  // 3. Listen to live sync messages from Operator Console
  useEffect(() => {
    let localSpinTimer: ReturnType<typeof setInterval> | null = null;
    const stopLocalSpin = () => {
      if (localSpinTimer) {
        clearInterval(localSpinTimer);
        localSpinTimer = null;
      }
    };

    const unsubscribe = subscribeToSyncMessages((msg: SyncMessage) => {
      setIsConnected(true);

      switch (msg.type) {
        case 'SYNC_CONFIG': {
          if (msg.payload?.config) {
            setConfig(msg.payload.config);
          }
          break;
        }

        case 'SYNC_SCREENS': {
          fetchScreensFromCloud().then((cloudScreens) => {
            if (!cloudScreens || typeof window === 'undefined') return;
            const params = new URLSearchParams(window.location.search);
            const screenIdParam = params.get('screenId') || params.get('id');
            const match = screenIdParam
              ? cloudScreens.find((s) => s.id === screenIdParam)
              : cloudScreens.find((s) => Boolean(s.backdropUrl));
            if (match) {
              setBackdropUrl(match.backdropUrl || '');
            }
          });
          break;
        }

        case 'SYNC_FULL_STATE': {
          const state: OnAirSyncState = msg.payload;
          if (state.config) setConfig(state.config);
          if (state.allPrizes && state.allPrizes.length > 0) setPrizes(state.allPrizes);
          setSelectedPrize(state.selectedPrize ?? null);
          setIsCurtainClosed(state.isCurtainClosed ?? false);
          if (!state.isSpinning) stopLocalSpin();
          setIsSpinning(state.isSpinning ?? false);
          if (state.spinningCandidate) setSpinningCandidate(state.spinningCandidate);
          setWinnerCandidate(state.winnerCandidate ?? null);
          setWinnerModalOpen(state.winnerModalOpen ?? false);
          setConfirmedWinner(state.confirmedWinner ?? null);
          setConfirmedPrize(state.confirmedPrize ?? null);
          break;
        }

        case 'CMD_SPIN_START': {
          // Ketika pengundian dimulai:
          // Card hadiah menghilang dan tirai terbuka!
          stopLocalSpin();
          setIsCurtainClosed(false);
          setIsSpinning(true);
          setWinnerModalOpen(false);
          setWinnerCandidate(null);
          doorprizeSound.playLeverPull();

          // Smooth local 60fps reel animation for remote / Vercel On-Air screens
          const candidates: Attendee[] = Array.isArray(msg.payload?.sampleCandidates)
            ? msg.payload.sampleCandidates
            : [];
          if (candidates.length > 0) {
            let idx = 0;
            localSpinTimer = setInterval(() => {
              const cand = candidates[idx % candidates.length];
              idx++;
              setSpinningCandidate(cand);
              doorprizeSound.playTick();
            }, 85);
          }
          break;
        }

        case 'CMD_SPIN_TICK': {
          // If local BroadcastChannel ticks arrive, prefer them over local timer
          stopLocalSpin();
          if (msg.payload?.candidate) {
            setSpinningCandidate(msg.payload.candidate);
            doorprizeSound.playTick();
          }
          break;
        }

        case 'CMD_SPIN_FINISH': {
          stopLocalSpin();
          setIsSpinning(false);
          doorprizeSound.playDing();
          if (msg.payload?.winner) {
            setWinnerCandidate(msg.payload.winner);
            setSpinningCandidate(msg.payload.winner);
          }
          break;
        }

        case 'CMD_CONFIRM_WINNER': {
          stopLocalSpin();
          setIsSpinning(false);
          setIsCurtainClosed(false);
          setWinnerCandidate(null);
          setSpinningCandidate(null);
          setConfirmedWinner(msg.payload.winner);
          setConfirmedPrize(msg.payload.prize);
          setWinnerModalOpen(true);
          doorprizeSound.playConfirmWinner();
          triggerCelebrationConfetti();
          break;
        }

        case 'CMD_CURTAIN_TOGGLE': {
          stopLocalSpin();
          setIsCurtainClosed(msg.payload.isClosed);
          doorprizeSound.playCurtain();
          if (msg.payload.isClosed) {
            setWinnerModalOpen(false);
            setConfirmedWinner(null);
            setConfirmedPrize(null);
            setWinnerCandidate(null);
            setSpinningCandidate(null);
          }
          break;
        }

        case 'CMD_CLOSE_MODAL': {
          setWinnerModalOpen(false);
          break;
        }

        case 'CMD_SELECT_PRIZE': {
          if (msg.payload?.prize) {
            setSelectedPrize(msg.payload.prize);
          }
          if (msg.payload?.allPrizes) {
            setPrizes(msg.payload.allPrizes);
          }
          break;
        }
      }
    });

    return () => {
      stopLocalSpin();
      unsubscribe();
    };
  }, []);

  // 4. Infinite Prize List: Repeated N times so the selected prize is ALWAYS centered without edge limits
  const extendedPrizes = useMemo(() => {
    if (!prizes || prizes.length === 0) return [];
    return Array.from({ length: REPEAT_COUNT }).flatMap((_, loopIdx) =>
      prizes.map((p, itemIdx) => ({
        ...p,
        uniqueKey: `${p.id}-loop-${loopIdx}`,
        loopIdx,
        itemIdx,
      }))
    );
  }, [prizes]);

  // 5. Smooth Horizontal Scroll to Center Selected Prize Card in Middle Loop (loop index 2)
  useEffect(() => {
    if (!selectedPrize || prizes.length === 0) return;
    const targetKey = `${selectedPrize.id}-loop-2`;

    const centerCard = (smooth = true) => {
      const targetCard = cardRefs.current[targetKey];
      const container = scrollContainerRef.current;
      if (container && targetCard) {
        const cardCenter = targetCard.offsetLeft + targetCard.offsetWidth / 2;
        const containerCenter = container.clientWidth / 2;
        container.scrollTo({
          left: cardCenter - containerCenter,
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    };

    centerCard(true);
    const t = setTimeout(() => centerCard(true), 150);

    const handleResize = () => centerCard(false);
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', handleResize);
    };
  }, [selectedPrize?.id, prizes.length]);

  // Apakah kartu hadiah sedang aktif di panggung?
  // Syarat: saat standby (tirai tertutup & tidak sedang berputar / pengundian / pemenang di podium)
  const showPrizeCards = isCurtainClosed && !isSpinning && !winnerCandidate && !winnerModalOpen;

  // Background style: Mengisi bidang seukurannya saja
  const stageBackgroundStyle: React.CSSProperties =
    bgMode === 'transparent'
      ? { backgroundColor: 'transparent' }
      : bgMode === 'black'
      ? { backgroundColor: '#000000' }
      : {
          backgroundImage: backdropUrl ? `url("${backdropUrl}")` : undefined,
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundColor: '#0a0f1d',
        };

  return (
    <div className="w-screen h-screen overflow-hidden flex items-center justify-center bg-black select-none font-sans relative">
      {/* FIXED ASPECT RATIO STAGE CONTAINER (Bidang seukuran rasio layar, misal 10:3.5) */}
      <div
        className="relative flex flex-col justify-between items-center overflow-hidden z-10 shadow-2xl transition-all duration-300"
        style={{
          width: boxDimensions.width,
          height: boxDimensions.height,
          aspectRatio: aspectRatioStr,
          padding: '0.4rem 1.6rem 0.8rem',
          ...stageBackgroundStyle,
        }}
      >
        {/* 1. TOP HEADER: EVENT LOGO AREA (Dinamis dari Kustomisasi Studio) */}
        <div className="w-full flex-1 max-h-[36%] flex items-center justify-center shrink-0 pt-1 pb-1 z-20">
          {config.logoUrl ? (
            <img
              src={config.logoUrl}
              alt={config.eventName || 'Event Logo'}
              className="h-16 sm:h-20 md:h-28 lg:h-36 max-h-full max-w-[580px] sm:max-w-[680px] lg:max-w-[820px] w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.7)] pointer-events-none"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="text-center px-4">
              {config.eventBadge && (
                <span className="inline-block text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-amber-300 bg-amber-500/15 border border-amber-400/40 px-3 py-0.5 rounded-full mb-1">
                  {config.eventBadge}
                </span>
              )}
              <h1 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
                {config.eventName || 'DOORPRIZE LIVE STAGE'}
              </h1>
              {config.eventSubtitle && (
                <p className="text-xs sm:text-sm md:text-base font-semibold text-amber-200/90 mt-0.5 drop-shadow">
                  {config.eventSubtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 2. PLAKAT METALIK "DOORPRIZE" (1/3 bagian bawah masuk ke dalam tirai, 2/3 berada di luar) */}
        <div className="-mb-3 sm:-mb-4 md:-mb-5 lg:-mb-6 relative z-30 pointer-events-none flex items-center justify-center">
          <img
            src="/doorprize-badge.png"
            alt="DOORPRIZE Badge"
            className="h-9 sm:h-12 md:h-15 lg:h-18 w-auto object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.85)] filter contrast-110"
          />
        </div>

        {/* 3. AREA CURTAIN & STAGE BOX */}
        <div className="w-full h-[57%] max-h-[58%] min-h-[170px] mb-2 sm:mb-3 rounded-3xl relative flex flex-col items-center justify-center overflow-hidden border-3 sm:border-4 border-amber-400/90 shadow-[0_15px_50px_rgba(0,0,0,0.85)] z-10 bg-slate-950/80 backdrop-blur-md">
          {/* Subtle Top LED Strip */}
          <div className="absolute top-2 left-0 right-0 flex justify-around px-8 pointer-events-none z-25">
            {Array.from({ length: 20 }).map((_, i) => (
              <span
                key={i}
                className={`w-2 h-2 rounded-full shadow-lg transition-all duration-300 ${
                  isSpinning
                    ? i % 2 === 0
                      ? 'bg-amber-400 shadow-amber-400/80 animate-ping'
                      : 'bg-sky-400 shadow-sky-400/80 animate-pulse'
                    : 'bg-white/35 shadow-white/20'
                }`}
              />
            ))}
          </div>

          {/* THEATER CURTAIN LAYER (Tirai berada di belakang kartu saat tertutup, dan membuka saat pengundian dimulai) */}
          <div
            className={`absolute inset-0 z-15 transition-all duration-1000 ease-in-out pointer-events-none flex ${
              isCurtainClosed ? 'opacity-100' : 'opacity-0 scale-105 pointer-events-none'
            }`}
          >
            {/* Left Curtain Wing */}
            <div
              className={`w-1/2 h-full transition-transform duration-1000 ease-in-out relative border-r-2 border-amber-300/40 shadow-2xl ${
                isCurtainClosed ? 'translate-x-0' : '-translate-x-full'
              }`}
              style={{
                background: curtainStyle.leftGrad,
                boxShadow: 'inset -20px 0 40px rgba(0,0,0,0.8), 10px 0 30px rgba(0,0,0,0.9)',
              }}
            >
              <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(90deg,transparent,transparent_25px,rgba(0,0,0,0.5)_25px,rgba(0,0,0,0.5)_50px)]" />
              <div className="absolute top-0 bottom-0 right-0 w-2.5 bg-gradient-to-b from-amber-400 via-yellow-200 to-amber-500 shadow-md" />
            </div>

            {/* Right Curtain Wing */}
            <div
              className={`w-1/2 h-full transition-transform duration-1000 ease-in-out relative border-l-2 border-amber-300/40 shadow-2xl ${
                isCurtainClosed ? 'translate-x-0' : 'translate-x-full'
              }`}
              style={{
                background: curtainStyle.rightGrad,
                boxShadow: 'inset 20px 0 40px rgba(0,0,0,0.8), -10px 0 30px rgba(0,0,0,0.9)',
              }}
            >
              <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(90deg,transparent,transparent_25px,rgba(0,0,0,0.5)_25px,rgba(0,0,0,0.5)_50px)]" />
              <div className="absolute top-0 bottom-0 left-0 w-2.5 bg-gradient-to-b from-amber-400 via-yellow-200 to-amber-500 shadow-md" />
            </div>
          </div>

          {/* CARD HADIAH DI DEPAN TIRAI (Infinite Horizontal Scroll Carousel) */}
          {/* Menghilang setiap pengundian dimulai dan tirai terbuka */}
          <div
            className={`w-full h-full relative z-20 transition-all duration-700 ${
              showPrizeCards
                ? 'opacity-100 scale-100 pointer-events-auto'
                : 'opacity-0 scale-90 pointer-events-none'
            }`}
          >
            <div
              ref={scrollContainerRef}
              className="w-full h-full flex items-center gap-5 sm:gap-7 overflow-x-auto py-2 px-12 sm:px-24 scroll-smooth scrollbar-none snap-x snap-mandatory"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              {extendedPrizes.map((p) => {
                const isActive = p.id === selectedPrize?.id;
                const isDepleted = p.remainingQty === 0;

                return (
                  <div
                    key={p.uniqueKey}
                    ref={(el) => {
                      cardRefs.current[p.uniqueKey] = el;
                    }}
                    onClick={() => setSelectedPrize(p)}
                    className={`snap-center shrink-0 w-38 sm:w-46 md:w-52 lg:w-56 rounded-3xl p-2 sm:p-2.5 flex flex-col items-center justify-between cursor-pointer select-none transition-all duration-500 transform ${
                      isActive
                        ? 'scale-105 sm:scale-110 bg-slate-900/95 border-3 border-amber-400 shadow-[0_0_35px_rgba(245,158,11,0.7)] z-30'
                        : isDepleted
                        ? 'scale-90 bg-slate-950/70 border border-slate-800 grayscale opacity-40 z-10'
                        : 'scale-95 bg-slate-950/80 border border-slate-700/60 opacity-80 hover:opacity-100 z-20'
                    }`}
                    style={{
                      height: '78%',
                      maxHeight: '264px',
                    }}
                  >
                    {/* BARIS 1: Thumbnail di paling atas dan besar dengan lebar 90% dari ukuran kartu */}
                    <div className="w-[88%] flex-1 min-h-0 rounded-2xl bg-slate-950/60 border border-white/10 flex items-center justify-center p-2 overflow-hidden shadow-inner relative my-0.5">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className={`max-w-full max-h-full w-auto h-auto object-contain transition-all duration-500 ${
                            isActive
                              ? 'drop-shadow-[0_8px_18px_rgba(245,158,11,0.5)] scale-100'
                              : isDepleted
                              ? 'grayscale contrast-50'
                              : 'brightness-0 invert-[0.25] opacity-60 drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]'
                          }`}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-amber-400">
                          <Gift className="w-7 h-7" />
                        </div>
                      )}

                      {isActive && (
                        <span className="absolute top-1.5 right-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full shadow-md animate-pulse">
                          Target Undian
                        </span>
                      )}

                      {isDepleted && (
                        <span className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-xs font-black uppercase tracking-widest text-rose-400">
                          Habis
                        </span>
                      )}
                    </div>

                    {/* BARIS 2: Nama hadiah di baris kedua */}
                    <h3
                      className={`w-full text-center font-black line-clamp-1 sm:line-clamp-2 px-1 mt-1 leading-snug tracking-tight ${
                        isActive
                          ? 'text-white text-xs sm:text-sm md:text-base drop-shadow'
                          : isDepleted
                          ? 'text-slate-500 text-[11px] sm:text-xs line-through'
                          : 'text-slate-300 text-[11px] sm:text-xs'
                      }`}
                      title={p.name}
                    >
                      {p.name}
                    </h3>

                    {/* BARIS 3: Sisa hadiah di baris paling bawah dan lebih kecil dari nama hadiah */}
                    <div className="mt-1 shrink-0">
                      {isDepleted ? (
                        <span className="text-[9px] sm:text-[10px] font-bold text-rose-400 bg-rose-950/60 px-2.5 py-0.5 rounded-full border border-rose-800/60">
                          Sisa Kuota: 0
                        </span>
                      ) : (
                        <span
                          className={`text-[9px] sm:text-[10px] font-black tracking-wide px-2.5 py-0.5 rounded-full border transition-all ${
                            isActive
                              ? 'text-slate-950 bg-amber-400 border-yellow-200 shadow-md shadow-amber-400/30'
                              : 'text-slate-400 bg-slate-900 border-slate-800'
                          }`}
                        >
                          Sisa: {p.remainingQty} Unit
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SPINNING JACKPOT REEL OVERLAY (Di dalam panggung saat tirai terbuka dan undian berputar) */}
          {(isSpinning || winnerCandidate) && !winnerModalOpen && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center z-30 p-3 sm:p-5 animate-in fade-in zoom-in-95 duration-500">
              <div className="w-full max-w-3xl h-[88%] max-h-[240px] flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 via-slate-950 to-black px-5 sm:px-8 py-4 rounded-3xl border-[3px] border-amber-400 shadow-[0_0_60px_rgba(245,158,11,0.6)] text-center overflow-hidden">
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400 bg-amber-400/20 px-3 py-1 rounded-full border border-amber-400/40 shrink-0">
                  {isSpinning ? 'Sedang Mengundi Pemenang...' : '★ KANDIDAT TERPILIH ★'}
                </span>

                <div className="w-full my-2 sm:my-3 flex flex-col items-center justify-center min-w-0">
                  <span className="text-xs sm:text-sm font-bold text-slate-400 block h-5 leading-5 shrink-0">
                    Nomor Undangan #{(winnerCandidate || spinningCandidate)?.no || '---'}
                  </span>

                  {/* Field nama konsisten 1 baris fix (ukuran box tidak membesar/mengecil) */}
                  <div className="w-full h-11 sm:h-14 md:h-16 flex items-center justify-center overflow-hidden px-2 my-0.5 shrink-0">
                    <h2 className="w-full text-xl sm:text-3xl md:text-4xl lg:text-[42px] font-black text-white tracking-tight leading-none whitespace-nowrap truncate text-center drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                      {formatCandidateName((winnerCandidate || spinningCandidate)?.name || 'Memutar Jackpot...', 34)}
                    </h2>
                  </div>

                  {/* Jabatan & Instansi tetap 1 baris fix */}
                  <div className="w-full h-5 sm:h-6 flex items-center justify-center overflow-hidden px-4 shrink-0">
                    {((winnerCandidate || spinningCandidate)?.position || (winnerCandidate || spinningCandidate)?.organization) ? (
                      <p className="w-full text-xs sm:text-sm md:text-base text-amber-200/90 font-semibold whitespace-nowrap truncate text-center">
                        {[(winnerCandidate || spinningCandidate)?.position, (winnerCandidate || spinningCandidate)?.organization].filter(Boolean).join(' • ')}
                      </p>
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-500 font-medium">Tamu Undangan Sah</p>
                    )}
                  </div>
                </div>

                {selectedPrize && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 shrink-0 max-w-full">
                    <Gift className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Target Hadiah: {selectedPrize.name}</span>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* WINNER PODIUM (Tayang megah di panggung terbuka saat pemenang disahkan) */}
          {winnerModalOpen && confirmedWinner && confirmedPrize && (
            <div className="absolute inset-0 z-[35] flex items-center justify-center p-2 sm:p-4 bg-gradient-to-b from-slate-950/70 via-slate-900/85 to-black/95 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-500">
              {/* Podium Spotlight Cones */}
              <div className="absolute top-0 left-1/4 -translate-x-1/2 w-48 h-full bg-gradient-to-b from-amber-400/25 via-amber-400/5 to-transparent blur-xl pointer-events-none" />
              <div className="absolute top-0 right-1/4 translate-x-1/2 w-48 h-full bg-gradient-to-b from-sky-400/25 via-sky-400/5 to-transparent blur-xl pointer-events-none" />

              {/* The Podium Stand */}
              <div className="relative w-full max-w-4xl h-[92%] rounded-2xl sm:rounded-3xl p-3 sm:p-5 border-2 sm:border-[3px] border-amber-400 shadow-[0_0_60px_rgba(245,158,11,0.5)] bg-gradient-to-b from-slate-900/95 via-slate-950/95 to-black flex items-center justify-between gap-4 sm:gap-8 overflow-hidden">
                {/* Top Badge: PODIUM PEMENANG */}
                <div className="absolute top-1.5 sm:top-2 left-1/2 -translate-x-1/2 px-4 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 border border-white text-slate-950 text-[9px] sm:text-[11px] font-black tracking-widest uppercase flex items-center gap-1.5 shadow-md shadow-amber-400/40 z-10">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>★ PODIUM PEMENANG DOORPRIZE ★</span>
                </div>

                {/* SISI KIRI: HADIAH JUARA DI ATAS PEDESTAL */}
                <div className="flex-1 flex flex-col items-center justify-center shrink-0 h-full max-w-[42%] pt-4 sm:pt-5">
                  <div className="relative flex items-center justify-center flex-1 min-h-0 w-full max-h-[160px] sm:max-h-[200px]">
                    {/* Glowing Pedestal Backdrop */}
                    <div className="absolute inset-0 bg-gradient-to-t from-amber-500/20 via-transparent to-transparent rounded-2xl border border-amber-400/30" />
                    {confirmedPrize.imageUrl ? (
                      <img
                        src={confirmedPrize.imageUrl}
                        alt={confirmedPrize.name}
                        className="max-h-full max-w-full object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)] p-2 relative z-10 animate-in zoom-in duration-500"
                      />
                    ) : (
                      <Gift className="w-16 h-16 text-amber-400 relative z-10" />
                    )}
                  </div>

                  {/* Keterangan Hadiah */}
                  <div className="text-center w-full mt-1 shrink-0">
                    <span className="text-[8px] sm:text-[10px] font-black uppercase text-amber-400 tracking-wider block">
                      HADIAH YANG DIRAIH
                    </span>
                    <h3 className="text-xs sm:text-sm md:text-base font-black text-white leading-tight truncate px-1" title={confirmedPrize.name}>
                      {confirmedPrize.name}
                    </h3>
                    {confirmedPrize.sponsor && (
                      <span className="text-[8px] sm:text-[10px] text-amber-200/80 truncate block">
                        Sponsor: {confirmedPrize.sponsor}
                      </span>
                    )}
                  </div>
                </div>

                {/* DIVIDER GOLDEN VERTICAL */}
                <div className="w-[1.5px] h-[75%] bg-gradient-to-b from-transparent via-amber-400/60 to-transparent shrink-0" />

                {/* SISI KANAN: IDENTITAS PEMENANG GAGAH & KONSISTEN */}
                <div className="flex-1 flex flex-col items-center justify-center text-center h-full max-w-[55%] pt-4 sm:pt-5 px-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-sky-200 text-[10px] sm:text-xs font-bold mb-1 shrink-0">
                    <span>No. Undangan #{confirmedWinner.no}</span>
                    {confirmedWinner.classification && (
                      <span className="text-amber-300 font-extrabold">• {confirmedWinner.classification}</span>
                    )}
                  </div>

                  {/* NAMA PEMENANG KONSISTEN DI 1 BARIS FIX */}
                  <div className="w-full h-9 sm:h-11 md:h-12 flex items-center justify-center overflow-hidden my-0.5 sm:my-1 px-2 shrink-0">
                    <h1 className="w-full text-base sm:text-xl md:text-2xl lg:text-[30px] font-black text-white tracking-tight leading-none whitespace-nowrap truncate text-center drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                      {formatCandidateName(confirmedWinner.name, 34)}
                    </h1>
                  </div>

                  {/* JABATAN & INSTANSI */}
                  <div className="shrink-0 w-full h-5 sm:h-6 flex items-center justify-center overflow-hidden px-2">
                    {(confirmedWinner.position || confirmedWinner.organization) ? (
                      <p className="w-full text-[10px] sm:text-xs md:text-sm text-amber-200/90 font-semibold whitespace-nowrap truncate text-center">
                        {[confirmedWinner.position, confirmedWinner.organization].filter(Boolean).join(' • ')}
                      </p>
                    ) : (
                      <p className="text-[10px] sm:text-xs text-slate-400 font-medium">
                        Tamu Undangan Sah
                      </p>
                    )}
                  </div>

                  {/* VERIFIED BADGE */}
                  <div className="mt-2 sm:mt-3 px-3 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[9px] sm:text-[10px] text-emerald-300 flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Pemenang Sah Terverifikasi</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
