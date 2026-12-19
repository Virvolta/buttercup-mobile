// Polyfills minimaux des API web manquantes sous Hermes/RN 0.72, basés sur
// Buffer (garanti par shim.js). Le bundle web de buttercup (dist/web) les
// utilise massivement pour (désérialiser) coder les coffres :
//   - TextEncoder().encode(str)   → Uint8Array utf-8
//   - TextDecoder().decode(bytes) → string utf-8
// Le fichier textEncoding.ts (gros shim navigateur) est conservé pour
// l'historique mais non requis : trop dépendant d'un environnement window.

const g = globalThis as Record<string, any>;

if (typeof g.TextEncoder !== "function") {
    class MinimalTextEncoder {
        encoding = "utf-8";
        encode(input: string = ""): Uint8Array {
            const buf = Buffer.from(String(input), "utf8");
            // Vue Uint8Array sur la mémoire du Buffer (copy explicite :
            // le Buffer peut être poolé, l'appelant peut le conserver)
            return new Uint8Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
        }
        encodeInto(input: string = "", target: Uint8Array) {
            const bytes = this.encode(input);
            const written = Math.min(bytes.length, target.length);
            target.set(bytes.subarray(0, written));
            return { read: input.length, written };
        }
    }
    g.TextEncoder = MinimalTextEncoder;
}

if (typeof g.TextDecoder !== "function") {
    class MinimalTextDecoder {
        encoding = "utf-8";
        decode(input?: ArrayBufferView | ArrayBuffer): string {
            if (input === undefined || input === null) return "";
            if (input instanceof ArrayBuffer) {
                return Buffer.from(input).toString("utf8");
            }
            const view = input as Uint8Array;
            return Buffer.from(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)).toString("utf8");
        }
    }
    g.TextDecoder = MinimalTextDecoder;
}

export {};
