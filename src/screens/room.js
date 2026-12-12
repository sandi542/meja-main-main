import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import {
  subscribeRoom,
  startRound,
  changeRoomGame,
  leaveRoom,
  isRoomExpired,
  MAX_ROOM_PLAYERS
} from "../firebase/rooms.js";
import { subscribeMySecret } from "../firebase/secrets.js";
import { startPresenceMonitor } from "../firebase/presence.js";
import { updateUserProfile } from "../firebase/auth.js";
import games, { getGameById, getCapacityLabel, getDefaultSettings } from "../games/index.js";
import { showConfirmDialog, showGamePickerDialog } from "../components/confirm-dialog.js";
import { createReactionsWidget } from "../components/reactions.js";
import { createPresenceToast } from "../components/presence-toast.js";
import { createPlayController } from "./room-play.js";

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
  const body = el(
    "div",
    { className: "stack" },
    el("section", { className: "shell-card" }, el("p", { className: "muted", text: "Memuat room…" }))
  );

  page.append(body);
  container.appendChild(page);

  let latestRoom = null;
  let mySecret = null;
  let disconnectedNames = [];
  let copyFeedbackTimer = null;
  let activeMode = null;

  async function handleChangeGame() {
    if (!latestRoom) return;
    const isOngoing =
      latestRoom.status === "playing" && latestRoom.round && !latestRoom.round.result;

    if (isOngoing) {
      const ok = await showConfirmDialog({
        title: "Ganti game?",
        message: "Ronde ini akan dibatalkan. Lanjut?",
        confirmLabel: "Ya, ganti game",
        cancelLabel: "Batal",
        danger: true
      });
      if (!ok) return;
    }

    const picked = await showGamePickerDialog({
      games,
      currentGameId: latestRoom.gameId,
      playerCount: (latestRoom.playerOrder || []).length,
      getCapacityLabel
    });

    if (picked) {
      await changeRoomGame({
        code,
        gameId: picked.id,
        settings: getDefaultSettings(picked)
      });
    }
  }

  async function handleLeave() {
    const isOngoing =
      latestRoom?.status === "playing" && latestRoom.round && !latestRoom.round.result;

    if (isOngoing) {
      const ok = await showConfirmDialog({
        title: "Keluar dari room?",
        message: "Ronde yang sedang berjalan akan dibatalkan. Lanjut keluar?",
        confirmLabel: "Keluar",
        cancelLabel: "Batal",
        danger: true
      });
      if (!ok) return;
    }

    await leaveRoom({ code, uid: me });
    if (appState.profile) appState.profile.activeRoom = null;
    navigate("/home");
  }

  const playController = createPlayController({
    code,
    me,
    onRequestChangeGame: handleChangeGame,
    onRequestLeave: handleLeave
  });

  const reactionsWidget = createReactionsWidget({ code, me });
  page.appendChild(reactionsWidget.root);

  const presenceToast = createPresenceToast();
  page.appendChild(presenceToast.root);

  function renderMissing(message) {
    activeMode = "missing";
    playController.unmount();
    body.replaceChildren(
      createTopbar({ navigate, showBack: true, backTo: "/home" }),
      el(
        "section",
        { className: "shell-card stack" },
        el("h1", { text: `Room ${code}` }),
        el("p", { className: "muted", text: message }),
        el(
          "div",
          { className: "row" },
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
    activeMode = "lobby";
    playController.unmount();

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
            const started = await startRound({ code, game });
            if (!started) startBtn.disabled = false;
          } catch (err) {
            feedback.textContent = err?.message || "Gagal memulai ronde.";
            startBtn.disabled = false;
          }
        }
      }
    });
    startBtn.disabled = !canStart;

    body.replaceChildren(
      el(
        "header",
        { className: "shell-topbar" },
        el("div", { className: "shell-brand", text: `🎲 Room ${code}` }),
        el(
          "div",
          { className: "row" },
          el("button", {
            className: "btn btn-secondary",
            type: "button",
            text: "Ganti game",
            on: { click: handleChangeGame }
          }),
          el("button", {
            className: "btn btn-danger",
            type: "button",
            text: "Keluar Room",
            on: { click: handleLeave }
          })
        )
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

  function renderCurrent() {
    const room = latestRoom;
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

    reactionsWidget.update(room);
    presenceToast.updateRoom(room, me);

    const game = getGameById(room.gameId);
    if (room.status === "playing" && room.round && game) {
      if (activeMode !== "playing") {
        activeMode = "playing";
        body.replaceChildren(playController.root);
      }
      playController.update({ room, game, mySecret, disconnectedNames });
    } else {
      renderLobby(room);
    }
  }

  const unsubRoom = subscribeRoom(
    code,
    (room) => {
      latestRoom = room;
      renderCurrent();
    },
    (err) => {
      console.error("Gagal mendengarkan room:", err);
      renderMissing("Tidak dapat terhubung ke room. Periksa koneksi atau emulator.");
    }
  );

  const unsubSecret = subscribeMySecret(code, me, (secret) => {
    mySecret = secret;
    if (latestRoom && activeMode === "playing") {
      renderCurrent();
    }
  });

  const stopPresence = startPresenceMonitor({
    code,
    uid: me,
    getRoom: () => latestRoom,
    onPresenceChange(names) {
      disconnectedNames = names;
      presenceToast.updateDisconnected(names);
      if (latestRoom && activeMode === "playing") {
        renderCurrent();
      }
    }
  });

  return () => {
    clearTimeout(copyFeedbackTimer);
    stopPresence();
    reactionsWidget.destroy();
    presenceToast.destroy();
    playController.unmount();
    unsubRoom();
    unsubSecret();
  };
}
