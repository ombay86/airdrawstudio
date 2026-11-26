'use client';

import React, { useState, useEffect } from 'react';
import { copyTextToClipboard } from '@/lib/clipboard';
import {
  Globe,
  Key,
  Link2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
  Users,
  Eye,
  EyeOff,
  Filter,
  Layers,
  FileCode2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Attendee } from '@/lib/doorprize-types';
import {
  ApiSyncConfig,
  DEFAULT_API_CONFIG,
  PROJECT_PTBI_DEFAULTS,
  getStoredApiConfig,
  saveApiConfig,
  testApiConnection,
  fetchAttendeesFromApi,
  ApiResponseMeta,
} from '@/lib/doorprize-api';
import { doorprizeSound } from '@/lib/doorprize-audio';

interface ApiSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAttendees: Attendee[];
  onImportSuccess: (newAttendees: Attendee[], mode: 'replace' | 'merge') => void;
}

export const ApiSyncModal: React.FC<ApiSyncModalProps> = ({
  isOpen,
  onClose,
  currentAttendees,
  onImportSuccess,
}) => {
  const [config, setConfig] = useState<ApiSyncConfig>(DEFAULT_API_CONFIG);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; meta?: ApiResponseMeta } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const stored = getStoredApiConfig();
      // Pastikan field selalu kosong secara default jika belum disimpan atau jika baru
      setConfig({
        ...DEFAULT_API_CONFIG,
        endpoint: stored.endpoint || '',
        apiKey: stored.apiKey || '',
        filter: stored.filter || 'checked_in',
        excludeWinners: stored.excludeWinners ?? true,
        markAllAsPresent: stored.markAllAsPresent ?? true,
        importMode: stored.importMode || 'replace',
        autoSyncWinners: stored.autoSyncWinners ?? true,
      });
      setTestResult(null);
      setErrorMessage(null);
      setShowFormatGuide(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    if (!config.endpoint.trim()) {
      setErrorMessage('Harap masukkan URL Endpoint API terlebih dahulu.');
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    setErrorMessage(null);

    const res = await testApiConnection(config.endpoint, config.apiKey);
    setIsTesting(false);
    setTestResult(res);
    if (res.ok) {
      doorprizeSound.playDing();
    }
  };

  const handleExecuteSync = async () => {
    if (!config.endpoint.trim()) {
      setErrorMessage('Harap masukkan URL Endpoint API terlebih dahulu.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);

    try {
      saveApiConfig(config);
      const { attendees: fetchedList, meta } = await fetchAttendeesFromApi(config);

      if (fetchedList.length === 0) {
        setErrorMessage(
          'Tidak ada data peserta yang memenuhi kriteria filter dari server API (Mungkin belum ada yang check-in atau semuanya sudah menang).'
        );
        setIsLoading(false);
        return;
      }

      doorprizeSound.playJackpotWin();
      onImportSuccess(fetchedList, config.importMode);
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal menarik data dari server API.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFillPTBI = () => {
    setConfig({
      ...config,
      endpoint: PROJECT_PTBI_DEFAULTS.endpoint,
      apiKey: PROJECT_PTBI_DEFAULTS.apiKey,
    });
    setErrorMessage(null);
    doorprizeSound.playDing();
  };

  const sampleJsonStructure = `{
  "success": true,
  "data": [
    {
      "ticket_code": "PTBI-M21378",
      "fullname": "Budi Santoso",
      "instansi": "Bank Indonesia",
      "jabatan": "Direktur Eksekutif",
      "satker": "Departemen Kebijakan Ekonomi",
      "is_vip": true,
      "checked_in": true,
      "is_winner": false
    }
  ]
}`;

  const handleCopySampleJson = () => {
    copyTextToClipboard(sampleJsonStructure);
    setCopiedFormat(true);
    setTimeout(() => setCopiedFormat(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none">
      <div className="bg-white dark:bg-[#111827] w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* 1. Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-sky-400 border border-blue-500/30 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                Tarik Data Kehadiran via API Eksternal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Sinkronisasi daftar tamu langsung dari sistem registrasi / check-in online
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Body / Form */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {/* Docs & Format Instructions Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                  Instruksi Format Data AirDraw
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormatGuide(!showFormatGuide)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <span>{showFormatGuide ? 'Tutup Panduan' : 'Lihat Format Data'}</span>
                  {showFormatGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <a
                  href="https://ptbi2026.zlinks.id/api-docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[11px] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-300 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700"
                >
                  <span>Buka Dokumentasi API</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Expandable Format Guide */}
            {showFormatGuide && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs leading-relaxed animate-fade-in">
                <p className="text-slate-600 dark:text-slate-300">
                  AirDraw dapat memproses format JSON dari endpoint REST API method <code>GET</code> dengan struktur:
                </p>

                <div className="relative bg-slate-950 text-slate-200 rounded-xl p-3 font-mono text-[11px] overflow-x-auto border border-slate-800">
                  <button
                    type="button"
                    onClick={handleCopySampleJson}
                    className="absolute right-2 top-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 flex items-center gap-1 border border-slate-700 cursor-pointer"
                  >
                    {copiedFormat ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedFormat ? 'Tersalin' : 'Salin JSON'}</span>
                  </button>
                  <pre>{sampleJsonStructure}</pre>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <strong className="text-blue-600 dark:text-sky-400">Field Wajib:</strong>
                    <ul className="list-disc pl-4 text-slate-500 dark:text-slate-400 space-y-0.5 mt-0.5">
                      <li><code>fullname</code> / <code>name</code> (Nama tamu)</li>
                      <li><code>ticket_code</code> / <code>id</code> (Nomor tiket)</li>
                    </ul>
                  </div>
                  <div>
                    <strong className="text-blue-600 dark:text-sky-400">Field Opsional:</strong>
                    <ul className="list-disc pl-4 text-slate-500 dark:text-slate-400 space-y-0.5 mt-0.5">
                      <li><code>instansi</code> / <code>organization</code></li>
                      <li><code>jabatan</code> / <code>position</code></li>
                      <li><code>is_vip</code> (true/false)</li>
                      <li><code>checked_in</code> (true/false)</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Endpoint URL Input (Kosong secara default) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                URL Endpoint API Peserta
              </label>
              <button
                type="button"
                onClick={handleQuickFillPTBI}
                className="text-[11px] text-blue-600 dark:text-sky-400 hover:underline font-semibold cursor-pointer"
              >
                Gunakan Sampel Link API
              </button>
            </div>
            <input
              type="text"
              value={config.endpoint}
              onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
              placeholder="Masukkan URL endpoint API peserta (contoh: https://api.domain.id/attendees)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-xs font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* API Key Input (Kosong secara default) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              API Key (Header: X-API-Key)
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={config.apiKey}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                placeholder="Masukkan API Key (contoh: key_token_...)"
                className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f19] text-xs font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Filter & Preferences Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Filter Mode */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-blue-500" />
                <span>Filter Kehadiran Server</span>
              </label>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="radio"
                    name="filterMode"
                    checked={config.filter === 'checked_in'}
                    onChange={() => setConfig({ ...config, filter: 'checked_in' })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span>Hanya yang sudah <b>Check-in</b> (Hadir)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="radio"
                    name="filterMode"
                    checked={config.filter === 'all'}
                    onChange={() => setConfig({ ...config, filter: 'all' })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span>Semua peserta terdaftar</span>
                </label>
              </div>
            </div>

            {/* Import Mode (Replace vs Merge) */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>Metode Impor Data</span>
              </label>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="radio"
                    name="importMode"
                    checked={config.importMode === 'replace'}
                    onChange={() => setConfig({ ...config, importMode: 'replace' })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span><b>Timpa Total</b> (Ganti daftar yang ada)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="radio"
                    name="importMode"
                    checked={config.importMode === 'merge'}
                    onChange={() => setConfig({ ...config, importMode: 'merge' })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span><b>Gabungkan</b> (Update & tambahkan)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={config.excludeWinners}
                onChange={(e) => setConfig({ ...config, excludeWinners: e.target.checked })}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span>Kecualikan tamu yang sudah pernah menang di server (exclude_winners=1)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={config.markAllAsPresent}
                onChange={(e) => setConfig({ ...config, markAllAsPresent: e.target.checked })}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span>Otomatis tandai semua hasil import sebagai <b>Hadir (Siap Diundi)</b></span>
            </label>
          </div>

          {/* Test Result Message Box */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                testResult.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 leading-relaxed">
                <span className="font-bold">{testResult.ok ? 'Uji Koneksi Berhasil' : 'Uji Koneksi Gagal'}:</span>{' '}
                {testResult.message}
              </div>
            </div>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMessage}</div>
            </div>
          )}
        </div>

        {/* 3. Footer Actions (Hapus icon di tombol Tarik Data Sekarang) */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isTesting || isLoading}
            onClick={handleTestConnection}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
          >
            {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            <span>{isTesting ? 'Menguji...' : 'Test Koneksi API'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold transition-all cursor-pointer"
            >
              Batal
            </button>

            {/* Tombol Tarik Data Sekarang (Tanpa Ikon) */}
            <button
              type="button"
              disabled={isLoading || isTesting}
              onClick={handleExecuteSync}
              className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menarik Data...</span>
                </span>
              ) : (
                <span>Tarik Data Sekarang</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
