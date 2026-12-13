// Helper pembuat elemen DOM aman (selalu memakai textContent untuk teks).
export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.id) node.id = options.id;
  if (options.type) node.type = options.type;
  if (options.text !== undefined) node.textContent = String(options.text);
  if (options.attrs) {
    for (const [k, v] of Object.entries(options.attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
  }
  if (options.on) {
    for (const [event, handler] of Object.entries(options.on)) {
      node.addEventListener(event, handler);
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === "string" || typeof child === "number") {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

export function createTopbar({ navigate, active = "", showBack = false, backTo = "/home" }) {
  const left = showBack
    ? el("button", {
        className: "btn btn-ghost",
        type: "button",
        text: "← Kembali",
        on: { click: () => navigate(backTo) }
      })
    : el(
        "button",
        {
          className: "shell-brand btn btn-ghost",
          type: "button",
          on: { click: () => navigate("/home") }
        },
        "🎲 Meja Main Main"
      );

  const navItems = [
    { path: "/friends", label: "Teman", key: "friends" },
    { path: "/join", label: "Gabung kode", key: "join" },
    { path: "/history", label: "Riwayat", key: "history" },
    { path: "/settings", label: "Pengaturan", key: "settings" }
  ];

  const nav = el(
    "nav",
    { className: "shell-nav", attrs: { "aria-label": "Menu utama" } },
    ...navItems.map((item) =>
      el("button", {
        className: item.key === active ? "btn btn-accent" : "btn",
        type: "button",
        text: item.label,
        on: { click: () => navigate(item.path) }
      })
    )
  );

  return el("header", { className: "shell-topbar" }, left, nav);
}
