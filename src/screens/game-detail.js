import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { createRoom } from "../firebase/rooms.js";
import { getGameById, getCapacityLabel, getDefaultSettings } from "../games/index.js";
import { withTimeout, CONNECT_TIMEOUT_MS, CONNECT_TIMEOUT_MESSAGE } from "../app/with-timeout.js";

function formatSettingOption(setting, opt) {
  if (opt && typeof opt === "object" && "label" in opt) {
    return { value: String(opt.value), label: opt.label, raw: opt.value };
  }
  if (setting.key === "turnSeconds") {
    return {
      value: String(opt),
      label: Number(opt) === 0 ? "Mati" : `${opt} detik`,
      raw: Number(opt)
    };
  }
  return { value: String(opt), label: String(opt), raw: opt };
}

export default function renderGameDetailScreen(container, { params, navigate }) {
  const game = getGameById(params.gameId);

  if (!game) {
    const page = el(
      "main",
      { className: "shell-page" },
      createTopbar({ navigate, showBack: true, backTo: "/games" }),
      el(
        "section",
        { className: "shell-card stack" },
        el("h1", { text: "Game tidak ditemukan" }),
        el("p", { className: "muted", text: "Game yang kamu buka tidak ada di daftar." }),
        el("div", { className: "row" },
          el("button", {
            className: "btn btn-primary",
            type: "button",
            text: "Kembali ke Pilih Game",
            on: { click: () => navigate("/games") }
          })
        )
      )
    );
    container.appendChild(page);
    return;
  }

  const selectedSettings = getDefaultSettings(game);
  const statusBox = el("div", { className: "alert" });
  statusBox.hidden = true;

  const settingsFields = (game.settings || []).map((setting) => {
    const options = (setting.options || []).map((opt) => formatSettingOption(setting, opt));
    const select = el(
      "select",
      { className: "select", id: `setting-${setting.key}` },
      ...options.map((opt) =>
        el("option", { text: opt.label, attrs: { value: opt.value } })
      )
    );
    select.value = String(selectedSettings[setting.key]);
    select.addEventListener("change", () => {
      const matched = options.find((opt) => opt.value === select.value);
      selectedSettings[setting.key] = matched ? matched.raw : select.value;
    });

    return el(
      "div",
      { className: "field" },
      el("label", {
        className: "field-label",
        text: setting.label,
        attrs: { for: `setting-${setting.key}` }
      }),
      select
    );
  });

  const howToList = el(
    "ol",
    { className: "stack" },
    ...(game.howToPlay || []).map((step) => el("li", { text: step }))
  );

  const createRoomBtn = el("button", {
    className: "btn btn-primary btn-full",
    type: "button",
    text: "Buat Room",
    on: {
      click: async () => {
        statusBox.hidden = true;
        createRoomBtn.disabled = true;
        createRoomBtn.textContent = "Membuat room…";
        try {
          const code = await withTimeout(createRoom({
            uid: appState.user.uid,
            displayName: appState.profile?.displayName || appState.user.displayName || "Pemain",
            avatar: appState.profile?.avatar,
            gameId: game.id,
            settings: { ...selectedSettings }
          }), CONNECT_TIMEOUT_MS);
          if (appState.profile) appState.profile.activeRoom = code;
          navigate(`/room/${code}`);
        } catch (err) {
          console.error("Gagal membuat room:", err);
          statusBox.textContent =
            err?.code === "timeout" ? CONNECT_TIMEOUT_MESSAGE : err?.message || "Gagal membuat room. Coba lagi.";
          statusBox.className = "alert alert--error";
          statusBox.hidden = false;
          createRoomBtn.disabled = false;
          createRoomBtn.textContent = "Buat Room";
        }
      }
    }
  });

  // Main sendiri (SPEC 3.10): tanpa room, hanya pengaturan yang disebut game.solo.settings dipakai.
  const soloBlock = game.solo
    ? el(
        "div",
        { className: "stack" },
        el("button", {
          className: "btn btn-secondary btn-full",
          type: "button",
          text: "Main sendiri",
          on: {
            click: () => {
              appState.soloSettings = { gameId: game.id, values: { ...selectedSettings } };
              navigate(`/solo/${game.id}`);
            }
          }
        }),
        el("p", {
          className: "muted",
          text: `Main sendiri tanpa teman: kejar rekor ${game.solo.unit} tersedikit.`
        })
      )
    : null;
  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, showBack: true, backTo: "/games" }),
    el(
      "section",
      { className: "shell-card stack" },
      el(
        "div",
        { className: "row" },
        el("span", { className: "game-card__icon", text: game.icon || "🎮", attrs: { "aria-hidden": "true" } }),
        el(
          "div",
          { className: "stack" },
          el("h1", { text: game.name }),
          el("span", { className: "badge badge--accent", text: getCapacityLabel(game) })
        )
      ),
      el("p", { className: "muted", text: game.description }),
      el("h2", { text: "Cara Bermain" }),
      howToList,
      settingsFields.length > 0 ? el("h2", { text: "Pengaturan Game" }) : null,
      ...settingsFields,
      statusBox,
      createRoomBtn,
      soloBlock
    )
  );

  container.appendChild(page);
}
