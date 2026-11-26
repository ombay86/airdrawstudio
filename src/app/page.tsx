'use client';

import React, { useState, useEffect } from 'react';
import { Attendee, Prize, WinnerRecord, EventConfig, EventProject } from '@/lib/doorprize-types';
import { DEFAULT_ATTENDEES, DEFAULT_PRIZES, DEFAULT_EVENT_CONFIG } from '@/lib/doorprize-defaults';
import {
  getActiveProject,
  saveActiveProject,
  fetchProjectsFromCloud,
  syncProjectToCloud,
  INITIAL_DEFAULT_PROJECT,
} from '@/lib/doorprize-projects';
import { AdminSidebar } from '@/components/doorprize/AdminSidebar';
import { JackpotStage } from '@/components/doorprize/JackpotStage';
import { AttendanceManager } from '@/components/doorprize/AttendanceManager';
import { PrizeManager } from '@/components/doorprize/PrizeManager';
import { WinnersHistory } from '@/components/doorprize/WinnersHistory';
import { ReportManager } from '@/components/doorprize/ReportManager';
import { CustomizationManager } from '@/components/doorprize/CustomizationManager';
import { DisplayScreenManager } from '@/components/doorprize/DisplayScreenManager';
import { ProjectManagerModal } from '@/components/doorprize/ProjectManagerModal';
import { LoginPage } from '@/components/doorprize/LoginPage';
import { fetchServerSession, logoutUser, AuthSession } from '@/lib/doorprize-auth';
import { doorprizeSound } from '@/lib/doorprize-audio';
import { broadcastConfig, saveLatestSyncState } from '@/lib/doorprize-sync';
import { reportWinnerToApi, cancelWinnerOnApi, resetWinnersOnApi } from '@/lib/doorprize-api';
import { AlertCircle, RotateCcw, Sparkles } from 'lucide-react';

