// A minimal RIDE client for tooling (smoke test, snapshot builder): handshake, readiness and
// single-line execution. The browser page uses the full RIDE frontend instead.
import { encodeFrame, FrameDecoder } from "./ride-frame.mjs";

// Not program output: the input echo (types 11 and 14), or the blank prompt line (type 3) Dyalog
// writes when its terminal output is redirected.
const isEcho = (type, text) => type === 11 || type === 14 || (type === 3 && /^ *$/.test(text));

export class RideSession {
  #socket;
  #writer;
  #ready = Promise.withResolvers();
  #version;
  #prompt;
  #pending;
  #failure;

  constructor(socket) {
    this.#socket = socket;
    this.#writer = socket.writable.getWriter();
    this.ready = this.#ready.promise;
    this.ready.catch(() => {});
    this.#send(
      "SupportedProtocols=2", "UsingProtocol=2",
      JSON.stringify(["Identify", { apiVersion: 1, identity: 1 }]),
      JSON.stringify(["Connect", { remoteId: 2 }]),
    ).catch((error) => this.#fail(error));
    this.#receive().catch((error) => {
      this.#fail(error);
      this.#socket.close().catch(() => {});
    });
  }

  async execute(text) {
    await this.ready;
    if (this.#failure) throw this.#failure;
    if (this.#pending || this.#prompt !== 1) throw new Error("Dyalog is not ready for input");
    const pending = { ...Promise.withResolvers(), output: "", started: false };
    this.#pending = pending;
    this.#send(JSON.stringify(["Execute", { text: `${text}\n`, trace: 0 }])).catch((error) => this.#fail(error));
    return pending.promise;
  }

  async close() {
    this.#fail(new Error("RIDE session closed"));
    await this.#socket.close();
  }

  async #send(...payloads) {
    for (const payload of payloads) await this.#writer.write(encodeFrame(payload));
  }

  async #receive() {
    const decoder = new FrameDecoder();
    for await (const chunk of this.#socket.readable) {
      for (const payload of decoder.push(chunk)) {
        if (payload[0] === "[") this.#handle(...JSON.parse(payload));
      }
    }
    throw new Error("RIDE connection closed");
  }

  #handle(name, args) {
    const pending = this.#pending;
    switch (name) {
      case "ReplyIdentify":
        if (args.Vendor !== "Dyalog Limited" || args.Language !== "APL") {
          throw new Error("RIDE peer is not a Dyalog APL interpreter");
        }
        this.#version = args.version;
        break;
      case "AppendSessionOutput":
        if (!pending) break;
        if (isEcho(args.type, args.result)) pending.started = true;
        else pending.output += args.result;
        break;
      case "SetPromptType":
        if (pending && (args.type === 2 || args.type === 3 || args.type === 4)) {
          throw new Error("Interactive APL input and debugging are not supported in ArrayBox");
        }
        // An idle prompt that arrives before the interpreter has seen the Execute belongs to the
        // previous state, not to the end of this execution.
        if (pending && args.type === 1 && !pending.started) break;
        if (pending) pending.started = true;
        this.#prompt = args.type;
        if (pending && args.type === 1) {
          this.#pending = undefined;
          pending.resolve(pending.output);
        }
        break;
      case "Disconnect":
      case "SysError":
      case "InternalError":
        throw new Error(`RIDE ${name}: ${args.message ?? args.text ?? args.error_text ?? ""}`);
      case "OptionsDialog":
      case "StringDialog":
      case "TaskDialog":
      case "OpenWindow":
        throw new Error("This APL expression requires an interactive window, which ArrayBox cannot display");
    }
    if (this.#version && this.#prompt === 1) this.#ready.resolve(this.#version);
  }

  #fail(error) {
    if (this.#failure) return;
    this.#failure = error;
    this.#ready.reject(error);
    this.#pending?.reject(error);
    this.#pending = undefined;
  }
}
