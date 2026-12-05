// Boots the VM, starts Dyalog in it and hands out RIDE connections. Status changes go to
// onStatus as { state, ...details }: unsupported, resuming, downloading, booting, starting,
// exited, failed. The page decides when the interpreter counts as ready (RIDE's first prompt).
//
// With assets.snapshot, the VM is restored from a snapshot taken with Dyalog idle at its prompt
// (warm start); anything wrong with the snapshot falls back to a boot (cold start).
import * as defaultGuest from "./guest.mjs";
import { FILES_MOUNT } from "./guest.mjs";
import { loadSnapshot as defaultLoadSnapshot } from "./snapshot.mjs";

// A cold start on a slow device; the wait ends sooner when Dyalog is idle.
const IDLE_TIMEOUT_MS = 300_000;

export function createRuntime({
  sdk, assets, files, net, guest = defaultGuest, isolated = globalThis.crossOriginIsolated, cold = false,
  loadSnapshot = defaultLoadSnapshot, decompress, fetchImpl = globalThis.fetch, onStatus = () => {}, exitNoticeMs = 3000,
}) {
  let started;
  let idle;
  let kernel;
  let booting = false;
  let activeVm;
  let stopped = false;

  // The kernel is fetched as brotli (published beside the SDK's copy) while the snapshot downloads,
  // decoded with `decompress` and compiled as it arrives, and the VM is given it compiled. If that
  // fails, the VM is created without it, and the SDK loads its own copy and reports why it cannot.
  // Only a boot shows the download; a restore shows resuming.
  async function loadKernel() {
    try {
      const url = `${sdk.bundledKernelUrl}.br`;
      const response = await fetchImpl(url);
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      const total = Number(response.headers.get("content-length")) || undefined;
      let loaded = 0;
      const counted = response.body.pipeThrough(new TransformStream({
        transform(chunk, controller) {
          loaded += chunk.byteLength;
          if (booting) onStatus({ state: "downloading", loaded, total });
          controller.enqueue(chunk);
        },
      }));
      const wasm = new Response(decompress(counted), { headers: { "content-type": "application/wasm" } });
      return await sdk.loadKernelModule(wasm, { smp: (guest.guestOptions.cpus ?? 1) > 1 });
    } catch (error) {
      console.warn(`Loading the brotli kernel failed; the SDK loads its own: ${error.message}`);
      return undefined;
    }
  }

  // Restore requires the same disks as when the snapshot was taken, a file system for each mount
  // path it had (the working folder is the page's `files`), and the same network device (`net`).
  const createVm = async (extra) => {
    const compiled = await kernel;
    if (stopped) throw new Error("Dyalog was stopped");
    const vm = await sdk.createKernel({
      ...guest.guestOptions,
      ...(compiled && { kernel: compiled }),
      worker: true,
      distro: assets.distro,
      // The interpreter disk and the .NET disk, in the order guest.mjs mounts them.
      disks: [assets.disk, assets.dotnet].map((url) => ({ kind: "http", url, readOnly: true, prefetch: false })),
      mounts: { [FILES_MOUNT]: files },
      net,
      ...extra,
    });
    if (stopped) {
      await vm.stop();
      throw new Error("Dyalog was stopped");
    }
    activeVm = vm;
    return vm;
  };

  function running(vm, { pid, exited }, warm) {
    exited.then(
      (exit) => onStatus({ state: "exited", detail: describeExit(exit) }),
      (error) => onStatus({ state: "failed", detail: error.message }),
    );
    onStatus({ state: "starting", warm });
    return { vm, pid, exited, warm };
  }

  // Dyalog ending while it starts makes the idle wait fail at once, while `exited`, which reports
  // the exit with Dyalog's output, notices within two seconds; the failure waits for it that long.
  async function untilIdle({ vm, pid, exited }) {
    try {
      await guest.waitUntilIdle(vm, pid, { timeoutMs: IDLE_TIMEOUT_MS });
    } catch (error) {
      let timer;
      await Promise.race([exited, new Promise((resolve) => { timer = setTimeout(resolve, exitNoticeMs); })]);
      clearTimeout(timer);
      throw error;
    }
  }

  async function resume() {
    let vm;
    try {
      onStatus({ state: "resuming" });
      const snapshot = await loadSnapshot(assets, { decodeSnapshot: sdk.decodeSnapshot, decompress, fetchImpl });
      if (!snapshot) return undefined;
      vm = await createVm({ restore: snapshot, transferRestore: true });
      return running(vm, await guest.attachInterpreter(vm), true);
    } catch (error) {
      console.warn(`Warm start failed; booting instead: ${error.message}`);
      await vm?.stop().catch(() => {});
      return undefined;
    }
  }

  async function boot() {
    booting = true;
    onStatus({ state: "booting" });
    try {
      const vm = await createVm({
        onProgress: (p) => onStatus(p.stage === "download"
          ? { state: "downloading", loaded: p.loaded, total: p.total }
          : { state: "booting" }),
      });
      await guest.mountInterpreter(vm);
      return running(vm, await guest.startInterpreter(vm), false);
    } catch (error) {
      onStatus({ state: "failed", detail: error.message });
      throw error;
    }
  }

  async function run() {
    const support = await sdk.checkSupport();
    const problems = support.ok ? [] : [...support.problems];
    // The VM's worker shares memory with the page, which browsers allow only when isolated.
    if (!isolated) problems.push("The page is not cross-origin isolated, so it cannot share memory with the VM.");
    if (problems.length) {
      const detail = problems.join("\n");
      onStatus({ state: "unsupported", detail });
      throw new Error(detail);
    }
    kernel = loadKernel();
    return (assets.snapshot && !cold && await resume()) || boot();
  }

  const start = () => (started ??= run());

  // A restored interpreter is idle at its prompt. A cold-booted one spends tens of seconds loading
  // its session (SALT, user commands), and Dyalog can accept a RIDE connection made then without
  // ever answering it, so a cold start connects once the interpreter is idle.
  async function connect() {
    const interpreter = await start();
    if (!interpreter.warm) await (idle ??= untilIdle(interpreter));
    return guest.connectRide(interpreter.vm, { exited: interpreter.exited, timeoutMs: 120_000 });
  }

  // A host file system mounted in the running VM (a folder on the user's disk).
  async function mount(path, fs) {
    const { vm } = await start();
    return vm.mount(path, fs);
  }

  // An HTTP request to a server on the guest's loopback (relay.mjs). Without a VM, started and
  // running, it is refused as a port without a server is.
  async function request(port, path, init) {
    const interpreter = await started?.catch(() => undefined);
    if (!interpreter) throw Object.assign(new Error("The VM is not running"), { code: "ECONNREFUSED" });
    return interpreter.vm.fetch(`http://localhost:${port}${path}`, init);
  }

  async function stop() {
    stopped = true;
    await activeVm?.stop();
  }

  return { start, connect, mount, request, stop };
}

function describeExit({ exitCode, output }) {
  const status = exitCode === null ? "Dyalog ended." : `Dyalog exited with code ${exitCode}.`;
  return output ? `${status}\n\nDyalog's terminal output:\n${output}` : status;
}
