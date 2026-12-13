// Router hash sederhana untuk perpindahan antar layar shell dan room.
export function parseRoute(hashString = window.location.hash) {
  const clean = (hashString || "").replace(/^#/, "") || "/home";
  const parts = clean.split("/").filter(Boolean);
  const head = parts[0] || "home";

  if (head === "login") return { name: "login", params: {} };
  if (head === "home") return { name: "home", params: {} };
  if (head === "game" && parts[1]) return { name: "game-detail", params: { gameId: decodeURIComponent(parts[1]) } };
  if (head === "join") return { name: "join", params: { code: parts[1] ? decodeURIComponent(parts[1]).toUpperCase() : "" } };
  if (head === "room" && parts[1]) return { name: "room", params: { code: decodeURIComponent(parts[1]).toUpperCase() } };
  if (head === "history") return { name: "history", params: {} };
  if (head === "settings") return { name: "settings", params: {} };
  if (head === "avatar") return { name: "avatar", params: {} };
  if (head === "friends") return { name: "friends", params: {} };
  if (head === "games") return { name: "games", params: {} };
  if (head === "solo" && parts[1]) return { name: "solo", params: { gameId: decodeURIComponent(parts[1]) } };

  return { name: "home", params: {} };
}

export function createRouter({ container, screens, onBeforeRender }) {
  let activeCleanup = null;

  function navigate(path) {
    const normalized = path.startsWith("/") ? `#${path}` : `#/${path}`;
    if (window.location.hash === normalized) {
      render();
    } else {
      window.location.hash = normalized;
    }
  }

  function render() {
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }

    let route = parseRoute(window.location.hash);
    if (typeof onBeforeRender === "function") {
      const redirected = onBeforeRender(route);
      if (redirected) {
        route = redirected;
      }
    }

    const screen = screens[route.name] || screens.home;
    container.replaceChildren();
    const cleanup = screen(container, { route, params: route.params, navigate });
    if (typeof cleanup === "function") {
      activeCleanup = cleanup;
    }
  }

  window.addEventListener("hashchange", render);

  return {
    navigate,
    render,
    destroy() {
      window.removeEventListener("hashchange", render);
      if (typeof activeCleanup === "function") activeCleanup();
    }
  };
}
