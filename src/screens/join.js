import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { joinRoom } from "../firebase/rooms.js";
import { withTimeout, CONNECT_TIMEOUT_MS, CONNECT_TIMEOUT_MESSAGE } from "../app/with-timeout.js";

export default function renderJoinScreen(container, { params, navigate }) {
  const initialCode = (params.code || "").toUpperCase();

  const errorBox = el("div", { className: "alert alert--error" });
  errorBox.hidden = true;

  const input = el("input", {
    className: "input room-code-input",
    id: "join-code-input",
    type: "text",
    attrs: {
      maxlength: "4",
      placeholder: "ABCD",
      autocomplete: "off",
      value: initialCode
    }
  });

  input.addEventListener("input", () => {
    input.value = input.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 4);
  });

  const submitBtn = el("button", {
    className: "btn btn-primary btn-full",
    type: "submit",
    text: "Gabung Room"
  });

  async function tryJoin(rawCode) {
    const code = String(rawCode || "").trim().toUpperCase();
    if (code.length !== 4) {
      errorBox.textContent = "Masukkan kode room 4 huruf.";
      errorBox.hidden = false;
      return;
    }

    if (/[IO]/.test(code)) {
      errorBox.textContent = "Kode room tidak memakai huruf I dan O. Periksa lagi kodenya.";
      errorBox.hidden = false;
      return;
    }

    errorBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Bergabung…";

    try {
      const joinedCode = await withTimeout(joinRoom({
        code,
        uid: appState.user.uid,
        displayName: appState.profile?.displayName || appState.user.displayName || "Pemain",
        avatar: appState.profile?.avatar
      }), CONNECT_TIMEOUT_MS);
      if (appState.profile) appState.profile.activeRoom = joinedCode;
      // Bersihkan query ?room= dari address bar agar tidak berulang
      if (window.location.search.includes("room=")) {
        window.history.replaceState({}, "", `${window.location.pathname}#/room/${joinedCode}`);
      }
      navigate(`/room/${joinedCode}`);
    } catch (err) {
      errorBox.textContent =
        err?.code === "timeout" ? CONNECT_TIMEOUT_MESSAGE : err?.message || "Gagal bergabung ke room.";
      errorBox.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Gabung Room";
    }
  }

  const form = el(
    "form",
    {
      className: "stack",
      on: {
        submit: (event) => {
          event.preventDefault();
          tryJoin(input.value);
        }
      }
    },
    el(
      "div",
      { className: "field" },
      el("label", { className: "field-label", text: "Kode Room (4 huruf)", attrs: { for: "join-code-input" } }),
      input
    ),
    errorBox,
    submitBtn
  );

  const page = el(
    "main",
    { className: "shell-page shell-page--narrow" },
    createTopbar({ navigate, active: "join", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Gabung dengan Kode" }),
      el("p", { className: "muted", text: "Masukkan kode 4 huruf dari temanmu, atau buka langsung lewat link undangan." }),
      form
    )
  );

  container.appendChild(page);

  if (initialCode.length === 4) {
    tryJoin(initialCode);
  }
}
