import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import {
  subscribeRoom,
  startRound,
  leaveRoom,
  isRoomExpired,
  MAX_ROOM_PLAYERS
} from "../firebase/rooms.js";
import { updateUserProfile } from "../firebase/auth.js";
import { getGameById, getCapacityLabel } from "../games/index.js";

function buildInviteLink(code) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = `?room=${encodeURIComponent(code)}`;
  return url.toString();
}

export default function renderRoomScreen(container, { params, navigate }) {
  const code = (params.code || "").toUpperCase();
  const me = appState.user?.uid;

  const page = el("main", { className: "shell-page" });
  const body = el("div", { className: "stack" },
    el("section", { className: "shell-card" }, el("p", { className: "muted", text: "Memuat room…" }))
  );

  page.append(body);
  container.appendChild(page);

  let copyFeedbackTimer = null;

  function renderMissing(message) {
    body.replaceChildren(
      createTopbar({ navigate, showBack: true, backTo: "/home" }),
      el(
        "section",
        { className: "shell-card stack" },
        el("h1", { text: `Room ${code}` }),
        el("p", { className: "muted", text: message }),
        el("div", { className: "row" },
          el("button", {
            className: "btn btn-primary",
            type: "button",
            text: "Kembali ke Beranda",
            on: { click: () => navigate("/home") }
          })
        )
      )
    );
  }

  function renderLobby(room) {
    const game = getGameById(room.gameId);
    const order = room.playerOrder || [];
    const players = room.players || {};
    const canStart = Boolean(
      game && order.length >= game.minPlayers && order.length <= game.maxPlayers
    );

    const feedback = el("span", { className: "field-hint" });

    async function copyText(text, label) {
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = `${label} disalin!`;
        clearTimeout(copyFeedbackTimer);
        copyFeedbackTimer = setTimeout(() => {
          feedback.textContent = "";
        }, 2000);
      } catch {
        feedback.textContent = `Salin manual: ${text}`;
      }
    }

    const slots = [];
    for (let i = 0; i < MAX_ROOM_PLAYERS; i += 1) {
      const uid = order[i];
      if (uid && players[uid]) {
        const p = players[uid];
        slots.push(
          el(
            "li",
            { className: "room-player" },
            el("span", {
              className: "room-player__dot",
              attrs: { style: `background:${p.color || "#ff6b4a"}` }
            }),
            el("span", { className: "room-player__name", text: p.name || "Pemain" }),
            uid === me ? el("span", { className: "badge", text: "Kamu" }) : null,
            uid === room.hostUid ? el("span", { className: "badge badge--accent", text: "Host" }) : null
          )
        );
      } else {
        slots.push(
          el(
            "li",
            { className: "room-player room-player--empty" },
            el("span", { className: "muted", text: `Slot ${i + 1} — Menunggu pemain…` })
          )
        );
      }
    }

    const startBtn = el("button", {
      className: "btn btn-primary btn-full",
      type: "button",
      text: "Mulai Bermain",
      on: {
        click: async () => {
          if (!game) return;
          startBtn.disabled = true;
          try {
            await startRound({ code, game });
          } catch (err) {
            feedback.textContent = err?.message || "Gagal memulai ronde.";
            startBtn.disabled = false;
          }
        }
      }
    });
    startBtn.disabled = !canStart;

    const leaveBtn = el("button", {
      className: "btn btn-danger",
      type: "button",
      text: "Keluar Room",
      on: {
        click: async () => {
          leaveBtn.disabled = true;
          await leaveRoom({ code, uid: me });
          if (appState.profile) appState.profile.activeRoom = null;
          navigate("/home");
        }
      }
    });

    body.replaceChildren(
      el(
        "header",
        { className: "shell-topbar" },
        el("div", { className: "shell-brand", text: `🎲 Room ${code}` }),
        el("div", { className: "row" }, leaveBtn)
      ),
      el(
        "section",
        { className: "shell-card stack" },
        el("span", { className: "field-hint", text: "Bagikan kode atau link ini ke temanmu:" }),
        el("div", { className: "room-code-big", text: code }),
        el(
          "div",
          { className: "row" },
          el("button", {
            className: "btn btn-secondary",
            type: "button",
            text: "Salin Kode",
            on: { click: () => copyText(code, "Kode room") }
          }),
          el("button", {
            className: "btn",
            type: "button",
            text: "Salin Link",
            on: { click: () => copyText(buildInviteLink(code), "Link undangan") }
          })
        ),
        feedback
      ),
      el(
        "section",
        { className: "shell-card stack" },
        el("h2", { text: game ? `${game.icon || "🎮"} ${game.name}` : `Game: ${room.gameId}` }),
        game ? el("span", { className: "badge badge--accent", text: getCapacityLabel(game) }) : null,
        el("h3", { text: `Pemain (${order.length}/${MAX_ROOM_PLAYERS})` }),
        el("ul", { className: "room-player-list" }, ...slots),
        !canStart && game
          ? el("p", {
              className: "field-hint",
              text: `Butuh ${game.minPlayers === game.maxPlayers ? game.minPlayers : `${game.minPlayers}–${game.maxPlayers}`} pemain untuk mulai.`
            })
          : null,
        startBtn
      )
    );
  }

  const unsubscribe = subscribeRoom(
    code,
    (room) => {
      if (!room || isRoomExpired(room)) {
        if (appState.profile?.activeRoom === code) {
          appState.profile.activeRoom = null;
          updateUserProfile(me, { activeRoom: null }).catch(() => {});
        }
        renderMissing("Room ini sudah tidak aktif atau kedaluwarsa.");
        return;
      }

      if (!(room.playerOrder || []).includes(me)) {
        if (appState.profile?.activeRoom === code) {
          appState.profile.activeRoom = null;
          updateUserProfile(me, { activeRoom: null }).catch(() => {});
        }
        renderMissing("Kamu tidak lagi terdaftar di room ini.");
        return;
      }

      renderLobby(room);
    },
    (err) => {
      console.error("Gagal mendengarkan room:", err);
      renderMissing("Tidak dapat terhubung ke room. Periksa koneksi atau emulator.");
    }
  );

  return () => {
    clearTimeout(copyFeedbackTimer);
    unsubscribe();
  };
}
