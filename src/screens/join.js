import { el, createTopbar } from "../app/dom.js";

export default function renderJoinScreen(container, { params, navigate }) {
  const input = el("input", {
    className: "input",
    type: "text",
    attrs: {
      maxlength: "4",
      placeholder: "Contoh: ABCD",
      autocomplete: "off",
      value: params.code || ""
    }
  });

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "join", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Gabung dengan Kode" }),
      el("p", { className: "muted", text: "Masukkan kode room 4 huruf dari temanmu." }),
      el("div", { className: "field" }, el("label", { className: "field-label", text: "Kode Room" }), input),
      el("button", {
        className: "btn btn-primary",
        type: "button",
        text: "Gabung Room",
        on: {
          click: () => {
            const code = input.value.trim().toUpperCase();
            if (code.length === 4) navigate(`/room/${code}`);
          }
        }
      })
    )
  );
  container.appendChild(page);
}