export default function DoorprizePage() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentProject, setCurrentProject] = useState<EventProject>(INITIAL_DEFAULT_PROJECT);
  const [attendees, setAttendees] = useState<Attendee[]>(DEFAULT_ATTENDEES);
  const [prizes, setPrizes] = useState<Prize[]>(DEFAULT_PRIZES);
  const [winners, setWinners] = useState<WinnerRecord[]>([]);
  const [eventConfig, setEventConfig] = useState<EventConfig>(DEFAULT_EVENT_CONFIG);

  const [activeTab, setActiveTab] = useState<'stage' | 'attendance' | 'prizes' | 'winners' | 'reports' | 'customization' | 'displays'>('stage');
  const [selectedPrizeId, setSelectedPrizeId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isProjectManagerOpen, setIsProjectManagerOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // 1. Initial Load from Server Auth Session & Cloud Database (with LocalStorage fallback)
  useEffect(() => {
    let cancelled = false;

    const applyProject = (active: EventProject) => {
      setCurrentProject(active);
      const initialAttendees =
        active.attendees && active.attendees.length > 0
          ? active.attendees
          : DEFAULT_ATTENDEES;
      setAttendees(initialAttendees);
      const mergedPrizes = (active.prizes || DEFAULT_PRIZES).map((p) => {
        const def = DEFAULT_PRIZES.find((dp) => dp.id === p.id || dp.name === p.name);
        if (def?.imageUrl && !p.imageUrl) {
          return { ...p, imageUrl: def.imageUrl };
        }
        return p;
      });
      setPrizes(mergedPrizes);
      setWinners(active.winners || []);
      setEventConfig(active.config || DEFAULT_EVENT_CONFIG);
    };

    const bootstrap = async () => {
      try {
        // 1a. Verify server-side HTTP-only session cookie
        const session = await fetchServerSession();
        if (cancelled) return;
        setAuthSession(session);
        setAuthChecked(true);

        // 1b. Load local cache immediately for instant UI
        const localActive = getActiveProject();
        applyProject(localActive);

        // 1c. Hydrate from Neon Cloud Database (lintas PC permanen!)
        const cloud = await fetchProjectsFromCloud();
        if (cancelled) return;
        if (cloud?.cloudEnabled) {
          if (cloud.projects.length > 0) {
            const cloudActive =
              cloud.projects.find((p) => p.id === cloud.activeProjectId) || cloud.projects[0];
            if (cloudActive) {
              applyProject(cloudActive);
            }
          } else if (session) {
            // Cloud DB masih kosong -> unggah proyek awal ke cloud
            syncProjectToCloud(localActive, true).catch(() => {});
          }
        }

        const savedSound = localStorage.getItem('doorprize_sound_v1');
        if (savedSound !== null) {
          const enabled = JSON.parse(savedSound);
          setSoundEnabled(enabled);
          doorprizeSound.enabled = enabled;
        }

        const savedTheme = localStorage.getItem('doorprize_theme_mode');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setThemeMode(savedTheme);
          if (savedTheme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        } else {
          document.documentElement.classList.add('dark');
        }
      } catch {
        if (!cancelled) {
          setAuthChecked(true);
          setCurrentProject(INITIAL_DEFAULT_PROJECT);
          setAttendees(DEFAULT_ATTENDEES);
          setPrizes(DEFAULT_PRIZES);
          setWinners([]);
          setEventConfig(DEFAULT_EVENT_CONFIG);
        }
      } finally {
        if (!cancelled) setIsInitialized(true);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Sync to Active Project in LocalStorage whenever state changes
  useEffect(() => {
    if (!isInitialized) return;

    const updated: EventProject = {
      ...currentProject,
      attendees,
      prizes,
      winners,
      config: eventConfig,
      updatedAt: new Date().toISOString(),
    };

    saveActiveProject(updated);
    setCurrentProject(updated);

    // Broadcast updated config to all active windows and OBS/vMix /on-air
    broadcastConfig(eventConfig);
  }, [attendees, prizes, winners, eventConfig, isInitialized]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Toggle Light / Dark Mode
  const toggleThemeMode = () => {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    try {
      localStorage.setItem('doorprize_theme_mode', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {}
  };

  // Switch Active Project
  const handleSwitchProject = (project: EventProject) => {
    setCurrentProject(project);
    setAttendees(project.attendees || []);
    setPrizes(project.prizes || []);
    setWinners(project.winners || []);
    const cfg = project.config || DEFAULT_EVENT_CONFIG;
    setEventConfig(cfg);
    setSelectedPrizeId(null);
    broadcastConfig(cfg);
  };

  // Handle Winner Confirmation
  const handleConfirmWinner = (winner: Attendee, prize: Prize) => {
    const timestampStr = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    // 1. Deduct prize quota
    setPrizes((prevPrizes) =>
      prevPrizes.map((p) =>
        p.id === prize.id ? { ...p, remainingQty: Math.max(0, p.remainingQty - 1) } : p
      )
    );

    // 2. Lock attendee as winner
    setAttendees((prevAttendees) =>
      prevAttendees.map((a) =>
        a.id === winner.id
          ? {
              ...a,
              isWinner: true,
              wonPrizeId: prize.id,
              wonPrizeName: prize.name,
              wonTimestamp: timestampStr,
            }
          : a
      )
    );

    // 3. Append to official winners log
    const newRecord: WinnerRecord = {
      id: `win-${Date.now()}`,
      attendeeId: winner.id,
      attendeeNo: winner.no,
      attendeeName: winner.name,
      attendeeOrg: winner.organization,
      attendeePosition: winner.position,
      prizeId: prize.id,
      prizeName: prize.name,
      prizeSponsor: prize.sponsor,
      timestamp: timestampStr,
      isApiSynced: false,
    };

    setWinners((prev) => [newRecord, ...prev]);

    // 4. Otomatis kirim / POST pemenang ke server API eksternal
    reportWinnerToApi(String(winner.no), prize.name).then((res) => {
      if (res.ok) {
        setWinners((prev) =>
          prev.map((w) =>
            w.id === newRecord.id ? { ...w, isApiSynced: true, apiSyncMessage: res.message } : w
          )
        );
      }
    });
  };

  // Handle Revert/Undo Winner
  const handleRevertWinner = (winnerRecordId: string) => {
    const record = winners.find((w) => w.id === winnerRecordId);
    if (!record) return;

    // Batalkan juga status pemenang di server API eksternal
    cancelWinnerOnApi(String(record.attendeeNo));

    // Restore prize quota
    setPrizes((prev) =>
      prev.map((p) =>
        p.id === record.prizeId ? { ...p, remainingQty: Math.min(p.totalQty, p.remainingQty + 1) } : p
      )
    );

    // Unlock attendee
    setAttendees((prev) =>
      prev.map((a) =>
        a.id === record.attendeeId
          ? { ...a, isWinner: false, wonPrizeId: undefined, wonPrizeName: undefined, wonTimestamp: undefined }
          : a
      )
    );

    // Remove from winners log
    setWinners((prev) => prev.filter((w) => w.id !== winnerRecordId));
  };

  // Reset Actions
  const handleResetDrawingsOnly = () => {
    if (confirm('Reset semua riwayat undian dan kembalikan kuota hadiah untuk event ini? (Daftar tamu, kehadiran, dan kustomisasi tetap aman)')) {
      // Reset juga pemenang di server API
      resetWinnersOnApi();
      setWinners([]);
      setPrizes((prev) => prev.map((p) => ({ ...p, remainingQty: p.totalQty })));
      setAttendees((prev) =>
        prev.map((a) => ({
          ...a,
          isWinner: false,
          wonPrizeId: undefined,
          wonPrizeName: undefined,
          wonTimestamp: undefined,
        }))
      );
      setIsResetModalOpen(false);
    }
  };

  const handleResetEverythingToDefault = () => {
    if (confirm('Pulihkan data event ini ke sampel data awal (151 Tamu & 44 Hadiah)?')) {
      setAttendees(DEFAULT_ATTENDEES);
      setPrizes(DEFAULT_PRIZES);
      setWinners([]);
      setEventConfig(DEFAULT_EVENT_CONFIG);
      setIsResetModalOpen(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    if (confirm('Yakin ingin keluar / logout dari sistem AirDraw Studio?')) {
      logoutUser();
      setAuthSession(null);
      doorprizeSound.playDing();
    }
  };

  // Stats
  const totalEligible = attendees.filter((a) => a.isPresent && !a.isWinner).length;
  const totalPresent = attendees.filter((a) => a.isPresent).length;
  const totalPrizesRemaining = prizes.reduce((sum, p) => sum + p.remainingQty, 0);

  if (!authChecked || !isInitialized) {
    return (
      <div className="w-screen h-screen bg-[#090d16] flex items-center justify-center text-sky-400 font-bold text-sm">
        Memuat AirDraw Studio...
      </div>
    );
  }

  // Auth Guard: Show Login Page if not authenticated
  if (!authSession) {
    return (
      <LoginPage
        onLoginSuccess={(session) => {
          setAuthSession(session);
        }}
      />
    );
  }

  const isStageMode = activeTab === 'stage';

  return (
    <div className={`flex h-screen w-screen overflow-hidden font-sans select-none transition-colors duration-200 print:block print:h-auto print:w-auto print:overflow-visible print:bg-white print:text-black ${
      themeMode === 'dark' ? 'dark bg-[#090d16] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'
    }`}>
      {/* 1. Admin Sidebar (Left Navigation) - ALWAYS VISIBLE for complete operator control */}
      <AdminSidebar
        config={eventConfig}
        activeProjectName={currentProject.name}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        soundEnabled={soundEnabled}
        setSoundEnabled={(val) => {
          setSoundEnabled(val);
          doorprizeSound.enabled = val;
        }}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
        themeMode={themeMode}
        toggleThemeMode={toggleThemeMode}
        currentUser={authSession.username}
        onLogout={handleLogout}
        totalPresent={totalPresent}
        totalEligible={totalEligible}
        totalPrizesRemaining={totalPrizesRemaining}
        totalWinnersCount={winners.length}
        onResetAllData={() => setIsResetModalOpen(true)}
        onOpenProjectManager={() => setIsProjectManagerOpen(true)}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      {/* 2. Main Content Area */}
      <div className={`flex-1 flex flex-col h-screen overflow-hidden min-w-0 transition-colors duration-200 print:h-auto print:overflow-visible print:block print:bg-white print:text-black ${
        isStageMode
          ? 'bg-slate-950'
          : themeMode === 'dark'
          ? 'bg-[#090d16] text-slate-100'
          : 'bg-[#f1f5f9] text-slate-900'
      }`}>
        <main
          className={`flex-1 w-full min-h-0 print:h-auto print:overflow-visible print:p-0 print:max-w-none ${
            isStageMode
              ? 'h-full overflow-hidden flex flex-col p-0'
              : 'overflow-y-auto p-4 sm:p-6 max-w-7xl mx-auto'
          }`}
        >
          {isStageMode && (
            <JackpotStage
              config={eventConfig}
              attendees={attendees}
              prizes={prizes}
              selectedPrizeId={selectedPrizeId}
              onSelectPrize={setSelectedPrizeId}
              onConfirmWinner={handleConfirmWinner}
              recentWinners={winners}
              soundEnabled={soundEnabled}
              onToggleSound={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                doorprizeSound.enabled = next;
                localStorage.setItem('doorprize_sound_v1', JSON.stringify(next));
              }}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onNavigateToDisplays={() => setActiveTab('displays')}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceManager
              attendees={attendees}
              setAttendees={setAttendees}
            />
          )}

          {activeTab === 'prizes' && (
            <PrizeManager
              prizes={prizes}
              setPrizes={setPrizes}
            />
          )}

          {activeTab === 'winners' && (
            <WinnersHistory
              winners={winners}
              setWinners={setWinners}
              onRevertWinner={handleRevertWinner}
              project={currentProject}
            />
          )}

          {activeTab === 'reports' && (
            <ReportManager
              project={currentProject}
            />
          )}

          {activeTab === 'customization' && (
            <CustomizationManager
              config={eventConfig}
              onChangeConfig={setEventConfig}
            />
          )}

          {activeTab === 'displays' && (
            <DisplayScreenManager />
          )}
        </main>
      </div>

      {/* 3. Multi-Project / Event Manager Modal */}
      <ProjectManagerModal
        isOpen={isProjectManagerOpen}
        onClose={() => setIsProjectManagerOpen(false)}
        activeProject={currentProject}
        onSwitchProject={handleSwitchProject}
      />

      {/* 4. Reset & Restore Data Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 w-full max-w-md border border-blue-100 dark:border-slate-800 shadow-2xl transition-colors">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 mb-2">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">Pengaturan & Reset Data</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              Kelola status data undian doorprize untuk event <b>{currentProject.name}</b>:
            </p>

            <div className="space-y-3">
              <button
                onClick={handleResetDrawingsOnly}
                className="w-full text-left p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-200 transition-all flex flex-col"
              >
                <span className="text-xs font-black">1. Reset Riwayat Undian Saja</span>
                <span className="text-[11px] text-amber-800/80 dark:text-amber-300/70 mt-0.5">
                  Kosongkan pemenang dan pulihkan seluruh kuota hadiah. Tamu, kehadiran, dan kustomisasi tetap aman.
                </span>
              </button>

              <button
                onClick={handleResetEverythingToDefault}
                className="w-full text-left p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-900/50 text-blue-900 dark:text-blue-200 transition-all flex flex-col"
              >
                <span className="text-xs font-black">2. Pulihkan Data & Desain Asli (Default)</span>
                <span className="text-[11px] text-blue-800/80 dark:text-blue-300/70 mt-0.5">
                  Muat ulang 151 tamu asli, 44 hadiah, dan logo/tema default KKB x BIF 2026.
                </span>
              </button>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setIsResetModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
