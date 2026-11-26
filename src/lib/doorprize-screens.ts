import { DisplayScreen, ScreenRatio } from './doorprize-types';

const STORAGE_KEY = 'doorprize_custom_screens_v2';

export const DEFAULT_SCREENS: DisplayScreen[] = [
  {
    id: 'screen-10-3-5-stage',
    name: 'LED Panggung (10 x 3.5 m)',
    ratio: '10:3.5',
    width: 2836,
    height: 993,
    showCurtain: true,
    bgMode: 'default',
    backdropUrl: '/backdrops/PTBI_Background.png',
    description: 'Format Layar Panggung LED Ultrawide (Rasio 10:3.5 / 2836x993 px)',
    isDefault: true,
  },
  {
    id: 'screen-16-9-default',
    name: 'LED Panggung Utama (16:9)',
    ratio: '16:9',
    width: 1920,
    height: 1080,
    showCurtain: true,
    bgMode: 'default',
    backdropUrl: '/backdrops/PTBI_Background.png',
    description: 'Standar vMix, OBS Studio, LED Screen Panggung, TV 4K/Full HD & Projector',
    isDefault: true,
  },
  {
    id: 'screen-9-16-vertical',
    name: 'Standing Totem Vertikal (9:16)',
    ratio: '9:16',
    width: 1080,
    height: 1920,
    showCurtain: true,
    bgMode: 'default',
    backdropUrl: '/backdrops/KV-PTBI-2026-FINAL.jpg',
    description: 'Layar Vertikal, Standing Totem Foyer, Digital Signage & Live Streaming Mobile',
    isDefault: true,
  },
  {
    id: 'screen-4-3-standard',
    name: 'Projector Standar (4:3)',
    ratio: '4:3',
    width: 1440,
    height: 1080,
    showCurtain: true,
    bgMode: 'default',
    backdropUrl: '/backdrops/KV-PTBI-2026-FINAL.jpg',
    description: 'Layar Kotak Tradisional / Projector Meeting Room',
    isDefault: true,
  },
  {
    id: 'screen-21-9-ultrawide',
    name: 'Videotron Panorama (21:9)',
    ratio: '21:9',
    width: 2560,
    height: 1080,
    showCurtain: true,
    bgMode: 'default',
    backdropUrl: '/backdrops/KV-PTBI-2026-FINAL.jpg',
    description: 'Backdrop Panggung Lebar & Layar Panoramic Ultrawide',
    isDefault: true,
  },
  {
    id: 'screen-overlay-transparent',
    name: 'Broadcast Overlay (Transparan 16:9)',
    ratio: '16:9',
    width: 1920,
    height: 1080,
    showCurtain: false,
    bgMode: 'transparent',
    description: 'Layar transparan tanpa background untuk Lower Third / Overlay Kamera Broadcast',
    isDefault: true,
  },
];

export function loadAllScreens(): DisplayScreen[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Default kosong, user memulai dengan membuat tampilan baru atau memulihkan preset
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed;
  } catch {
    return [];
  }
}

export function saveScreens(screens: DisplayScreen[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(screens));
  } catch {}
}

export function clearAllScreens(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  } catch {}
}

export function addPresetScreen(ratio: ScreenRatio = '10:3.5'): DisplayScreen[] {
  const preset = DEFAULT_SCREENS.find((s) => s.ratio === ratio) || DEFAULT_SCREENS[0];
  const list = loadAllScreens();
  if (list.some((s) => s.id === preset.id)) return list;
  const updated = [preset, ...list];
  saveScreens(updated);
  return updated;
}

export function createScreen(
  name: string,
  ratio: ScreenRatio,
  width: number,
  height: number,
  showCurtain: boolean = true,
  bgMode: 'default' | 'black' | 'transparent' = 'default',
  description: string = '',
  backdropUrl?: string
): DisplayScreen {
  const newScreen: DisplayScreen = {
    id: `screen-${Date.now()}`,
    name,
    ratio,
    width,
    height,
    showCurtain,
    bgMode,
    backdropUrl,
    description,
    isDefault: false,
  };
  const list = loadAllScreens();
  const updated = [...list, newScreen];
  saveScreens(updated);
  return newScreen;
}

export function updateScreen(screen: DisplayScreen): void {
  const list = loadAllScreens();
  const updated = list.map((s) => (s.id === screen.id ? screen : s));
  saveScreens(updated);
}

export function deleteScreen(id: string): boolean {
  const list = loadAllScreens();
  const updated = list.filter((s) => s.id !== id);
  saveScreens(updated);
  return true;
}

export function restoreDefaultScreens(): DisplayScreen[] {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SCREENS));
  }
  return DEFAULT_SCREENS;
}

export function getScreenUrl(screen: DisplayScreen, origin?: string): string {
  const base = origin || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002');
  const params = new URLSearchParams({
    ratio: screen.ratio,
    w: screen.width.toString(),
    h: screen.height.toString(),
    curtain: screen.showCurtain ? '1' : '0',
    bg: screen.bgMode,
    screenId: screen.id,
  });
  if (screen.backdropUrl) {
    params.set('bgUrl', screen.backdropUrl);
  }
  return `${base}/on-air?${params.toString()}`;
}
