import { spawn, spawnSync } from "node:child_process";

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";
let shuttingDown = false;

function startProcess(name, args) {
  const child = spawn(npmCmd, args, {
    stdio: "inherit",
    shell: isWindows
  });

  child.on("exit", (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      console.error(`[${name}] berhenti dengan kode ${code}`);
    }
  });

  return child;
}

function killTree(child) {
  if (!child || !child.pid || child.killed) return;
  if (isWindows) {
    // Di Windows dengan shell: true, child.kill() hanya menutup cmd pembungkus.
    // taskkill /T /F memastikan seluruh pohon proses (Vite dan emulator Java) ikut berhenti.
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore"
    });
  } else {
    child.kill("SIGTERM");
  }
}

const vite = startProcess("vite", ["run", "dev"]);
const emulators = startProcess("emulators", ["run", "emulators"]);

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  killTree(vite);
  killTree(emulators);
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
