// Kunci pengirim jawaban otomatis (pola penjawab / commit-reveal, SPEC 9).
// State ikut masuk kunci: jawaban yang sama persis (mis. "Lebih tinggi" dua kali dalam satu
// ronde) tetap harus terkirim untuk tebakan yang berbeda.
export function makeResponseKey(gameId, roundNumber, action, state) {
  return `${gameId}:${roundNumber}:${JSON.stringify(action)}:${JSON.stringify(state)}`;
}
