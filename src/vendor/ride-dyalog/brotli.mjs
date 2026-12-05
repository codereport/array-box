// Brotli streams decoded in the page with brotli-dec-wasm. `library` is its module
// (rd/vendor/brotli/brotli_dec_wasm.js) with its WebAssembly loaded, or a promise of that. Each
// stream has a decoder of its own, so the snapshot and the kernel decode as they download.

// The most output one call of the decoder gives.
const PIECE = 1 << 20;

export function brotliDecoder(library) {
  return (compressed) => {
    let codes;
    let decoder;
    let ended = false;
    // Decoders and results hold WebAssembly memory until freed: a decoder its 16 MiB window, a
    // result its output.
    const decode = (input) => {
      const result = decoder.dec(input, PIECE);
      try {
        return { output: result.buf, code: result.code, used: result.input_offset };
      } finally {
        result.free();
      }
    };
    return compressed.pipeThrough(new TransformStream({
      async start() {
        const lib = await library;
        codes = lib.BrotliStreamResultCode;
        decoder = new lib.BrotliDecStream();
      },
      transform(chunk, controller) {
        let input = chunk;
        try {
          while (!ended) {
            const { output, code, used } = decode(input);
            if (output.length) controller.enqueue(output);
            input = input.subarray(used);
            ended = code === codes.ResultSuccess;
            if (code !== codes.NeedsMoreOutput) break;
          }
        } catch (error) {
          decoder.free();
          throw error;
        }
      },
      flush() {
        decoder.free();
        if (!ended) throw new Error("The brotli stream ends early");
      },
    }));
  };
}
