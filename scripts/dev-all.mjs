import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";

function startProcess(name, args) {
  const child = spawn(npmCmd, args, {
    stdio: "inherit",
    shell: isWindows
  });

  child.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${name}] berhenti dengan kode ${code}`);
    }
  });

  return child;
}

const vite = startProcess("vite", ["run", "dev"]);
const emulators = startProcess("emulators", ["run", "emulators"]);

function shutdown() {
  vite.kill();
  emulators.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
