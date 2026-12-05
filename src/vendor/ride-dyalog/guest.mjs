// The guest side of the runtime: the Dyalog disk, the interpreter process and its RIDE server.
// Works with any unkernel VM handle (Node or browser, inline or in a worker).

export const RIDE_PORT = 4502;
export const MOUNT = "/mnt";
// The .NET runtime's disk, mounted on a directory of the interpreter disk.
export const DOTNET_MOUNT = `${MOUNT}/dotnet`;
// The user's working folder: Dyalog's current directory, a host mount the page keeps (files.mjs).
export const FILES_MOUNT = "/home/user/files";

// The network device: the guest's TCP connections are carried by a Wisp server over one
// WebSocket, opened at the first connection. A snapshot restores only onto the same device and
// MAC address, so the snapshot is built with it and NET_OFF, and the page picks the server.
export const NET_MAC = "52:54:00:52:49:44";
// A name that never resolves (a loopback address would make browsers ask for local-network access).
export const NET_OFF = "wss://wisp.invalid/";
export function netSpec(servers) {
  return { kind: "net", mac: NET_MAC, backend: { kind: "wisp", servers } };
}
const OUTPUT_KEPT = 4096;
const EXIT_REPORT = "/tmp/dyalog.exit";
export const guestOptions = { cpus: 1, memoryMiB: 256 };

// The VM's disks after the distro: /dev/wdb is the interpreter disk (ext4), /dev/wdc the .NET disk
// (compressed erofs), in the order boot.mjs and make-snapshot.mjs attach them.
export async function mountInterpreter(vm) {
  for (const [what, args] of [
    ["Dyalog", ["-o", "ro", "/dev/wdb", MOUNT]],
    [".NET", ["-t", "erofs", "-o", "ro", "/dev/wdc", DOTNET_MOUNT]],
  ]) {
    const result = await vm.exec("mount", args, { user: "root", signal: AbortSignal.timeout(30_000) });
    if (result.exitCode !== 0) throw new Error(`Mounting the ${what} disk failed: ${result.stderr.trim()}`);
  }
}

// Dyalog echoes input lines to RIDE (output type 14) only when its standard input and error are a
// terminal. With a terminal on stdin it also caps input lines (about 830 characters) and reports
// longer ones in an INPUT LIMIT dialog.
//
// The terminal belongs to `script` inside the guest, and setsid detaches the whole pipeline from
// the SDK's terminal sessions. A snapshot restore therefore resumes Dyalog without detaching or
// reattaching a terminal; a reattach makes Dyalog redraw its screen and keep the prompt in its
// input line, which doubles the indentation of the first line it echoes. tail -f keeps script's
// input open. When Dyalog ends, its exit status and the end of its terminal output are written to
// EXIT_REPORT.
const LAUNCH = [
  "exec </dev/null >/dev/null 2>&1;",
  "tail -f /dev/null |",
  `{ script -qfec "stty cols 80 rows 25; exec ${MOUNT}/mapl" /dev/null; echo "[exit $?]"; } |`,
  `tail -c ${OUTPUT_KEPT} > ${EXIT_REPORT}`,
].join(" ");

// mapl, the package's launcher, runs the interpreter as a desktop install does: it creates
// ~/.dyalog's SALT settings (source folders including Library/Conga, where HttpCommand is) and
// user configuration (tracer on errors, workspace path, session log) on first use.
// The environment desktop RIDE sets when it starts an interpreter, plus the RIDE server and the
// .NET runtime on the .NET disk. Debian's image has no ICU, without which the runtime refuses to
// start unless globalization is invariant.
const ENVIRONMENT = {
  DYALOG: MOUNT, LD_LIBRARY_PATH: `${MOUNT}/lib`, ENABLE_CEF: "0", TERM: "xterm",
  RIDE_INIT: `serve:127.0.0.1:${RIDE_PORT}`, RIDE_SPAWNED: "1",
  CLASSICMODE: "1", SINGLETRACE: "1", AUTOCOMPLETE_PREFIXSIZE: "0", APLK0: "default",
  DOTNET_ROOT: DOTNET_MOUNT, DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: "1",
};

export async function startInterpreter(vm, options = {}) {
  const result = await vm.exec("setsid", ["-f", "sh", "-c", LAUNCH], {
    env: ENVIRONMENT, cwd: FILES_MOUNT, signal: AbortSignal.timeout(30_000),
  });
  if (result.exitCode !== 0) throw new Error(`Starting Dyalog failed: ${result.stderr.trim()}`);
  return attachInterpreter(vm, options);
}

