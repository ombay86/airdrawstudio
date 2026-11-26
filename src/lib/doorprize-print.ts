import { EventProject, WinnerRecord } from './doorprize-types';

export interface BeritaAcaraPrintOptions {
  eventName: string;
  eventSubtitle?: string;
  eventBadge?: string;
  logoUrl?: string;
  winners: WinnerRecord[];
  totalAttendees?: number;
  totalPresent?: number;
  totalPrizes?: number;
  totalRemainingPrizes?: number;
  witness1?: string;
  witness2?: string;
  chairman?: string;
}

function escapeHtml(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Mencetak Berita Acara Resmi Pengundian Doorprize dalam format dokumen A4 formal multi-halaman.
 * Menggunakan iframe tersembunyi sehingga bebas dari tampilan dark-mode UI aplikasi,
 * tidak terpotong di 1 halaman, header tabel otomatis berulang di setiap halaman,
 * dan blok tanda tangan tidak terpecah antar halaman.
 */
export function printOfficialBeritaAcara(options: BeritaAcaraPrintOptions) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const {
    eventName,
    eventSubtitle,
    logoUrl,
    winners,
    totalAttendees,
    totalPresent,
    totalPrizes,
    totalRemainingPrizes,
    witness1 = 'Saksi I',
    witness2 = 'Saksi II',
    chairman = 'Ketua Penyelenggara',
  } = options;

  const now = new Date();
  const formattedDateLong = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedDateTime = now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Resolve absolute logo URL if relative
  const resolvedLogoUrl =
    logoUrl && !logoUrl.startsWith('http') && !logoUrl.startsWith('data:')
      ? `${window.location.origin}${logoUrl.startsWith('/') ? '' : '/'}${logoUrl}`
      : logoUrl || '';

  const rowsHtml =
    winners.length > 0
      ? winners
          .map(
            (w, idx) => `
          <tr>
            <td class="col-no">${idx + 1}</td>
            <td class="col-ticket">#${escapeHtml(w.attendeeNo)}</td>
            <td class="col-name"><strong>${escapeHtml(w.attendeeName)}</strong></td>
            <td class="col-org">
              ${
                w.attendeePosition
                  ? `<div class="pos">${escapeHtml(w.attendeePosition)}</div>`
                  : ''
              }
              <div class="org">${escapeHtml(w.attendeeOrg || '-')}</div>
            </td>
            <td class="col-prize"><strong>${escapeHtml(w.prizeName)}</strong></td>
            <td class="col-sponsor">${escapeHtml(w.prizeSponsor || '-')}</td>
            <td class="col-time">${escapeHtml(w.timestamp || '-')}</td>
          </tr>`
          )
          .join('')
      : `
          <tr>
            <td colspan="7" class="empty-row">Belum ada data pemenang yang disahkan untuk kegiatan ini.</td>
          </tr>`;

  const hasSummaryStats =
    totalAttendees !== undefined &&
    totalPresent !== undefined &&
    totalPrizes !== undefined &&
    totalRemainingPrizes !== undefined;

  const summaryHtml = hasSummaryStats
    ? `
      <table class="summary-table">
        <tr>
          <td>
            <div class="summary-label">Total Peserta Hadir</div>
            <div class="summary-val">${totalPresent} / ${totalAttendees} Tamu</div>
          </td>
          <td>
            <div class="summary-label">Total Kuota Hadiah</div>
            <div class="summary-val">${totalPrizes} Unit</div>
          </td>
          <td>
            <div class="summary-label">Pemenang Disahkan</div>
            <div class="summary-val">${winners.length} Pemenang</div>
          </td>
          <td>
            <div class="summary-label">Sisa Kuota Hadiah</div>
            <div class="summary-val">${totalRemainingPrizes} Unit</div>
          </td>
        </tr>
      </table>`
    : `
      <table class="summary-table">
        <tr>
          <td>
            <div class="summary-label">Total Pemenang Disahkan</div>
            <div class="summary-val">${winners.length} Pemenang</div>
          </td>
          <td>
            <div class="summary-label">Tanggal Pencetakan</div>
            <div class="summary-val">${escapeHtml(formattedDateTime)} WIB</div>
          </td>
        </tr>
      </table>`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Berita Acara Pengundian Doorprize - ${escapeHtml(eventName)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 14mm 16mm 14mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #111827 !important;
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      font-size: 10pt;
      line-height: 1.45;
    }

    .doc-container {
      width: 100%;
    }

    /* Kop Surat / Header */
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 12px;
      margin-bottom: 14px;
      border-bottom: 3px double #0f172a;
    }

    .doc-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
      flex: 1;
    }

    .doc-logo {
      max-height: 54px;
      max-width: 140px;
      object-fit: contain;
    }

    .doc-kicker {
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #1e3a8a;
      margin-bottom: 2px;
    }

    .doc-title {
      font-size: 15pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      line-height: 1.2;
      text-transform: uppercase;
    }

    .doc-subtitle {
      font-size: 8.5pt;
      color: #475569;
      margin-top: 3px;
    }

    .doc-meta-right {
      text-align: right;
      font-size: 8pt;
      color: #475569;
      white-space: nowrap;
    }

    .doc-meta-right strong {
      display: block;
      font-size: 9pt;
      color: #0f172a;
    }

    /* Paragraf Pembuka */
    .narrative {
      text-align: justify;
      font-size: 9.5pt;
      margin: 0 0 12px 0;
      color: #1e293b;
    }

    /* Ringkasan Statistik Formal */
    .summary-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }

    .summary-table td {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      padding: 6px 10px;
      text-align: center;
      width: 25%;
    }

    .summary-label {
      font-size: 7.5pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #475569;
      font-weight: 600;
    }

    .summary-val {
      font-size: 10.5pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }

    /* Tabel Daftar Pemenang Multi-Halaman */
    .winners-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5pt;
      margin-bottom: 18px;
    }

    .winners-table thead {
      display: table-header-group;
    }

    .winners-table tfoot {
      display: table-footer-group;
    }

    .winners-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .winners-table th {
      background-color: #e2e8f0;
      color: #0f172a;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 7.5pt;
      letter-spacing: 0.03em;
      padding: 7px 6px;
      border: 1px solid #475569;
      text-align: left;
    }

    .winners-table td {
      padding: 6px 6px;
      border: 1px solid #94a3b8;
      vertical-align: top;
      color: #0f172a;
      word-wrap: break-word;
    }

    .winners-table tbody tr:nth-child(even) {
      background-color: #f8fafc;
    }

    .col-no { width: 5%; text-align: center !important; }
    .col-ticket { width: 9%; text-align: center !important; font-weight: 700; }
    .col-name { width: 22%; }
    .col-org { width: 24%; }
    .col-prize { width: 20%; }
    .col-sponsor { width: 12%; }
    .col-time { width: 8%; text-align: center !important; font-family: Consolas, monospace; font-size: 8pt; }

    .pos {
      font-weight: 600;
      color: #1e293b;
      font-size: 8pt;
    }

    .org {
      color: #475569;
      font-size: 8pt;
    }

    .empty-row {
      text-align: center;
      padding: 20px !important;
      color: #64748b;
      font-style: italic;
    }

    /* Blok Tanda Tangan */
    .signature-section {
      page-break-inside: avoid;
      break-inside: avoid;
      margin-top: 16px;
      padding-top: 10px;
    }

    .closing-text {
      font-size: 9pt;
      color: #1e293b;
      margin: 0 0 18px 0;
      text-align: justify;
    }

    .sig-grid {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }

    .sig-grid td {
      width: 33.33%;
      text-align: center;
      vertical-align: top;
      padding: 0 12px;
    }

    .sig-role {
      font-size: 9pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 58px;
    }

    .sig-name {
      font-size: 9.5pt;
      font-weight: 700;
      color: #0f172a;
      border-bottom: 1px solid #0f172a;
      padding-bottom: 3px;
      margin: 0 10px;
    }

    .sig-caption {
      font-size: 7.5pt;
      color: #475569;
      margin-top: 3px;
    }

    .doc-footer {
      margin-top: 20px;
      padding-top: 6px;
      border-top: 1px solid #cbd5e1;
      font-size: 7.5pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="doc-container">
    <div class="doc-header">
      <div class="doc-header-left">
        ${resolvedLogoUrl ? `<img src="${escapeHtml(resolvedLogoUrl)}" alt="Logo" class="doc-logo" />` : ''}
        <div>
          <div class="doc-kicker">Berita Acara Resmi Pengundian Doorprize</div>
          <h1 class="doc-title">${escapeHtml(eventName)}</h1>
          ${eventSubtitle ? `<div class="doc-subtitle">${escapeHtml(eventSubtitle)}</div>` : ''}
        </div>
      </div>
      <div class="doc-meta-right">
        <strong>DOKUMEN PENGESAHAN</strong>
        Dicetak: ${escapeHtml(formattedDateTime)}
      </div>
    </div>

    <p class="narrative">
      Pada hari ini, <strong>${escapeHtml(formattedDateLong)}</strong>, bertempat di lokasi penyelenggaraan kegiatan
      <strong>${escapeHtml(eventName)}</strong>, telah dilaksanakan pengundian doorprize secara terbuka, acak, dan sah
      di hadapan para saksi serta panitia penyelenggara dengan rekapitulasi dan daftar pemenang sebagai berikut:
    </p>

    ${summaryHtml}

    <table class="winners-table">
      <thead>
        <tr>
          <th class="col-no">No.</th>
          <th class="col-ticket">No. Tamu</th>
          <th class="col-name">Nama Pemenang</th>
          <th class="col-org">Jabatan / Instansi</th>
          <th class="col-prize">Hadiah Dimenangkan</th>
          <th class="col-sponsor">Sponsor</th>
          <th class="col-time">Waktu</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="signature-section">
      <p class="closing-text">
        Demikian Berita Acara Pengundian Doorprize ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan
        sebagaimana mestinya dan disahkan oleh pihak-pihak yang bertanda tangan di bawah ini.
      </p>

      <table class="sig-grid">
        <tr>
          <td>
            <div class="sig-role">Saksi I</div>
            <div class="sig-name">${escapeHtml(witness1 || '.........................')}</div>
            <div class="sig-caption">(Tanda Tangan &amp; Nama Terang)</div>
          </td>
          <td>
            <div class="sig-role">Saksi II</div>
            <div class="sig-name">${escapeHtml(witness2 || '.........................')}</div>
            <div class="sig-caption">(Tanda Tangan &amp; Nama Terang)</div>
          </td>
          <td>
            <div class="sig-role">Ketua Penyelenggara</div>
            <div class="sig-name">${escapeHtml(chairman || '.........................')}</div>
            <div class="sig-caption">(Tanda Tangan &amp; Nama Terang)</div>
          </td>
        </tr>
      </table>

      <div class="doc-footer">
        <span>Berita Acara Pengundian Doorprize — ${escapeHtml(eventName)}</span>
        <span>Total Pemenang Sah: ${winners.length} Tamu</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  // Create hidden iframe to isolate print document completely from the dark SPA UI
  const existingFrame = document.getElementById('berita-acara-print-frame');
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'berita-acara-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    } finally {
      setTimeout(() => {
        iframe.remove();
      }, 2000);
    }
  };

  // Wait briefly for logo image (if any) to load before opening print dialog
  const imgs = iframeDoc.querySelectorAll('img');
  if (imgs.length > 0) {
    let loaded = 0;
    let printed = false;
    const done = () => {
      if (printed) return;
      printed = true;
      setTimeout(triggerPrint, 120);
    };
    imgs.forEach((img) => {
      if (img.complete) {
        loaded++;
      } else {
        img.onload = () => {
          loaded++;
          if (loaded >= imgs.length) done();
        };
        img.onerror = () => {
          loaded++;
          if (loaded >= imgs.length) done();
        };
      }
    });
    if (loaded >= imgs.length) {
      done();
    } else {
      // Fallback timeout so print dialog always opens even if logo fails
      setTimeout(done, 1000);
    }
  } else {
    setTimeout(triggerPrint, 120);
  }
}

export function printProjectBeritaAcara(
  project: EventProject,
  signatures?: { witness1?: string; witness2?: string; chairman?: string }
) {
  const totalAttendees = project.attendees.length;
  const totalPresent = project.attendees.filter((a) => a.isPresent).length;
  const totalPrizes = project.prizes.reduce((sum, p) => sum + p.totalQty, 0);
  const totalRemainingPrizes = project.prizes.reduce((sum, p) => sum + p.remainingQty, 0);

  printOfficialBeritaAcara({
    eventName: project.config?.eventName || project.name,
    eventSubtitle: project.config?.eventSubtitle,
    eventBadge: project.config?.eventBadge,
    logoUrl: project.config?.logoUrl,
    winners: project.winners,
    totalAttendees,
    totalPresent,
    totalPrizes,
    totalRemainingPrizes,
    witness1: signatures?.witness1,
    witness2: signatures?.witness2,
    chairman: signatures?.chairman,
  });
}
