// Warna pemain. Nilai dari data room tidak dipercaya: hanya warna dalam daftar ini yang dipasang.
export const PLAYER_COLORS = ["#ff6b4a", "#38bdf8", "#22c55e", "#a855f7", "#f59e0b"];

export function safeColor(color) {
  return PLAYER_COLORS.includes(color) ? color : PLAYER_COLORS[0];
}
