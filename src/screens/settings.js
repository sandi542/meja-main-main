import { el, createTopbar } from "../app/dom.js";
import { appState, applyShellAppearance, SHELL_TEMPLATES, safeTemplate } from "../app/state.js";
import { logout, updateUserProfile, DEFAULT_USER_SETTINGS } from "../firebase/auth.js";
import { withTimeout, CONNECT_TIMEOUT_MESSAGE } from "../app/with-timeout.js";
import { isBgmEnabled, setBgmEnabled, onBgmChange } from "../app/bgm.js";

const SAVE_TIMEOUT_MS = 10000;

export default function renderSettingsScreen(container, { navigate }) {
  const profile = appState.profile || {
    displayName: "Pemain",
    settings: { ...DEFAULT_USER_SETTINGS }
  };
  const currentSettings = { ...DEFAULT_USER_SETTINGS, ...(profile.settings || {}) };

  const statusBox = el("div", { className: "alert" });
  statusBox.hidden = true;

  function showStatus(text, type = "success") {
    statusBox.textContent = text;
    statusBox.className = `alert alert--${type}`;
    statusBox.hidden = false;
  }

  const nameInput = el("input", {
    className: "input",
    id: "settings-name",
    type: "text",
    attrs: {
      maxlength: "30",
      placeholder: "Nama tampilanmu",
      value: profile.displayName || ""
    }
  });

  const themeSelect = el(
    "select",
    { className: "select", id: "settings-theme" },
    el("option", { text: "Terang (bawaan)", attrs: { value: "light" } }),
    el("option", { text: "Gelap", attrs: { value: "dark" } })
  );
  themeSelect.value = currentSettings.theme;
  // Pratinjau langsung; dikembalikan ke yang tersimpan jika layar ditinggal tanpa menyimpan.
  const previewAppearance = () =>
    applyShellAppearance({ theme: themeSelect.value, template: templateSelect.value });
  themeSelect.addEventListener("change", previewAppearance);

  const soundSelect = el(
    "select",
    { className: "select", id: "settings-sound" },
    el("option", { text: "Nyala", attrs: { value: "on" } }),
    el("option", { text: "Mati", attrs: { value: "off" } })
  );
  soundSelect.value = currentSettings.sound ? "on" : "off";

  const bgmSelect = el(
    "select",
    { className: "select", id: "settings-bgm" },
    el("option", { text: "Nyala (bawaan)", attrs: { value: "on" } }),
    el("option", { text: "Mati", attrs: { value: "off" } })
  );
  bgmSelect.value = isBgmEnabled() ? "on" : "off";
  bgmSelect.addEventListener("change", () => {
    setBgmEnabled(bgmSelect.value === "on");
  });
  const unsubBgm = onBgmChange((on) => {
    bgmSelect.value = on ? "on" : "off";
  });

  const templateSelect = el(
    "select",
    { className: "select", id: "settings-template" },
    ...SHELL_TEMPLATES.map((t) => el("option", { text: t.label, attrs: { value: t.id } }))
  );
  templateSelect.value = safeTemplate(currentSettings.template);
  templateSelect.addEventListener("change", previewAppearance);

  const saveBtn = el("button", {
    className: "btn btn-primary",
    type: "submit",
    text: "Simpan Pengaturan"
  });

  const form = el(
    "form",
    {
      className: "stack",
      on: {
        submit: async (event) => {
          event.preventDefault();
          const trimmedName = nameInput.value.trim();
          if (!trimmedName) {
            showStatus("Nama tampilan tidak boleh kosong.", "error");
            return;
          }

          const nextSettings = {
            theme: themeSelect.value === "dark" ? "dark" : "light",
            sound: soundSelect.value === "on",
            template: safeTemplate(templateSelect.value)
          };

          saveBtn.disabled = true;
          saveBtn.textContent = "Menyimpan…";

          try {
            await withTimeout(
              updateUserProfile(appState.user.uid, {
                displayName: trimmedName,
                settings: nextSettings
              }),
              SAVE_TIMEOUT_MS
            );
            appState.profile = {
              ...profile,
              displayName: trimmedName,
              settings: nextSettings
            };
            applyShellAppearance(nextSettings);
            showStatus("Pengaturan berhasil disimpan!", "success");
          } catch (err) {
            console.error("Gagal menyimpan pengaturan:", err);
            showStatus(
              err?.code === "timeout"
                ? CONNECT_TIMEOUT_MESSAGE
                : "Gagal menyimpan pengaturan. Coba lagi sebentar.",
              "error"
            );
          } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "Simpan Pengaturan";
          }
        }
      }
    },
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Nama tampilan", attrs: { for: "settings-name" } }),
      nameInput,
      el("span", { className: "field-hint", text: "Nama ini yang dilihat temanmu di dalam room." })
    ),
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Mode tampilan", attrs: { for: "settings-theme" } }),
      themeSelect,
      el("span", { className: "field-hint", text: "Berlaku untuk menu dan lobby. Papan game tetap memakai warna khasnya." })
    ),
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Suara notifikasi giliran", attrs: { for: "settings-sound" } }),
      soundSelect
    ),
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Musik latar", attrs: { for: "settings-bgm" } }),
      bgmSelect,
      el("span", {
        className: "field-hint",
        text: "Tersimpan khusus di perangkat ini agar mudah dimatikan saat video call."
      })
    ),
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Template tampilan", attrs: { for: "settings-template" } }),
      templateSelect,
      el("span", { className: "field-hint", text: "Gaya menu dan lobby: Ceria (kartun, membulat) atau Minimalis (datar, tegas)." })
    ),
    statusBox,
    el("div", { className: "row" }, saveBtn)
  );

  const logoutBtn = el("button", {
    className: "btn btn-danger",
    type: "button",
    text: "Keluar Akun",
    on: {
      click: async () => {
        logoutBtn.disabled = true;
        await logout();
      }
    }
  });

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "settings", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Pengaturan" }),
      form
    ),
    el(
      "section",
      { className: "shell-card shell-card--compact stack" },
      el("h2", { text: "Akun" }),
      el("p", {
        className: "muted",
        text: `Sedang masuk dengan email ${appState.user?.email || "akun Google"}.`
      }),
      el("div", { className: "row" }, logoutBtn)
    )
  );

  container.appendChild(page);

  // Pratinjau tema yang belum disimpan dibatalkan saat meninggalkan layar ini.
  return () => {
    unsubBgm();
    applyShellAppearance(appState.profile?.settings);
  };
}
