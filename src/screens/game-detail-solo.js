import { el } from "../app/dom.js";
import { appState } from "../app/state.js";
import { isBotMode } from "../app/solo-records.js";

// Bagian "Main sendiri" di layar Detail game (docs/SPEC.md 3.5, 3.10): tombol, pilihan tingkat
// komputer (jika ada), dan penjelasan singkat. Mengembalikan null untuk game tanpa mode sendiri.
export function buildSoloBlock({ game, selectedSettings, navigate }) {
  if (!game.solo) return null;
  const bot = isBotMode(game);
  const levels = game.solo.levels || [];
  const previous = appState.soloSettings?.gameId === game.id ? appState.soloSettings.values?.level : null;
  let level = levels.some((l) => l.value === previous) ? previous : levels[0]?.value;

  let levelField = null;
  if (levels.length > 0) {
    const select = el(
      "select",
      { className: "select", id: "solo-level" },
      ...levels.map((l) => el("option", { text: l.label, attrs: { value: l.value } }))
    );
    select.value = level;
    select.addEventListener("change", () => {
      level = select.value;
    });
    levelField = el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Tingkat komputer", attrs: { for: "solo-level" } }),
      select
    );
  }

  const hint = bot
    ? "Tidak ada teman? Lawan komputer. Giliran pertama bergantian setiap ronde."
    : `Main sendiri tanpa teman: kejar rekor ${game.solo.unit} tersedikit.`;

  return el(
    "div",
    { className: "stack" },
    el("h2", { text: "Main Sendiri" }),
    levelField,
    el("button", {
      className: "btn btn-secondary btn-full",
      type: "button",
      text: bot ? "Lawan komputer" : "Main sendiri",
      on: {
        click: () => {
          appState.soloSettings = { gameId: game.id, values: { ...selectedSettings, level } };
          navigate(`/solo/${game.id}`);
        }
      }
    }),
    el("p", { className: "muted", text: hint })
  );
}
