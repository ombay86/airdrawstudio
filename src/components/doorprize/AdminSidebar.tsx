'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Users,
  Gift,
  Trophy,
  FileSpreadsheet,
  Palette,
  Tv,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  Sun,
  Moon,
  LogOut,
  User,
} from 'lucide-react';
import { EventConfig } from '@/lib/doorprize-types';
import { doorprizeSound } from '@/lib/doorprize-audio';

interface AdminSidebarProps {
  config: EventConfig;
  activeProjectName: string;
  activeTab: 'stage' | 'attendance' | 'prizes' | 'winners' | 'reports' | 'customization' | 'displays';
  setActiveTab: (tab: 'stage' | 'attendance' | 'prizes' | 'winners' | 'reports' | 'customization' | 'displays') => void;
  soundEnabled: boolean;
  setSoundEnabled: (val: boolean) => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  themeMode?: 'dark' | 'light';
  toggleThemeMode?: () => void;
  currentUser?: string;
  onLogout?: () => void;
  totalPresent: number;
  totalEligible: number;
  totalPrizesRemaining: number;
  totalWinnersCount: number;
  onResetAllData: () => void;
  onOpenProjectManager: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  config,
  activeProjectName,
  activeTab,
  setActiveTab,
  soundEnabled,
  setSoundEnabled,
  isFullscreen,
  toggleFullscreen,
  themeMode = 'dark',
  toggleThemeMode,
  currentUser,
  onLogout,
  totalPresent,
  totalEligible,
  totalPrizesRemaining,
  totalWinnersCount,
  onResetAllData,
  onOpenProjectManager,
  isCollapsed,
  setIsCollapsed,
}) => {
  const navItems = [
    {
      id: 'stage',
      label: 'Panggung Undian',
      icon: <Sparkles className="w-4 h-4 shrink-0" />,
      badge: null,
    },
    {
      id: 'attendance',
      label: 'Data Kehadiran',
      icon: <Users className="w-4 h-4 shrink-0" />,
      badge: totalEligible,
    },
    {
      id: 'prizes',
      label: 'Daftar Hadiah',
      icon: <Gift className="w-4 h-4 shrink-0" />,
      badge: totalPrizesRemaining,
    },
    {
      id: 'winners',
      label: 'Pemenang Sah',
      icon: <Trophy className="w-4 h-4 shrink-0" />,
      badge: totalWinnersCount,
    },
    {
      id: 'reports',
      label: 'Pusat Laporan',
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
      badge: null,
    },
    {
      id: 'customization',
      label: 'Kustomisasi Studio',
      icon: <Palette className="w-4 h-4 shrink-0" />,
      badge: null,
    },
    {
      id: 'displays',
      label: 'Kelola Layar (On-Air)',
      icon: <Tv className="w-4 h-4 shrink-0" />,
      badge: null,
    },
  ];

  return (
    <aside
      className={`h-screen bg-slate-950 text-slate-200 border-r border-slate-800 flex flex-col justify-between transition-all duration-300 shrink-0 z-30 select-none print:hidden ${
        isCollapsed ? 'w-16' : 'w-64 sm:w-72'
      }`}
    >
      {/* 1. Header: Brand, Logo & Event Selector */}
      <div className="p-3 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center justify-between gap-2">
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 shadow-sm shrink-0">
                <Sparkles className="w-4 h-4 text-slate-300" />
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-black text-white tracking-tight leading-none">
                    AirDraw <span className="text-slate-400 font-extrabold text-xs">STUDIO</span>
                  </h1>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 block mt-0.5 tracking-wide">
                  Live Stage & Doorprize
                </span>
              </div>
            </div>
          )}

          {/* Collapse/Expand Toggle Button */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? 'Perlebar Sidebar' : 'Ciutkan Sidebar'}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-all mx-auto"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Project Selector Switcher Button */}
        {!isCollapsed && (
          <button
            onClick={onOpenProjectManager}
            title="Kelola atau pilih event/project lain"
            className="w-full mt-2.5 flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 text-left transition-all group"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <FolderKanban className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-slate-200 transition-colors" />
              <div className="overflow-hidden">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-bold">
                  Event Aktif:
                </span>
                <span className="text-xs font-bold text-white truncate block">
                  {activeProjectName}
                </span>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 shrink-0" />
          </button>
        )}
      </div>

      {/* 2. Navigation Menu Links */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {!isCollapsed && (
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-3 py-1.5 block">
            MENU NAVIGASI
          </span>
        )}

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              } ${isCollapsed ? 'justify-center' : ''}`}
            >
              <div className={`flex items-center gap-3 overflow-hidden ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {item.icon}
                {!isCollapsed && <span className={`truncate ${isActive ? 'text-white' : 'text-slate-300'}`}>{item.label}</span>}
              </div>

              {!isCollapsed && item.badge !== null && (
                <span
                  className={`text-[10px] font-mono font-extrabold px-2 py-0.2 rounded-full border ${
                    isActive
                      ? 'bg-white/20 text-white border-white/30'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* 3. Bottom Utility & Reset Control Panel */}
      <div className="p-2.5 border-t border-slate-800/80 bg-slate-950/90 shrink-0 space-y-2">
        {/* Utility Controls Bar */}
        <div className={`flex items-center gap-1 ${isCollapsed ? 'flex-col' : 'justify-between'}`}>
          {/* Audio toggle */}
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              doorprizeSound.enabled = next;
              if (next) doorprizeSound.playDing();
            }}
            title={soundEnabled ? 'Matikan Suara FX' : 'Nyalakan Suara FX'}
            className={`p-2 rounded-lg border transition-all ${
              soundEnabled
                ? 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                : 'bg-slate-900 text-slate-500 border-slate-800 hover:bg-slate-800'
            } ${!isCollapsed ? 'flex-1 flex items-center justify-center gap-1 text-[11px] font-bold' : ''}`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {!isCollapsed && <span>{soundEnabled ? 'FX On' : 'FX Mute'}</span>}
          </button>

          {/* Theme Light / Dark Mode Toggle */}
          {toggleThemeMode && (
            <button
              onClick={toggleThemeMode}
              title={themeMode === 'dark' ? 'Beralih ke Mode Terang (Light Mode)' : 'Beralih ke Mode Gelap (Dark Mode)'}
              className={`p-2 rounded-lg border transition-all bg-slate-900 text-slate-400 hover:text-white border-slate-800 hover:bg-slate-800 ${
                !isCollapsed ? 'flex items-center justify-center gap-1 text-[11px] font-bold px-2.5' : ''
              }`}
            >
              {themeMode === 'dark' ? <Sun className="w-3.5 h-3.5 text-slate-400" /> : <Moon className="w-3.5 h-3.5 text-slate-400" />}
              {!isCollapsed && <span>{themeMode === 'dark' ? 'Light' : 'Dark'}</span>}
            </button>
          )}

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh'}
            className={`p-2 rounded-lg bg-slate-900 text-slate-400 hover:text-white border border-slate-800 hover:bg-slate-800 transition-all ${
              !isCollapsed ? 'flex items-center justify-center' : ''
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Reset / Settings trigger */}
          <button
            onClick={onResetAllData}
            title="Pengaturan & Reset Data"
            className={`p-2 rounded-lg bg-slate-900 text-slate-400 hover:text-white border border-slate-800 hover:bg-slate-800 transition-all ${
              !isCollapsed ? 'flex items-center justify-center' : ''
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* User Session Bar & Logout Button */}
        {onLogout && (
          <div className="pt-2 border-t border-slate-800/80">
            {!isCollapsed ? (
              <div className="flex items-center justify-between p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                <div className="flex items-center gap-2 overflow-hidden pl-1">
                  <div className="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 flex items-center justify-center font-black text-[11px] shrink-0 uppercase">
                    {(currentUser || 'G').charAt(0)}
                  </div>
                  <div className="overflow-hidden">
                    <span className="font-bold text-slate-200 block truncate text-[11px] leading-tight">
                      {currentUser || 'gmsco'}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-medium leading-none mt-0.5">
                      ● Aktif
                    </span>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  title="Keluar / Logout"
                  className="px-2 py-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all flex items-center gap-1 text-[11px] font-bold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onLogout}
                title={`Keluar / Logout (${currentUser || 'gmsco'})`}
                className="w-full p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800 transition-all flex items-center justify-center"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
