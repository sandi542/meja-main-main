// Penggambar adegan avatar hasil (docs/SPEC.md 6.7). Adegan dipilih dari registry di
// result-scenes/index.js; gerakannya murni CSS dan berhenti di pose akhir.
import { el } from "../app/dom.js";
import { createAvatar } from "./avatar.js";
import { SCENES } from "./result-scenes/index.js";
import { sceneOutcome, pickScene, arrangeActors, coopLevel } from "../app/result-scene.js";

function actorBody({ uid, player, size, cast }) {
  const body = el("div", { className: "result-actor__body" });
  const swaps = Object.prototype.hasOwnProperty.call(cast, "thenFace");
  body.appendChild(
    createAvatar({
      avatar: player.avatar,
      uid,
      size,
      face: cast.face,
      prop: cast.prop,
      className: swaps ? "result-actor__swap-from" : ""
    })
  );
  // Ekspresi berganti di tengah adegan (mis. "semangat" lalu tersenyum): dua avatar ditumpuk
  // dan ditukar dengan CSS.
  if (swaps) {
    body.appendChild(
      createAvatar({
        avatar: player.avatar,
        uid,
        size,
        face: cast.thenFace || undefined,
        className: "result-actor__swap-to"
      })
    );
  }
  return body;
}

/**
 * Buat panggung adegan untuk hasil ronde, atau null jika hasil ini tidak punya adegan.
 * @param {object} room  dokumen room (players, playerOrder, round.number, round.result)
 * @param {object} game  modul game (dipakai `kind`)
 */
export function createResultScene({ room, game, scenes = SCENES }) {
  const result = room?.round?.result;
  const outcome = sceneOutcome(result, game?.kind);
  const scene = pickScene(scenes, outcome, room?.round?.number);
  if (!scene) return null;

  const players = room.players || {};
  const actors = arrangeActors({
    playerOrder: room.playerOrder,
    players,
    outcome,
    winnerUids: result.winnerUids
  });
  if (actors.length === 0) return null;

  const level = outcome === "coop" ? coopLevel(result.coopScore) : 0;
  const size = actors.length <= 2 ? 96 : 72;
  const classes = ["result-scene", `result-scene--${scene.id}`];
  if (actors.length === 2) classes.push("result-scene--duo");

  // Hasil sudah diumumkan dengan teks di kotak hasil; adegan hanya hiasan.
  const stage = el("div", {
    className: classes.join(" "),
    attrs: { "aria-hidden": "true", "data-level": level || undefined }
  });
  stage.style.setProperty("--actor-size", `${size}px`);

  actors.forEach((actor, index) => {
    const player = players[actor.uid] || {};
    const cast = scene.cast({ role: actor.role, level, index, count: actors.length }) || {};
    const actorEl = el(
      "div",
      { className: `result-actor result-actor--${actor.role}` },
      actorBody({ uid: actor.uid, player, size, cast }),
      el("span", { className: "result-actor__name", text: player.name || "Pemain" })
    );
    actorEl.style.setProperty("--i", String(index));
    stage.appendChild(actorEl);
  });

  return stage;
}
