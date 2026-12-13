// Lawan komputer untuk Main sendiri (docs/SPEC.md 3.10). Komputer memilih acak dari seed dan
// mengunci pilihannya dengan pola commit-reveal yang sama; ia tidak melihat pilihan pemain.
import { createRng } from "../../app/rng.js";
import { CHOICES, commitHash } from "./logic.js";

export function getBotAction(state, botUid, { seed = "bot" } = {}) {
  if (state.phase !== "choose" || state.ready?.[botUid]) return null;
  const rng = createRng(seed);
  const choice = rng.pick(CHOICES);
  const nonce = `bot-${rng.int(0, 1e9)}`;
  return {
    action: { type: "commit", hash: commitHash(choice, nonce) },
    secret: { choice, nonce } // dibuka lewat respond() setelah kedua pihak mengunci
  };
}