// Prints the process id of a process named dyalog, with the shell's builtins alone: in the VM,
// starting a program such as pidof takes longer than the search.
const FIND_DYALOG = 'for d in /proc/[0-9]*; do read -r c < "$d/comm" && [ "$c" = dyalog ] && { echo "${d#/proc/}"; exit 0; }; done 2>/dev/null; exit 1';

// Finds the running interpreter, after a start or a snapshot restore, and watches for its end.
// `exited` resolves to { exitCode, output } with the end of its terminal output.
export async function attachInterpreter(vm, { timeoutMs = 30_000, retryMs = 100 } = {}) {
  const deadline = performance.now() + timeoutMs;
  let pid;
  for (;;) {
    const result = await vm.exec("sh", ["-c", FIND_DYALOG], { signal: AbortSignal.timeout(10_000) });
    pid = Number.parseInt(result.stdout, 10);
    if (result.exitCode === 0 && pid > 0) break;
    if (performance.now() >= deadline) throw new Error("Dyalog is not running");
    await new Promise((resolve) => setTimeout(resolve, retryMs));
  }
  // The pause lets the launch pipeline write its report after the process has gone.
  const exited = vm.exec("sh", ["-c", `while kill -0 ${pid} 2>/dev/null; do sleep 1; done; sleep 1; cat ${EXIT_REPORT} 2>/dev/null`])
    .then(({ stdout }) => parseExitReport(stdout));
  return { pid, exited };
}

// Ends the interpreter with SIGKILL, so that it writes nothing on the way out (its session log,
// which a later start would show), and resolves with its exit once it has gone.
export async function stopInterpreter(vm, { pid, exited }) {
  await vm.exec("kill", ["-KILL", String(pid)], { signal: AbortSignal.timeout(10_000) });
  return exited;
}

function parseExitReport(text) {
  const clean = text.replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b[=>M]/g, "").replace(/\r/g, "");
  const status = /\[exit (\d+)\]\s*$/.exec(clean);
  return {
    exitCode: status ? Number(status[1]) : null,
    output: (status ? clean.slice(0, status.index) : clean).trim(),
  };
}

// Resolves once Dyalog has finished starting its session and waits for input: its RIDE server is
// listening, and over `quietSamples` consecutive samples the process is sleeping (state S, so not
// blocked on a disk read) with its CPU time advanced by at most one tick per sample. Unlike a RIDE
// handshake this leaves no client history in the interpreter, so a snapshot taken now behaves
// like a fresh interpreter for the first RIDE connection.
export async function waitUntilIdle(vm, pid, { intervalMs = 1000, quietSamples = 3, timeoutMs = 180_000 } = {}) {
  const deadline = performance.now() + timeoutMs;
  const listener = new RegExp(` [0-9A-F]+:${RIDE_PORT.toString(16).toUpperCase().padStart(4, "0")} [0-9A-F]+:0000 0A `);
  let previous;
  let quiet = 0;
  for (;;) {
    const result = await vm.exec("cat", [`/proc/${pid}/stat`, "/proc/net/tcp"], { signal: AbortSignal.timeout(10_000) });
    if (result.exitCode !== 0) throw new Error(`Reading the interpreter's state failed: ${result.stderr.trim()}`);
    const [stat, ...tcp] = result.stdout.split("\n");
    // Fields after the parenthesised command name: state is the first, utime and stime the 12th and 13th.
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const ticks = Number(fields[11]) + Number(fields[12]);
    const settled = fields[0] === "S" && tcp.some((line) => listener.test(line)) && previous !== undefined && ticks - previous <= 1;
    quiet = settled ? quiet + 1 : 0;
    previous = ticks;
    if (quiet >= quietSamples) return;
    if (performance.now() >= deadline) throw new Error(`Dyalog did not become idle within ${timeoutMs} ms`);
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

// The RIDE server starts listening some time after the process starts; until then connections
// are refused. `exited` stops the wait early when the interpreter dies first.
export async function connectRide(vm, { exited, timeoutMs = 30_000, retryMs = 100 } = {}) {
  const deadline = performance.now() + timeoutMs;
  const ended = exited?.then((exit) => {
    throw new Error(`Dyalog ended before its RIDE server accepted a connection (${JSON.stringify(exit)})`);
  });
  ended?.catch(() => {});
  const orEnded = (promise) => (ended ? Promise.race([ended, promise]) : promise);
  for (;;) {
    const attempt = vm.connect(RIDE_PORT, { timeout: Math.max(1, deadline - performance.now()) });
    try {
      return await orEnded(attempt);
    } catch (error) {
      attempt.then((socket) => socket.close(), () => {});
      if (error.code !== "ECONNREFUSED" || performance.now() >= deadline) throw error;
      await orEnded(new Promise((resolve) => setTimeout(resolve, retryMs)));
    }
  }
}
