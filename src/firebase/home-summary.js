import { fetchRecentMatches } from "./matches.js";
import { computeSummary } from "../app/history-stats.js";

// Ringkasan menang/kalah/seri untuk Beranda karakter. Disimpan sementara agar bolak-balik
// ke Beranda tidak membaca ulang hingga 200 dokumen setiap kali (kuota gratis 50.000 baca/hari).
const CACHE_MS = 5 * 60 * 1000;
let cache = null;

export function cachedHomeSummary(uid) {
  return cache && cache.uid === uid ? cache.summary : null;
}

// Dipanggil saat ronde selesai agar Beranda memuat angka terbaru.
export function invalidateHomeSummary() {
  cache = null;
}

export async function loadHomeSummary(uid) {
  if (cache && cache.uid === uid && Date.now() - cache.at < CACHE_MS) return cache.summary;
  const matches = await fetchRecentMatches({ uid });
  const summary = computeSummary(matches, uid);
  cache = { uid, at: Date.now(), summary };
  return summary;
}
