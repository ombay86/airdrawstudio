import * as XLSX from 'xlsx';
import { Attendee, Prize, WinnerRecord, EventProject } from './doorprize-types';

export function exportWinnersToExcel(winners: WinnerRecord[], eventName = 'Doorprize') {
  const data = winners.map((w, idx) => ({
    'No. Urut': idx + 1,
    'No. Undangan': w.attendeeNo,
    'Nama Pemenang': w.attendeeName,
    'Instansi / Perusahaan': w.attendeeOrg || '-',
    'Jabatan': w.attendeePosition || '-',
    'Hadiah Dimenangkan': w.prizeName,
    'Sponsor / Donatur Hadiah': w.prizeSponsor,
    'Waktu Pengundian': w.timestamp,
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Daftar Pemenang');

  // Auto-size columns
  if (data.length > 0) {
    const maxProps = Object.keys(data[0] || {}).map((key) => ({
      wch: Math.max(key.length + 3, ...data.map((r) => String((r as Record<string, unknown>)[key] || '').length + 2)),
    }));
    worksheet['!cols'] = maxProps;
  }

  const cleanEvent = eventName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Laporan_Pemenang_${cleanEvent}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export function exportAttendeesToExcel(attendees: Attendee[], eventName = 'Doorprize') {
  const data = attendees.map((a, idx) => ({
    'No.': a.no || idx + 1,
    'Nama / Instansi': a.name,
    'Nama Individu': a.personName || '-',
    'Jabatan': a.position || '-',
    'Instansi': a.organization || '-',
    'Klasifikasi': a.classification || '-',
    'Kota/Kabupaten': a.city || '-',
    'Status Kehadiran': a.isPresent ? 'HADIR' : 'TIDAK HADIR',
    'Status Undian': a.isWinner ? `PEMENANG (${a.wonPrizeName})` : 'BELUM MENANG',
    'Waktu Menang': a.wonTimestamp || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Daftar Kehadiran');

  if (data.length > 0) {
    const maxProps = Object.keys(data[0] || {}).map((key) => ({
      wch: Math.max(key.length + 3, ...data.map((r) => String((r as Record<string, unknown>)[key] || '').length + 2)),
    }));
    worksheet['!cols'] = maxProps;
  }

  const cleanEvent = eventName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Laporan_Kehadiran_${cleanEvent}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export function exportPrizesToExcel(prizes: Prize[], eventName = 'Doorprize') {
  const data = prizes.map((p, idx) => ({
    'No.': idx + 1,
    'Nama Hadiah': p.name,
    'Sponsor / Donatur': p.sponsor,
    'Kategori': p.category,
    'Total Kuota': p.totalQty,
    'Sudah Diundi': p.totalQty - p.remainingQty,
    'Sisa Kuota': p.remainingQty,
    'Status': p.remainingQty === 0 ? 'HABIS' : 'TERSEDIA',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Hadiah');

  if (data.length > 0) {
    const maxProps = Object.keys(data[0] || {}).map((key) => ({
      wch: Math.max(key.length + 3, ...data.map((r) => String((r as Record<string, unknown>)[key] || '').length + 2)),
    }));
    worksheet['!cols'] = maxProps;
  }

  const cleanEvent = eventName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Rekap_Hadiah_${cleanEvent}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export function exportFullEventReportToExcel(project: EventProject) {
  const workbook = XLSX.utils.book_new();

  // 1. Sheet Ringkasan Event
  const summaryData = [
    { 'Parameter': 'Nama Event / Project', 'Nilai': project.name },
    { 'Parameter': 'Judul Layar Panggung', 'Nilai': project.config.eventName },
    { 'Parameter': 'Badge Event', 'Nilai': project.config.eventBadge },
    { 'Parameter': 'Sub-judul', 'Nilai': project.config.eventSubtitle },
    { 'Parameter': 'Tanggal Laporan Dibuat', 'Nilai': new Date().toLocaleString('id-ID') },
    { 'Parameter': 'Total Tamu Terdaftar', 'Nilai': project.attendees.length },
    { 'Parameter': 'Tamu Hadir', 'Nilai': project.attendees.filter((a) => a.isPresent).length },
    { 'Parameter': 'Total Hadiah Tersedia', 'Nilai': project.prizes.reduce((acc, p) => acc + p.totalQty, 0) },
    { 'Parameter': 'Hadiah Terundi (Pemenang)', 'Nilai': project.winners.length },
    { 'Parameter': 'Sisa Hadiah Belum Terundi', 'Nilai': project.prizes.reduce((acc, p) => acc + p.remainingQty, 0) },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan Event');

  // 2. Sheet Pemenang
  const winnersData = project.winners.map((w, idx) => ({
    'No.': idx + 1,
    'No. Undangan': w.attendeeNo,
    'Nama Pemenang': w.attendeeName,
    'Instansi / Perusahaan': w.attendeeOrg || '-',
    'Jabatan': w.attendeePosition || '-',
    'Hadiah Dimenangkan': w.prizeName,
    'Sponsor Hadiah': w.prizeSponsor,
    'Waktu Pengundian': w.timestamp,
  }));
  const winnersSheet = XLSX.utils.json_to_sheet(winnersData);
  XLSX.utils.book_append_sheet(workbook, winnersSheet, 'Daftar Pemenang');

  // 3. Sheet Rekap Hadiah
  const prizesData = project.prizes.map((p, idx) => ({
    'No.': idx + 1,
    'Nama Hadiah': p.name,
    'Sponsor': p.sponsor,
    'Kategori': p.category,
    'Total Kuota': p.totalQty,
    'Terundi': p.totalQty - p.remainingQty,
    'Sisa': p.remainingQty,
    'Status': p.remainingQty === 0 ? 'HABIS' : 'TERSEDIA',
  }));
  const prizesSheet = XLSX.utils.json_to_sheet(prizesData);
  XLSX.utils.book_append_sheet(workbook, prizesSheet, 'Rekap Hadiah');

  // 4. Sheet Kehadiran Tamu
  const attendeesData = project.attendees.map((a, idx) => ({
    'No.': a.no || idx + 1,
    'Nama': a.name,
    'Instansi': a.organization || '-',
    'Jabatan': a.position || '-',
    'Klasifikasi': a.classification || '-',
    'Status Kehadiran': a.isPresent ? 'HADIR' : 'TIDAK HADIR',
    'Status Pemenang': a.isWinner ? `MENANG (${a.wonPrizeName})` : 'BELUM MENANG',
  }));
  const attendeesSheet = XLSX.utils.json_to_sheet(attendeesData);
  XLSX.utils.book_append_sheet(workbook, attendeesSheet, 'Data Tamu & Kehadiran');

  const cleanName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `LAPORAN_LENGKAP_EVENT_${cleanName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export async function parseAttendeeExcel(file: File): Promise<Attendee[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  if (rows.length < 2) {
    throw new Error('File tidak memiliki baris data yang cukup.');
  }

  const headerRow = rows[0].map((h: any) => String(h || '').trim().toLowerCase());
  
  let nameIdx = headerRow.findIndex((h) => h.includes('nama') || h.includes('peserta') || h.includes('tamu'));
  let orgIdx = headerRow.findIndex((h) => h.includes('instansi') || h.includes('perusahaan') || h.includes('organisasi'));
  let posIdx = headerRow.findIndex((h) => h.includes('jabatan') || h.includes('posisi'));
  let noIdx = headerRow.findIndex((h) => h.includes('no') || h === '#');
  let sectorIdx = headerRow.findIndex((h) => h.includes('sektor'));
  let classIdx = headerRow.findIndex((h) => h.includes('klasifikasi') || h.includes('kategori'));
  let cityIdx = headerRow.findIndex((h) => h.includes('kota') || h.includes('kab'));

  if (nameIdx === -1 && rows[0].length >= 9) nameIdx = 8;
  if (orgIdx === -1 && rows[0].length >= 8) orgIdx = 7;
  if (posIdx === -1 && rows[0].length >= 7) posIdx = 6;
  if (noIdx === -1) noIdx = 0;

  const parsed: Attendee[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const rawNo = noIdx >= 0 ? row[noIdx] : i;
    const rawName = nameIdx >= 0 ? String(row[nameIdx] || '').trim() : '';
    const rawOrg = orgIdx >= 0 ? String(row[orgIdx] || '').trim() : '';
    const rawPos = posIdx >= 0 ? String(row[posIdx] || '').trim() : '';
    const rawSector = sectorIdx >= 0 ? String(row[sectorIdx] || '').trim() : '';
    const rawClass = classIdx >= 0 ? String(row[classIdx] || '').trim() : '';
    const rawCity = cityIdx >= 0 ? String(row[cityIdx] || '').trim() : '';

    if (!rawName && !rawOrg && !rawPos) continue;

    let displayName = rawName;
    if (!displayName) {
      if (rawPos && rawOrg) displayName = `${rawPos} ${rawOrg}`;
      else displayName = rawOrg || rawPos;
    }

    parsed.push({
      id: `att-import-${Date.now()}-${i}`,
      no: rawNo || i,
      name: displayName,
      personName: rawName || undefined,
      position: rawPos || undefined,
      organization: rawOrg || undefined,
      sector: rawSector || undefined,
      classification: rawClass || 'Reguler',
      city: rawCity || undefined,
      isPresent: true,
      isWinner: false,
    });
  }

  return parsed;
}

export async function parsePrizeExcel(file: File): Promise<Prize[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  if (rows.length < 2) {
    throw new Error('File tidak memiliki baris data yang cukup.');
  }

  const headerRow = rows[0].map((h: any) => String(h || '').trim().toLowerCase());
  const nameIdx = headerRow.findIndex((h) => h.includes('barang') || h.includes('hadiah') || h.includes('item'));
  const sponsorIdx = headerRow.findIndex((h) => h.includes('instansi') || h.includes('perusahaan') || h.includes('sponsor') || h.includes('donatur'));
  const qtyIdx = headerRow.findIndex((h) => h.includes('qty') || h.includes('jumlah') || h.includes('kuota') || h.includes('total'));

  const parsed: Prize[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const rawName = nameIdx >= 0 ? String(row[nameIdx] || '').trim() : String(row[1] || '').trim();
    const rawSponsor = sponsorIdx >= 0 ? String(row[sponsorIdx] || '').trim() : String(row[0] || '').trim();
    const rawQtyVal = qtyIdx >= 0 ? row[qtyIdx] : row[2];
    const qty = parseInt(String(rawQtyVal || '1'), 10) || 1;

    if (!rawName) continue;

    parsed.push({
      id: `prize-import-${Date.now()}-${i}`,
      name: rawName,
      sponsor: rawSponsor || 'Panitia KKB x BIF',
      totalQty: qty,
      remainingQty: qty,
      category: 'Doorprize',
      icon: 'gift',
    });
  }

  return parsed;
}
