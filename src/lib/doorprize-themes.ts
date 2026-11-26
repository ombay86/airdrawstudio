import { ThemeColor, CurtainColor } from './doorprize-types';

export interface ThemeStyle {
  id: ThemeColor;
  name: string;
  previewBg: string;
  stageBg: string;
  stageBorder: string;
  stageHeader: string;
  accentBadge: string;
  pageBg: string;
  glow1: string;
  glow2: string;
  buttonGradient: string;
}

export const THEME_PALETTES: Record<ThemeColor, ThemeStyle> = {
  blue: {
    id: 'blue',
    name: 'Ocean Sapphire (Default)',
    previewBg: 'bg-gradient-to-r from-blue-600 to-indigo-800',
    stageBg: 'bg-gradient-to-b from-blue-700 via-sky-800 to-indigo-900',
    stageBorder: 'border-blue-400/80',
    stageHeader: 'border-blue-400/30 text-sky-200',
    accentBadge: 'bg-blue-100 text-blue-700 border-blue-200',
    pageBg: 'bg-gradient-to-br from-slate-50 via-blue-50/70 to-sky-100/60',
    glow1: 'bg-sky-400/20',
    glow2: 'bg-blue-500/20',
    buttonGradient: 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:via-amber-400 hover:to-yellow-400 text-slate-950 border-yellow-200 shadow-amber-500/40',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Prestige',
    previewBg: 'bg-gradient-to-r from-emerald-600 to-teal-900',
    stageBg: 'bg-gradient-to-b from-emerald-800 via-teal-900 to-slate-950',
    stageBorder: 'border-emerald-400/80',
    stageHeader: 'border-emerald-400/30 text-emerald-200',
    accentBadge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    pageBg: 'bg-gradient-to-br from-slate-50 via-emerald-50/70 to-teal-100/60',
    glow1: 'bg-emerald-400/20',
    glow2: 'bg-teal-500/20',
    buttonGradient: 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 border-emerald-200 shadow-emerald-500/40',
  },
  amber: {
    id: 'amber',
    name: 'Royal Gold & Luxury',
    previewBg: 'bg-gradient-to-r from-amber-600 to-yellow-700',
    stageBg: 'bg-gradient-to-b from-amber-800 via-yellow-950 to-stone-950',
    stageBorder: 'border-amber-400/80',
    stageHeader: 'border-amber-400/30 text-amber-200',
    accentBadge: 'bg-amber-100 text-amber-800 border-amber-200',
    pageBg: 'bg-gradient-to-br from-slate-50 via-amber-50/70 to-yellow-100/60',
    glow1: 'bg-yellow-400/20',
    glow2: 'bg-amber-500/20',
    buttonGradient: 'bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 hover:from-yellow-200 hover:to-amber-300 text-slate-950 border-yellow-200 shadow-amber-500/50',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Velvet',
    previewBg: 'bg-gradient-to-r from-rose-700 to-red-950',
    stageBg: 'bg-gradient-to-b from-rose-800 via-red-950 to-slate-950',
    stageBorder: 'border-rose-400/80',
    stageHeader: 'border-rose-400/30 text-rose-200',
    accentBadge: 'bg-rose-100 text-rose-800 border-rose-200',
    pageBg: 'bg-gradient-to-br from-slate-50 via-rose-50/70 to-red-100/60',
    glow1: 'bg-rose-400/20',
    glow2: 'bg-red-500/20',
    buttonGradient: 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:via-amber-400 text-slate-950 border-yellow-200 shadow-amber-500/40',
  },
  purple: {
    id: 'purple',
    name: 'Cyber Violet',
    previewBg: 'bg-gradient-to-r from-purple-700 to-indigo-950',
    stageBg: 'bg-gradient-to-b from-purple-800 via-indigo-950 to-slate-950',
    stageBorder: 'border-purple-400/80',
    stageHeader: 'border-purple-400/30 text-purple-200',
    accentBadge: 'bg-purple-100 text-purple-800 border-purple-200',
    pageBg: 'bg-gradient-to-br from-slate-50 via-purple-50/70 to-indigo-100/60',
    glow1: 'bg-purple-400/20',
    glow2: 'bg-fuchsia-500/20',
    buttonGradient: 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 text-slate-950 border-yellow-200 shadow-amber-500/40',
  },
  slate: {
    id: 'slate',
    name: 'Midnight Onyx & Cyan',
    previewBg: 'bg-gradient-to-r from-slate-800 to-black',
    stageBg: 'bg-gradient-to-b from-slate-800 via-zinc-900 to-black',
    stageBorder: 'border-cyan-400/80',
    stageHeader: 'border-cyan-400/30 text-cyan-200',
    accentBadge: 'bg-slate-200 text-slate-800 border-slate-300',
    pageBg: 'bg-gradient-to-br from-slate-100 via-slate-200/70 to-zinc-200/60',
    glow1: 'bg-cyan-400/20',
    glow2: 'bg-blue-500/20',
    buttonGradient: 'bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 hover:from-cyan-300 text-slate-950 border-cyan-200 shadow-cyan-500/40',
  },
};

