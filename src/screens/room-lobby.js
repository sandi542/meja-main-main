import { el } from "../app/dom.js";
import { createPlayerAvatar } from "../components/avatar.js";
import { MAX_ROOM_PLAYERS } from "../firebase/rooms.js";
import { startRound } from "../firebase/rounds.js";
import { getGameById, getCapacityLabel } from "../games/index.js";
import { formatSettingOption } from "./game-detail.js";
import { pairId, friendStatus } from "../app/friends.js";

const FRIEND_LABELS = { sent: "⏳ Diminta", friend: "🤝 Teman" };

function buildInviteLink(code) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = `?room=${encodeURIComponent(code)}`;
  return url.toString();
}

function capacityText(game) {
  return game.minPlayers === game.maxPlayers ? `${game.minPlayers}` : `${game.minPlayers}–${game.maxPlayers}`;
}

// Satu kursi di panggung lobby: avatar (tekan untuk mencolek), nama, tanda siap, dan usulan game.
function buildSeat({ uid, player, me, hostUid, onPoke, friendship, onAddFriend }) {
  const suggested = getGameById(player.suggest);
  const avatar = createPlayerAvatar({ player, uid, size: 64 });
  const name = player.name || "Pemain";
  const face =
    uid === me
      ? el("span", { className: "lobby-seat__face" }, avatar)
      : el(
          "button",
          {
            className: "lobby-seat__face lobby-seat__face--poke",
            type: "button",
            attrs: { "aria-label": `Colek ${name}`, title: `Colek ${name}` },
            on: { click: () => onPoke(uid) }
          },
          avatar
        );

  return el(
    "li",
    { className: `lobby-seat${player.ready ? " lobby-seat--ready" : ""}`, attrs: { "data-poke-uid": uid } },
    suggested
      ? el("span", {
          className: "lobby-seat__bubble",
          text: suggested.icon || "🎮",
          attrs: { title: `Usul: ${suggested.name}` }
        })
      : null,
    face,
    el("span", { className: "lobby-seat__name", text: name }),
    el(
      "span",
      { className: "lobby-seat__tags" },
      uid === me ? el("span", { className: "badge", text: "Kamu" }) : null,
      uid === hostUid ? el("span", { className: "badge badge--accent", text: "Host" }) : null
    ),
    el("span", { className: "lobby-seat__ready", text: player.ready ? "✅ Siap" : "⏳ Belum siap" }),
    uid === me ? null : buildFriendTag(friendStatus(friendship, me), () => onAddFriend(uid, player))
  );
}

// Tambah teman dari room: tombol untuk yang belum berteman, label untuk sisanya.
function buildFriendTag(status, onAdd) {
  if (FRIEND_LABELS[status]) return el("span", { className: "lobby-seat__friend", text: FRIEND_LABELS[status] });
  return el("button", {
    className: "btn btn-ghost lobby-seat__add",
    type: "button",
    text: status === "received" ? "➕ Terima" : "➕ Teman",
    on: { click: onAdd }
  });
}

function buildSettings(game, settings, onChange) {
  return (game.settings || []).map((setting) => {
    const options = (setting.options || []).map((opt) => formatSettingOption(setting, opt));
    const select = el(
      "select",
      { className: "select", id: `lobby-setting-${setting.key}` },
      ...options.map((opt) => el("option", { text: opt.label, attrs: { value: opt.value } }))
    );
    select.value = String(settings[setting.key] ?? setting.default);
    select.addEventListener("change", () => {
      const matched = options.find((opt) => opt.value === select.value);
      onChange({ ...settings, [setting.key]: matched ? matched.raw : select.value });
    });
    return el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: setting.label, attrs: { for: `lobby-setting-${setting.key}` } }),
      select
    );
  });
}

// Usulan pemain lain yang belum dipilih, masing-masing dengan tombol Pilih.
function buildSuggestions({ order, players, game, onPickGame }) {
  return order
    .map((uid) => ({ uid, suggested: getGameById(players[uid]?.suggest) }))
    .filter(({ suggested }) => suggested && suggested.id !== game?.id)
    .map(({ uid, suggested }) =>
      el(
        "div",
        { className: "lobby-suggestion" },
        el("span", {
          className: "lobby-suggestion__text",
          text: `💡 ${players[uid].name || "Pemain"} mengusulkan ${suggested.icon || "🎮"} ${suggested.name}`
        }),
        el("button", {
          className: "btn btn-secondary",
          type: "button",
          text: "Pilih",
          on: { click: () => onPickGame(suggested) }
        })
      )
    );
}

