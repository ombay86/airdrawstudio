export interface Attendee {
  id: string;
  no: number | string;
  name: string;
  personName?: string;
  position?: string;
  organization?: string;
  sector?: string;
  classification?: string; // VVIP, VIP, Reguler
  city?: string;
  isPresent: boolean; // checklist kehadiran
  isWinner: boolean; // jika sudah memenangkan hadiah
  wonPrizeId?: string;
  wonPrizeName?: string;
  wonTimestamp?: string;
}

export interface Prize {
  id: string;
  name: string;
  sponsor: string;
  totalQty: number;
  remainingQty: number;
  category: string;
  icon?: string;
  imageUrl?: string;
}

export interface WinnerRecord {
  id: string;
  attendeeId: string;
  attendeeNo: number | string;
  attendeeName: string;
  attendeeOrg?: string;
  attendeePosition?: string;
  prizeId: string;
  prizeName: string;
  prizeSponsor: string;
  timestamp: string;
  isApiSynced?: boolean;
  apiSyncMessage?: string;
}

export type JackpotDuration = 'fast' | 'normal' | 'dramatic';

export type ThemeColor = 'blue' | 'emerald' | 'amber' | 'crimson' | 'purple' | 'slate';
export type CurtainColor = 'red' | 'navy' | 'gold' | 'black' | 'emerald';

export interface EventConfig {
  eventName: string;
  eventBadge: string;
  eventSubtitle: string;
  logoUrl: string;
  themeColor: ThemeColor;
  curtainColor: CurtainColor;
}

export interface EventProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  config: EventConfig;
  attendees: Attendee[];
  prizes: Prize[];
  winners: WinnerRecord[];
}

export interface OnAirSyncState {
  eventId: string;
  config: EventConfig;
  selectedPrize: Prize | null;
  allPrizes?: Prize[];
  isCurtainClosed: boolean;
  isSpinning: boolean;
  spinningCandidate: Attendee | null;
  winnerCandidate: Attendee | null;
  spinDuration: JackpotDuration;
  soundEnabled: boolean;
  winnerModalOpen: boolean;
  confirmedWinner: Attendee | null;
  confirmedPrize: Prize | null;
  recentWinners: WinnerRecord[];
  timestamp: number;
}

export type SyncMessageType =
  | 'SYNC_FULL_STATE'
  | 'SYNC_CONFIG'
  | 'SYNC_SCREENS'
  | 'CMD_SPIN_START'
  | 'CMD_SPIN_TICK'
  | 'CMD_SPIN_FINISH'
  | 'CMD_CONFIRM_WINNER'
  | 'CMD_CURTAIN_TOGGLE'
  | 'CMD_CLOSE_MODAL'
  | 'CMD_SELECT_PRIZE';

export interface SyncMessage {
  type: SyncMessageType;
  payload: any;
  timestamp: number;
}

export type ScreenRatio = '16:9' | '9:16' | '4:3' | '21:9' | '10:3.5' | 'custom';

export interface DisplayScreen {
  id: string;
  name: string;
  ratio: ScreenRatio;
  width: number;
  height: number;
  showCurtain: boolean;
  bgMode: 'default' | 'black' | 'transparent';
  backdropUrl?: string;
  description?: string;
  isDefault?: boolean;
}

/**
 * Format candidate/winner name to stay strictly within 2 lines
 * and never expand or shift the layout up/down.
 */
export function formatCandidateName(name: string | undefined | null, maxChars: number = 42): string {
  if (!name) return '';
  const trimmed = name.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return trimmed.slice(0, maxChars - 1).trim() + '…';
}
