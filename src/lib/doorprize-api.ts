import { Attendee, WinnerRecord } from './doorprize-types';

export interface ApiSyncConfig {
  endpoint: string;
  apiKey: string;
  filter: 'all' | 'checked_in';
  excludeWinners: boolean;
  markAllAsPresent: boolean;
  importMode: 'replace' | 'merge';
  autoSyncWinners: boolean;
}

export const PROJECT_PTBI_DEFAULTS = {
  endpoint: '',
  apiKey: '',
};

export const DEFAULT_API_CONFIG: ApiSyncConfig = {
  endpoint: '',
  apiKey: '',
  filter: 'checked_in',
  excludeWinners: true,
  markAllAsPresent: true,
  importMode: 'replace',
  autoSyncWinners: true,
};

const STORAGE_KEY = 'doorprize_api_sync_config_v1';

export function getStoredApiConfig(): ApiSyncConfig {
  if (typeof window === 'undefined') return DEFAULT_API_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_API_CONFIG;
    return { ...DEFAULT_API_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export function saveApiConfig(config: ApiSyncConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save API config:', err);
  }
}

export interface ApiAttendeeItem {
  id: number | string;
  ticket_code: string;
  fullname: string;
  email?: string;
  whatsapp?: string;
  jabatan?: string;
  instansi?: string;
  satker?: string;
  is_vip?: boolean;
  attendance_mode?: string;
  payment_status?: string;
  checked_in?: boolean;
  checked_in_at?: string | null;
  souvenir_taken?: boolean;
  is_winner?: boolean;
  prize_name?: string | null;
  won_at?: string | null;
  registered_at?: string;
  photo?: string | null;
  custom_fields?: Record<string, any>;
}

export interface ApiResponseMeta {
  event_title?: string;
  filter?: string;
  exclude_winners?: boolean;
  total?: number;
  total_registered?: number;
  total_checked_in?: number;
  total_winners?: number;
  generated_at?: string;
}

export interface ApiResponseData {
  success: boolean;
  meta: ApiResponseMeta;
  data: ApiAttendeeItem[];
  error?: string;
  message?: string;
}

/**
 * Helper to get clean base URL for spinwheel API
 * e.g. https://ptbi2026.zlinks.id/api/spinwheel/attendees -> https://ptbi2026.zlinks.id/api/spinwheel
 */
function getApiBaseUrl(endpoint: string): string {
  const clean = endpoint.trim().replace(/\/+$/, '');
  return clean.replace(/\/attendees$/, '');
}

/**
 * Test connectivity and retrieve meta count without saving
 */
export async function testApiConnection(
  endpoint: string,
  apiKey: string
): Promise<{ ok: boolean; meta?: ApiResponseMeta; message: string }> {
  try {
    const cleanUrl = endpoint.trim();
    const cleanKey = apiKey.trim();

    if (!cleanUrl) {
      return { ok: false, message: 'URL Endpoint API tidak boleh kosong.' };
    }

    const testUrl = new URL(cleanUrl);
    testUrl.searchParams.set('filter', 'all');

    const res = await fetch(testUrl.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-API-Key': cleanKey,
      },
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return { ok: false, message: `Otorisasi gagal (HTTP ${res.status}). Periksa kembali API Key Anda.` };
      }
      return { ok: false, message: `Server mengembalikan respon error: HTTP ${res.status} ${res.statusText}` };
    }

    const json: ApiResponseData = await res.json();
    if (!json.success && json.error) {
      return { ok: false, message: json.error || 'API gagal merespon data valid.' };
    }

    return {
      ok: true,
      meta: json.meta,
      message: `Koneksi berhasil! Terdeteksi ${json.meta?.total_registered ?? json.data?.length ?? 0} peserta terdaftar (${json.meta?.total_checked_in ?? 0} check-in hadir).`,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: `Gagal menghubungi server: ${err?.message || 'Pastikan terhubung ke internet.'}`,
    };
  }
}

/**
 * Fetch attendees from external REST API and convert to internal Attendee model
 */
export async function fetchAttendeesFromApi(
  config: ApiSyncConfig
): Promise<{ attendees: Attendee[]; meta: ApiResponseMeta }> {
  const cleanUrl = config.endpoint.trim();
  const cleanKey = config.apiKey.trim();

  if (!cleanUrl) {
    throw new Error('URL Endpoint API tidak boleh kosong.');
  }

  const targetUrl = new URL(cleanUrl);
  targetUrl.searchParams.set('filter', config.filter);
  if (config.excludeWinners) {
    targetUrl.searchParams.set('exclude_winners', '1');
  }

  const res = await fetch(targetUrl.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-API-Key': cleanKey,
    },
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Otorisasi gagal (HTTP ${res.status}). Periksa kembali API Key Anda.`);
    }
    throw new Error(`Server API merespon error: HTTP ${res.status} ${res.statusText}`);
  }

  const json: ApiResponseData = await res.json();
  if (!json.success && json.error) {
    throw new Error(json.error || 'Server API mengembalikan status gagal.');
  }

  const rawList: ApiAttendeeItem[] = Array.isArray(json.data) ? json.data : [];

  const converted: Attendee[] = rawList.map((item, idx) => {
    const ticketCode = item.ticket_code ? String(item.ticket_code).trim() : '';
    const displayNo = ticketCode || idx + 1;
    const isPresent = config.markAllAsPresent ? true : Boolean(item.checked_in);

    let classification = 'Reguler';
    if (item.is_vip) {
      classification = 'VIP';
    }

    return {
      id: `api-${item.id || ticketCode || idx + 1}`,
      no: displayNo,
      name: item.fullname ? item.fullname.trim() : `Tamu #${displayNo}`,
      personName: item.fullname ? item.fullname.trim() : undefined,
      position: item.jabatan ? item.jabatan.trim() : item.satker ? item.satker.trim() : undefined,
      organization: item.instansi ? item.instansi.trim() : undefined,
      sector: item.satker ? item.satker.trim() : undefined,
      classification,
      isPresent,
      isWinner: Boolean(item.is_winner),
      wonPrizeName: item.prize_name || undefined,
      wonTimestamp: item.won_at || undefined,
    };
  });

  return {
    attendees: converted,
    meta: json.meta || {},
  };
}

