import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import {
  subscribeRoom,
  changeRoomGame,
  leaveRoom,
  isRoomExpired
} from "../firebase/rooms.js";
import { subscribeMySecret } from "../firebase/secrets.js";
import { startPresenceMonitor } from "../firebase/presence.js";
import { updateUserProfile } from "../firebase/auth.js";
import games, { getGameById, getCapacityLabel, getDefaultSettings } from "../games/index.js";
import { showConfirmDialog, showGamePickerDialog } from "../components/confirm-dialog.js";
import { createReactionsWidget } from "../components/reactions.js";
import { createPresenceToast } from "../components/presence-toast.js";
import { createPlayController } from "./room-play.js";
import { buildLobby } from "./room-lobby.js";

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
  let lobbyView = null;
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
    lobbyView?.destroy();
    lobbyView = buildLobby({ room, code, me, onChangeGame: handleChangeGame, onLeave: handleLeave });
    body.replaceChildren(...lobbyView.nodes);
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
    onPresenceChange(names, entries) {
      disconnectedNames = names;
      presenceToast.updateDisconnected(entries || []);
      if (latestRoom && activeMode === "playing") {
        renderCurrent();
      }
    }
  });

  return () => {
    lobbyView?.destroy();
    stopPresence();
    reactionsWidget.destroy();
    presenceToast.destroy();
    playController.unmount();
    unsubRoom();
    unsubSecret();
  };
}