// Ruang tunggu (lobi): kode room, panggung avatar, pilihan game, siap, dan tombol mulai.
export function buildLobby({ room, code, me, actions, friendships = [] }) {
  let copyFeedbackTimer = null;

  const game = getGameById(room.gameId);
  const order = room.playerOrder || [];
  const players = room.players || {};
  const settings = room.settings || {};
  const canStart = Boolean(game && order.length >= game.minPlayers && order.length <= game.maxPlayers);
  const readyCount = order.filter((uid) => players[uid]?.ready).length;
  const iAmReady = Boolean(players[me]?.ready);

  const feedback = el("span", { className: "field-hint", attrs: { "aria-live": "polite" } });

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

  async function run(task, failMessage) {
    try {
      await task();
    } catch (err) {
      console.error(failMessage, err);
      feedback.textContent = err?.message || failMessage;
    }
  }

  const seats = [];
  for (let i = 0; i < MAX_ROOM_PLAYERS; i += 1) {
    const uid = order[i];
    seats.push(
      uid && players[uid]
        ? buildSeat({
            uid,
            player: players[uid],
            me,
            hostUid: room.hostUid,
            onPoke: actions.poke,
            friendship: friendships.find((f) => f.id === pairId(me, uid)),
            onAddFriend: (uid, player) => run(() => actions.addFriend(uid, player), "Gagal menambah teman.")
          })
        : el("li", { className: "lobby-seat lobby-seat--empty" }, el("span", { className: "muted", text: "Menunggu…" }))
    );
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

  const readyBtn = el("button", {
    className: iAmReady ? "btn btn-ghost btn-full" : "btn btn-accent btn-full",
    type: "button",
    text: iAmReady ? "Batal siap" : "✋ Aku siap!",
    on: { click: () => run(() => actions.setFlags({ ready: !iAmReady }), "Gagal mengubah tanda siap.") }
  });

  let startHint = null;
  if (!game) startHint = "Pilih game dulu untuk mulai.";
  else if (!canStart) startHint = `Butuh ${capacityText(game)} pemain untuk mulai.`;
  else startHint = readyCount === order.length ? "Semua siap! Ayo mulai." : `${readyCount}/${order.length} pemain siap.`;

  const gameCard = el(
    "section",
    { className: "shell-card stack" },
    game
      ? el("h2", { text: `${game.icon || "🎮"} ${game.name}` })
      : el("h2", { text: "🎲 Belum ada game" }),
    game
      ? el("div", {}, el("span", { className: "badge badge--accent", text: getCapacityLabel(game) }))
      : el("p", { className: "muted", text: "Pilih game sekarang, atau usulkan game dan biarkan teman yang memilih." }),
    ...(game
      ? buildSettings(game, settings, (next) => run(() => actions.changeSettings(next), "Gagal menyimpan pengaturan."))
      : []),
    el(
      "div",
      { className: "row" },
      el("button", {
        className: "btn btn-secondary",
        type: "button",
        text: game ? "Ganti game" : "Pilih game",
        on: { click: actions.changeGame }
      }),
      el("button", {
        className: "btn",
        type: "button",
        text: "💡 Usul game",
        on: { click: actions.suggest }
      })
    ),
    ...buildSuggestions({ order, players, game, onPickGame: actions.pickGame })
  );

  const nodes = [
    el(
      "header",
      { className: "shell-topbar" },
      el("div", { className: "shell-brand", text: `🎲 Room ${code}` }),
      el("button", { className: "btn btn-danger", type: "button", text: "Keluar Room", on: { click: actions.leave } })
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
        }),
        el("button", {
          className: "btn btn-accent",
          type: "button",
          text: "📨 Undang teman",
          on: { click: () => run(actions.inviteFriend, "Gagal mengundang teman.") }
        })
      ),
      feedback
    ),
    el(
      "section",
      { className: "shell-card stack" },
      el("h3", { text: `Pemain (${order.length}/${MAX_ROOM_PLAYERS})` }),
      el("ul", { className: "lobby-stage" }, ...seats),
      order.length > 1 ? el("p", { className: "field-hint", text: "Tekan avatar teman untuk mencolek 👉" }) : null
    ),
    gameCard,
    el(
      "section",
      { className: "shell-card stack" },
      readyBtn,
      el("p", { className: "field-hint", text: startHint }),
      startBtn
    )
  ];

  return {
    nodes,
    destroy() {
      clearTimeout(copyFeedbackTimer);
    }
  };
}