/**
 * POST Winner to external server API:
 * POST /api/spinwheel/winner
 * Body: { ticket_code: string, prize_name: string }
 */
export async function reportWinnerToApi(
  ticketCode: string,
  prizeName: string,
  overrideConfig?: Partial<ApiSyncConfig>
): Promise<{ ok: boolean; message: string; data?: any }> {
  try {
    const activeConfig = { ...getStoredApiConfig(), ...overrideConfig };
    const baseUrl = getApiBaseUrl(activeConfig.endpoint);
    const winnerUrl = `${baseUrl}/winner`;

    const res = await fetch(winnerUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-API-Key': activeConfig.apiKey.trim(),
      },
      body: JSON.stringify({
        ticket_code: ticketCode,
        prize_name: prizeName,
      }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errDetail = json?.error || json?.message || `HTTP ${res.status}`;
      return { ok: false, message: `Gagal mengirim pemenang: ${errDetail}` };
    }

    return {
      ok: true,
      message: json?.message || `Pemenang ${ticketCode} berhasil disimpan ke API.`,
      data: json?.data,
    };
  } catch (err: any) {
    return { ok: false, message: `Error koneksi API: ${err?.message || 'Server tidak dapat dihubungi'}` };
  }
}

/**
 * DELETE Winner on external server API:
 * DELETE /api/spinwheel/winner/{ticketCode}
 */
export async function cancelWinnerOnApi(
  ticketCode: string,
  overrideConfig?: Partial<ApiSyncConfig>
): Promise<{ ok: boolean; message: string }> {
  try {
    const activeConfig = { ...getStoredApiConfig(), ...overrideConfig };
    const baseUrl = getApiBaseUrl(activeConfig.endpoint);
    const cancelUrl = `${baseUrl}/winner/${encodeURIComponent(ticketCode.trim())}`;

    const res = await fetch(cancelUrl, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        'X-API-Key': activeConfig.apiKey.trim(),
      },
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { ok: false, message: json?.error || json?.message || `Gagal membatalkan di API (HTTP ${res.status})` };
    }

    return {
      ok: true,
      message: json?.message || `Status pemenang ${ticketCode} berhasil dibatalkan di server API.`,
    };
  } catch (err: any) {
    return { ok: false, message: `Error koneksi API: ${err?.message || 'Server tidak dapat dihubungi'}` };
  }
}

/**
 * RESET All Winners on external server API:
 * POST /api/spinwheel/winners/reset
 */
export async function resetWinnersOnApi(
  overrideConfig?: Partial<ApiSyncConfig>
): Promise<{ ok: boolean; message: string }> {
  try {
    const activeConfig = { ...getStoredApiConfig(), ...overrideConfig };
    const baseUrl = getApiBaseUrl(activeConfig.endpoint);
    const resetUrl = `${baseUrl}/winners/reset`;

    const res = await fetch(resetUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'X-API-Key': activeConfig.apiKey.trim(),
      },
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return { ok: false, message: json?.error || json?.message || `Gagal reset di API (HTTP ${res.status})` };
    }

    return {
      ok: true,
      message: json?.message || 'Seluruh status pemenang di server API berhasil di-reset.',
    };
  } catch (err: any) {
    return { ok: false, message: `Error koneksi API: ${err?.message || 'Server tidak dapat dihubungi'}` };
  }
}

/**
 * Batch synchronize all winners to the external API
 */
export async function syncAllWinnersToApi(
  winners: WinnerRecord[],
  overrideConfig?: Partial<ApiSyncConfig>
): Promise<{ total: number; success: number; failed: number; results: Array<{ id: string; ok: boolean; message: string }> }> {
  let success = 0;
  let failed = 0;
  const results: Array<{ id: string; ok: boolean; message: string }> = [];

  for (const w of winners) {
    const ticketCode = String(w.attendeeNo);
    const res = await reportWinnerToApi(ticketCode, w.prizeName, overrideConfig);
    if (res.ok) {
      success++;
      results.push({ id: w.id, ok: true, message: res.message });
    } else {
      failed++;
      results.push({ id: w.id, ok: false, message: res.message });
    }
  }

  return { total: winners.length, success, failed, results };
}
