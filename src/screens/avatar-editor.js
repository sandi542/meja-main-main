import "../styles/avatar-editor.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { normalizeAvatar, randomAvatar, selectableFaces } from "../app/avatar.js";
import { withTimeout } from "../app/with-timeout.js";
import { createAvatar } from "../components/avatar.js";
import { saveAvatar } from "../firebase/avatar.js";
import parts from "../data/avatar/parts.json";

const SAVE_TIMEOUT_MS = 10000;

// Tab kategori, urut sesuai SPEC 3.4.
const CATEGORIES = [
  { key: "color", label: "Warna" },
  { key: "face", label: "Ekspresi" },
  { key: "hat", label: "Topi" },
  { key: "eyes", label: "Kacamata" },
  { key: "neck", label: "Leher" },
  { key: "cheek", label: "Pipi" },
  { key: "back", label: "Punggung" }
];

function optionsFor(key) {
  if (key === "color") return parts.colors;
  if (key === "face") return selectableFaces(parts);
  return [{ id: null, label: "Tanpa" }, ...(parts[key] || [])];
}

export default function renderAvatarEditorScreen(container, { navigate }) {
  const uid = appState.user?.uid || "";
  const saved = normalizeAvatar(appState.profile?.avatar, uid);
  let draft = { ...saved };
  let activeCategory = "color";

  const previewSlot = el("div", { className: "avatar-editor__preview" });
  const tabs = el("div", {
    className: "avatar-editor__tabs",
    attrs: { role: "tablist", "aria-label": "Bagian avatar" }
  });
  const panel = el("div", {
    className: "avatar-editor__options",
    attrs: { role: "tabpanel", "aria-live": "polite" }
  });
  const statusBox = el("div", { className: "alert" });
  statusBox.hidden = true;

  function showStatus(text, type) {
    statusBox.textContent = text;
    statusBox.className = `alert alert--${type}`;
    statusBox.hidden = false;
  }

  function renderPreview() {
    previewSlot.replaceChildren(
      createAvatar({ avatar: draft, uid, size: 180, label: "Pratinjau avatarmu", className: "avatar--idle" })
    );
  }

  function renderTabs() {
    tabs.replaceChildren(
      ...CATEGORIES.map((cat) =>
        el("button", {
          className: `avatar-editor__tab${cat.key === activeCategory ? " is-active" : ""}`,
          type: "button",
          text: cat.label,
          attrs: { role: "tab", "aria-selected": String(cat.key === activeCategory) },
          on: {
            click: () => {
              activeCategory = cat.key;
              renderTabs();
              renderOptions();
            }
          }
        })
      )
    );
  }

  function choose(key, id) {
    draft = { ...draft, [key]: id };
    statusBox.hidden = true;
    renderPreview();
    renderOptions();
  }

  // Setiap pilihan ditampilkan sebagai avatar kecil yang sudah memakai pilihan itu.
  function optionTile(key, option) {
    const selected = (draft[key] ?? null) === option.id;
    const tileAvatar = { ...draft, [key]: option.id };
    const visual =
      key === "color"
        ? el("span", {
            className: "avatar-editor__swatch",
            attrs: { style: `--swatch:${option.base}`, "aria-hidden": "true" }
          })
        : createAvatar({ avatar: tileAvatar, uid, size: 56 });

    return el(
      "button",
      {
        className: `avatar-editor__tile${selected ? " is-selected" : ""}`,
        type: "button",
        attrs: { "aria-pressed": String(selected), title: option.label },
        on: { click: () => choose(key, option.id) }
      },
      visual,
      el("span", { className: "avatar-editor__tile-label", text: option.label })
    );
  }

  function renderOptions() {
    panel.replaceChildren(...optionsFor(activeCategory).map((option) => optionTile(activeCategory, option)));
  }

  const randomBtn = el("button", {
    className: "btn btn-secondary",
    type: "button",
    text: "🎲 Acak",
    on: {
      click: () => {
        draft = randomAvatar(Math.random, parts);
        statusBox.hidden = true;
        renderPreview();
        renderOptions();
      }
    }
  });

  const cancelBtn = el("button", {
    className: "btn btn-ghost",
    type: "button",
    text: "Batal",
    on: { click: () => navigate("/home") }
  });

  const saveBtn = el("button", {
    className: "btn btn-primary",
    type: "button",
    text: "Simpan",
    on: {
      click: async () => {
        saveBtn.disabled = true;
        saveBtn.textContent = "Menyimpan…";
        try {
          const clean = await withTimeout(
            saveAvatar({ uid, avatar: draft, roomCode: appState.profile?.activeRoom || null }),
            SAVE_TIMEOUT_MS
          );
          if (appState.profile) appState.profile.avatar = clean;
          showStatus("Avatar berhasil disimpan!", "success");
        } catch (err) {
          console.error("Gagal menyimpan avatar:", err);
          showStatus(
            err?.code === "timeout"
              ? "Tidak tersambung ke server. Periksa koneksi, lalu muat ulang halaman atau keluar akun dan masuk lagi."
              : "Gagal menyimpan avatar. Coba lagi sebentar.",
            "error"
          );
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = "Simpan";
        }
      }
    }
  });

  renderPreview();
  renderTabs();
  renderOptions();

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card avatar-editor" },
      el("h1", { className: "avatar-editor__title", text: "Ubah Avatar" }),
      el(
        "div",
        { className: "avatar-editor__layout" },
        el("div", { className: "avatar-editor__stage" }, previewSlot, el("div", { className: "row avatar-editor__actions" }, randomBtn)),
        el("div", { className: "avatar-editor__picker" }, tabs, panel)
      ),
      statusBox,
      el("div", { className: "row avatar-editor__footer" }, cancelBtn, saveBtn)
    )
  );

  container.appendChild(page);
}
