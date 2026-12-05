// RIDE wire framing: a 4-byte big-endian total length (header included), the ASCII magic
// "RIDE", then a UTF-8 payload. The payload is either a handshake string such as
// "UsingProtocol=2" or a JSON array ["Command",{...}].

export const MAX_FRAME = 16 * 1024 * 1024;
const HEADER = 8;
const MAGIC = [0x52, 0x49, 0x44, 0x45];
const encoder = new TextEncoder();

export function encodeFrame(payload) {
  const body = encoder.encode(payload);
  if (HEADER + body.length > MAX_FRAME) throw new Error("RIDE frame exceeds 16 MiB");
  const frame = new Uint8Array(HEADER + body.length);
  new DataView(frame.buffer).setUint32(0, frame.length);
  frame.set(MAGIC, 4);
  frame.set(body, HEADER);
  return frame;
}

// Turns a byte stream, chunked arbitrarily, into whole payloads.
export class FrameDecoder {
  #header = new Uint8Array(HEADER);
  #headerFill = 0;
  #body;
  #bodyFill = 0;
  #decoder = new TextDecoder("utf-8", { fatal: true });

  push(chunk) {
    const payloads = [];
    let offset = 0;
    while (offset < chunk.length) {
      if (!this.#body) {
        const n = Math.min(HEADER - this.#headerFill, chunk.length - offset);
        this.#header.set(chunk.subarray(offset, offset + n), this.#headerFill);
        this.#headerFill += n;
        offset += n;
        if (this.#headerFill < HEADER) break;
        this.#body = new Uint8Array(this.#readHeader() - HEADER);
        this.#bodyFill = 0;
      }
      const n = Math.min(this.#body.length - this.#bodyFill, chunk.length - offset);
      this.#body.set(chunk.subarray(offset, offset + n), this.#bodyFill);
      this.#bodyFill += n;
      offset += n;
      if (this.#bodyFill === this.#body.length) {
        payloads.push(this.#decoder.decode(this.#body));
        this.#body = undefined;
        this.#headerFill = 0;
      }
    }
    return payloads;
  }

  get pending() {
    return this.#headerFill > 0;
  }

  #readHeader() {
    const size = new DataView(this.#header.buffer).getUint32(0);
    if (size < HEADER || size > MAX_FRAME || !MAGIC.every((b, i) => b === this.#header[4 + i])) {
      throw new Error("Invalid RIDE frame header");
    }
    return size;
  }
}
