import { el } from "../app/dom.js";
import { validateEmailForm, authErrorMessage, NAME_MAX, PASSWORD_MIN } from "../app/auth-messages.js";
import { loginWithEmail, registerWithEmail, sendPasswordReset } from "../firebase/auth.js";

const MODES = {
  login: { title: "Masuk dengan email", submit: "Masuk", busy: "Sedang masuk…" },
  register: { title: "Daftar akun baru", submit: "Daftar", busy: "Sedang mendaftar…" },
  reset: { title: "Lupa kata sandi", submit: "Kirim link atur ulang", busy: "Sedang mengirim…" }
};

function field({ id, label, input, hint }) {
  return el(
    "div",
    { className: "field" },
    el("label", { className: "field-label", text: label, attrs: { for: id } }),
    input,
    hint ? el("span", { className: "field-hint", text: hint }) : null
  );
}

function linkButton(text, onClick) {
  return el("button", { className: "login-link", type: "button", text, on: { click: onClick } });
}

// Formulir email dengan tiga mode: Masuk, Daftar, Lupa kata sandi (docs/SPEC.md 3.1).
// Setelah berhasil masuk/daftar, perpindahan layar diurus pendengar login di main.js.
export function createEmailForm() {
  let mode = "login";

  const heading = el("h2", { className: "login-email__title" });
  const nameInput = el("input", {
    className: "input",
    id: "login-name",
    attrs: { type: "text", maxlength: NAME_MAX, autocomplete: "nickname" }
  });
  const emailInput = el("input", {
    className: "input",
    id: "login-email",
    attrs: { type: "email", autocomplete: "email", inputmode: "email", autocapitalize: "off", spellcheck: "false" }
  });
  const passwordInput = el("input", { className: "input", id: "login-password", attrs: { type: "password" } });
  const toggleBtn = el("button", {
    className: "btn btn-ghost login-password__toggle",
    type: "button",
    text: "Lihat",
    attrs: { "aria-controls": "login-password", "aria-pressed": "false" },
    on: {
      click: () => {
        const show = passwordInput.type === "password";
        passwordInput.type = show ? "text" : "password";
        toggleBtn.textContent = show ? "Sembunyikan" : "Lihat";
        toggleBtn.setAttribute("aria-pressed", String(show));
      }
    }
  });

  const nameField = field({ id: "login-name", label: "Nama tampilan", input: nameInput, hint: "Nama ini yang dilihat temanmu." });
  const emailField = field({ id: "login-email", label: "Email", input: emailInput });
  const passwordHint = el("span", { className: "field-hint", text: `Minimal ${PASSWORD_MIN} karakter.` });
  const passwordField = el(
    "div",
    { className: "field" },
    el("label", { className: "field-label", text: "Kata sandi", attrs: { for: "login-password" } }),
    el("div", { className: "login-password" }, passwordInput, toggleBtn),
    passwordHint
  );

  const messageBox = el("div", { className: "alert", attrs: { role: "status", "aria-live": "polite" } });
  messageBox.hidden = true;
  const submitBtn = el("button", { className: "btn btn-secondary btn-full", type: "submit" });
  const links = el("div", { className: "login-links" });

  function showMessage(text, kind) {
    messageBox.className = `alert alert--${kind}`;
    messageBox.textContent = text;
    messageBox.hidden = false;
  }

  function setMode(next) {
    mode = next;
    const info = MODES[mode];
    heading.textContent = info.title;
    submitBtn.textContent = info.submit;
    submitBtn.disabled = false;
    messageBox.hidden = true;
    nameField.hidden = mode !== "register";
    passwordField.hidden = mode === "reset";
    passwordHint.hidden = mode !== "register";
    passwordInput.autocomplete = mode === "register" ? "new-password" : "current-password";

    const items = [];
    if (mode === "login") {
      items.push(linkButton("Lupa kata sandi?", () => setMode("reset")));
      items.push(linkButton("Belum punya akun? Daftar", () => setMode("register")));
    } else {
      items.push(linkButton(mode === "register" ? "Sudah punya akun? Masuk" : "← Kembali ke Masuk", () => setMode("login")));
    }
    links.replaceChildren(...items);
  }

  async function onSubmit(event) {
    event.preventDefault();
    const values = { mode, name: nameInput.value, email: emailInput.value, password: passwordInput.value };
    const invalid = validateEmailForm(values);
    if (invalid) {
      showMessage(invalid, "error");
      return;
    }

    messageBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = MODES[mode].busy;
    try {
      if (mode === "login") await loginWithEmail(values.email, values.password);
      else if (mode === "register") await registerWithEmail(values);
      else {
        await sendPasswordReset(values.email);
        showMessage(
          "Jika email itu terdaftar, link atur ulang kata sandi sudah dikirim. Cek kotak masuk dan folder spam.",
          "success"
        );
      }
    } catch (err) {
      showMessage(authErrorMessage(err, mode), "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = MODES[mode].submit;
    }
  }

  const form = el(
    "form",
    { className: "stack login-email", attrs: { novalidate: "" }, on: { submit: onSubmit } },
    heading,
    nameField,
    emailField,
    passwordField,
    messageBox,
    submitBtn,
    links
  );

  setMode("login");
  return form;
}
