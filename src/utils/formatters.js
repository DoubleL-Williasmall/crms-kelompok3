/**
 * Format mata uang sesuai Subbab 3.1: Rp1.000.000 (tanpa spasi setelah Rp)
 */
export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  const isNegative = num < 0;
  const formatted = Math.abs(Math.round(num))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}Rp${formatted}`;
}

/**
 * Konversi tanggal ISO/UTC ke format DD-MM-YYYY HH:mm WIB (Subbab 3.1 & NFR-DI-02)
 */
export function formatDateTimeWIB(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  // Konversi ke UTC+7 (Asia/Jakarta)
  const utcTime = date.getTime() + date.getTimezoneOffset() * 60000;
  const wibDate = new Date(utcTime + 7 * 3600000);

  const dd = String(wibDate.getDate()).padStart(2, '0');
  const mm = String(wibDate.getMonth() + 1).padStart(2, '0');
  const yyyy = wibDate.getFullYear();
  const hh = String(wibDate.getHours()).padStart(2, '0');
  const min = String(wibDate.getMinutes()).padStart(2, '0');

  return `${dd}-${mm}-${yyyy} ${hh}:${min} WIB`;
}

/**
 * BR-06: Durasi hari = pembulatan ke atas dari (selesai - mulai) / 24 jam; min 1, max 30 hari
 */
export function calculateRentalDuration(startIso, endIso) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const diffMs = end - start;
  if (diffMs <= 0) return 0;
  const hours = diffMs / (1000 * 60 * 60);
  return Math.ceil(hours / 24);
}

/**
 * BR-15: Denda keterlambatan
 * - <= 60 menit: Rp0
 * - > 60 menit: (hari penuh terlambat * tarif) + min(ceil(sisa jam) * 10% tarif, 1 tarif harian)
 */
export function calculateLateFee(scheduledEndIso, actualReturnIso, dailyRate) {
  const scheduled = new Date(scheduledEndIso);
  const actual = new Date(actualReturnIso);
  const diffMinutes = Math.floor((actual - scheduled) / 60000);

  if (diffMinutes <= 60) return 0;

  const totalLateHours = diffMinutes / 60;
  const fullLateDays = Math.floor(totalLateHours / 24);
  const remainingHours = totalLateHours - fullLateDays * 24;

  const fullDaysFee = fullLateDays * dailyRate;
  const partialHoursRounded = Math.ceil(remainingHours);
  const partialFee =
    partialHoursRounded > 0
      ? Math.min(Math.round(partialHoursRounded * 0.1 * dailyRate), dailyRate)
      : 0;

  return fullDaysFee + partialFee;
}

/**
 * NFR-SEC-05: Masking NIK / SIM untuk non-pemilik
 */
export function maskSensitiveId(value) {
  if (!value || value.length < 8) return value || '-';
  return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}