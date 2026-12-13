import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import {
  subscribeRoom,
  changeRoomGame,
  changeRoomSettings,
  setLobbyFlags,
  leaveRoom,
  isRoomExpired,
  toMillis
} from "../firebase/rooms.js";
import { subscribeMySecret } from "../firebase/secrets.js";
import { startPresenceMonitor } from "../firebase/presence.js";
import { updateUserProfile } from "../firebase/auth.js";
import games, { getGameById, getCapacityLabel, getDefaultSettings } from "../games/index.js";
import { showConfirmDialog, showGamePickerDialog, showChoiceDialog } from "../components/confirm-dialog.js";
import { subscribeFriendships, sendFriendRequest, sendRoomInvite, fetchProfile } from "../firebase/friends.js";
import { otherUid, presenceLabel } from "../app/friends.js";
import { serverNow } from "../firebase/clock.js";
import { createReactionsWidget } from "../components/reactions.js";
import { playTurnChime } from "../components/turn-popup.js";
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
  let friendships = [];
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
      getCapacityLabel,
      strict: latestRoom.status !== "lobby"
    });

    if (picked) await pickGame(picked);
  }

  function pickGame(game) {
    return changeRoomGame({ code, gameId: game.id, settings: getDefaultSettings(game) });
  }

  async function handleSuggest() {
    const picked = await showGamePickerDialog({
      games,
      currentGameId: latestRoom?.players?.[me]?.suggest,
      playerCount: (latestRoom?.playerOrder || []).length,
      getCapacityLabel,
      title: "Usulkan Game",
      strict: false
    });
    if (picked) await setLobbyFlags({ code, uid: me, flags: { suggest: picked.id } });
  }

  async function handleAddFriend(uid, player) {
    await sendFriendRequest(me, { uid, name: player?.name });
  }

  // Teman yang belum ada di room, dengan status online-nya.
  async function handleInviteFriend() {
    const inRoom = new Set(latestRoom?.playerOrder || []);
    const friends = friendships.filter((f) => f.status === "accepted" && !inRoom.has(otherUid(f, me)));
    const now = serverNow();
    const items = await Promise.all(
      friends.map(async (f) => {
        const uid = otherUid(f, me);
        const profile = await fetchProfile(uid).catch(() => null);
        return {
          value: f.id,
          icon: "📨",
          label: profile?.name || f.names?.[uid] || "Teman",
          hint: presenceLabel(toMillis(profile?.lastSeen), profile?.inRoom, now)
        };
      })
    );
    const picked = await showChoiceDialog({
      title: "Undang teman",
      items,
      emptyText: "Belum ada teman yang bisa diundang. Tambah teman di laman Teman atau dari kursi pemain."
    });
    if (picked) {
      await sendRoomInvite(picked, me, code);
      presenceToast.show(`Undangan terkirim ke ${items.find((i) => i.value === picked)?.label}.`);
    }
  }

  // Avatar yang dicolek bergoyang; jika sasarannya aku, HP bergetar dan bunyi kecil diputar.
  function showPoke(fromUid, targetUid) {
    const seat = body.querySelector(`[data-poke-uid="${CSS.escape(targetUid)}"]`);
    if (seat) {
      seat.classList.remove("lobby-seat--poked");
      void seat.offsetWidth;
      seat.classList.add("lobby-seat--poked");
    }
    if (targetUid !== me) return;
    if (appState.profile?.settings?.sound !== false) playTurnChime();
    if (typeof navigator.vibrate === "function") navigator.vibrate(80);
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

  const reactionsWidget = createReactionsWidget({ code, me, onPoke: showPoke });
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
    lobbyView = buildLobby({
      room,
      code,
      me,
      friendships,
      actions: {
        changeGame: handleChangeGame,
        leave: handleLeave,
        suggest: handleSuggest,
        pickGame,
        addFriend: handleAddFriend,
        inviteFriend: handleInviteFriend,
        poke: (uid) => reactionsWidget.poke(uid),
        setFlags: (flags) => setLobbyFlags({ code, uid: me, flags }),
        changeSettings: (settings) => changeRoomSettings({ code, settings })
      }
    });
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
    // Setelah tampilan digambar, agar animasi colek mengenai kursi yang baru.
    reactionsWidget.update(room);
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

  const unsubFriends = subscribeFriendships(
    me,
    (list) => {
      friendships = list;
      if (latestRoom && activeMode === "lobby") renderLobby(latestRoom);
    },
    (err) => console.error("Gagal memuat teman:", err)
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
    unsubFriends();
    unsubSecret();
  };
}
