// Warm start: a VM saved with Dyalog idle at its prompt (see make-snapshot.mjs), restored in place
// of a boot.
export const SNAPSHOT_FILE = "dyalog.snapshot.br";

// The SDK records a disk read over HTTP as "base <url> <size> <validator>", and refuses a restore
// unless the disk it opens has the same identity.
const HTTP_DISK = /^(.*?)(https?:\/\/\S+) (\d+) (.*)$/;
const fileName = (url) => new URL(url).pathname.split("/").pop();

// What the SDK will see when it opens `url`: its size and the validator it pins. The answer is kept
// out of the HTTP cache: with the disk's first byte cached, the browser answers the SDK's first read
// of the disk with two requests.
async function probe(url, fetchImpl) {
  const response = await fetchImpl(url, { headers: { range: "bytes=0-0" }, cache: "no-store" });
  const size = /\/(\d+)\s*$/.exec(response.headers.get("content-range") ?? "");
  await response.body?.cancel().catch(() => {});
  if (response.status !== 206 || !size) throw new Error(`${url}: no Range support`);
  return { url, size: size[1], validator: response.headers.get("etag") ?? response.headers.get("last-modified") ?? "" };
}

// The snapshot names its disks by the URLs they were read from when it was taken (a local build
// server). Points a record at the same file as served now; a different size means the disks were
// rebuilt without a new snapshot.
export function rebase(text, current) {
  const match = HTTP_DISK.exec(text);
  if (!match) return text;
  const [, prefix, url, size] = match;
  const now = current.get(fileName(url));
  if (!now) throw new Error(`The snapshot uses an unknown disk ${url}`);
  if (now.size !== size) throw new Error(`${fileName(url)} has changed since the snapshot was taken`);
  return `${prefix}${now.url} ${now.size} ${now.validator}`;
}

// Resolves to the snapshot ready for createKernel({ restore }), or undefined if none is published.
// The snapshot is brotli; `decompress` takes its download and gives the stream decoded as it arrives.
export async function loadSnapshot({ snapshot, distro, disk, dotnet }, { decodeSnapshot, decompress, fetchImpl = fetch }) {
  const download = fetchImpl(snapshot, { cache: "no-cache" });
  // The disks' sizes are asked for while the snapshot downloads. A failure among them counts only
  // when a snapshot is published.
  const probes = Promise.all([distro, disk, dotnet].map((url) => probe(url, fetchImpl)));
  probes.catch(() => {});
  const response = await download;
  if (response.status === 404) {
    await response.body?.cancel().catch(() => {});
    return undefined;
  }
  if (!response.ok) throw new Error(`${snapshot}: HTTP ${response.status}`);
  const saved = decodeSnapshot(new Uint8Array(await new Response(decompress(response.body)).arrayBuffer()));
  const current = new Map((await probes).map((found) => [fileName(found.url), found]));
  for (const record of saved.disks) {
    for (const key of ["name", "identity", "stamp"]) {
      if (typeof record[key] === "string") record[key] = rebase(record[key], current);
    }
  }
  return saved;
}