export interface CurtainStyle {
  id: CurtainColor;
  name: string;
  previewBg: string;
  leftGrad: string;
  rightGrad: string;
  pelmetBg: string;
  pelmetBorder: string;
  trimBg: string;
}

export const CURTAIN_PALETTES: Record<CurtainColor, CurtainStyle> = {
  red: {
    id: 'red',
    name: 'Merah Teater Klasik',
    previewBg: 'bg-red-700',
    leftGrad: 'repeating-linear-gradient(90deg, #45050b 0px, #7f1d1d 16px, #b91c1c 32px, #dc2626 48px, #991b1b 64px, #45050b 80px)',
    rightGrad: 'repeating-linear-gradient(90deg, #45050b 0px, #991b1b 16px, #dc2626 32px, #b91c1c 48px, #7f1d1d 64px, #45050b 80px)',
    pelmetBg: 'bg-gradient-to-r from-red-950 via-red-800 to-red-950',
    pelmetBorder: 'border-amber-400',
    trimBg: 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600',
  },
  navy: {
    id: 'navy',
    name: 'Biru Royal Elegan',
    previewBg: 'bg-blue-800',
    leftGrad: 'repeating-linear-gradient(90deg, #03112c 0px, #0f2756 16px, #1d4ed8 32px, #2563eb 48px, #1e40af 64px, #03112c 80px)',
    rightGrad: 'repeating-linear-gradient(90deg, #03112c 0px, #1e40af 16px, #2563eb 32px, #1d4ed8 48px, #0f2756 64px, #03112c 80px)',
    pelmetBg: 'bg-gradient-to-r from-blue-950 via-blue-900 to-blue-950',
    pelmetBorder: 'border-sky-300',
    trimBg: 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500',
  },
  gold: {
    id: 'gold',
    name: 'Emas Imperial Mewah',
    previewBg: 'bg-amber-600',
    leftGrad: 'repeating-linear-gradient(90deg, #3b2503 0px, #78350f 16px, #d97706 32px, #f59e0b 48px, #b45309 64px, #3b2503 80px)',
    rightGrad: 'repeating-linear-gradient(90deg, #3b2503 0px, #b45309 16px, #f59e0b 32px, #d97706 48px, #78350f 64px, #3b2503 80px)',
    pelmetBg: 'bg-gradient-to-r from-amber-950 via-amber-800 to-amber-950',
    pelmetBorder: 'border-yellow-300',
    trimBg: 'bg-gradient-to-r from-yellow-400 via-white to-yellow-500',
  },
  black: {
    id: 'black',
    name: 'Hitam Onyx Eksklusif',
    previewBg: 'bg-zinc-900',
    leftGrad: 'repeating-linear-gradient(90deg, #000000 0px, #18181b 16px, #27272a 32px, #3f3f46 48px, #18181b 64px, #000000 80px)',
    rightGrad: 'repeating-linear-gradient(90deg, #000000 0px, #18181b 16px, #3f3f46 32px, #27272a 48px, #18181b 64px, #000000 80px)',
    pelmetBg: 'bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950',
    pelmetBorder: 'border-amber-400',
    trimBg: 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500',
  },
  emerald: {
    id: 'emerald',
    name: 'Hijau Zamrud Megah',
    previewBg: 'bg-emerald-800',
    leftGrad: 'repeating-linear-gradient(90deg, #022c22 0px, #064e3b 16px, #047857 32px, #059669 48px, #065f46 64px, #022c22 80px)',
    rightGrad: 'repeating-linear-gradient(90deg, #022c22 0px, #065f46 16px, #059669 32px, #047857 48px, #064e3b 64px, #022c22 80px)',
    pelmetBg: 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950',
    pelmetBorder: 'border-amber-400',
    trimBg: 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500',
  },
};
