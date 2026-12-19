if (typeof __dirname === "undefined") global.__dirname = "/";
if (typeof __filename === "undefined") global.__filename = "";
// if (typeof process === 'undefined') {
//   global.process = require('process')
// } else {
//   const bProcess = require('process')
//   for (var p in bProcess) {
//     if (!(p in process)) {
//       process[p] = bProcess[p]
//     }
//   }
// }

process.browser = false;
if (typeof Buffer === "undefined") global.Buffer = require("buffer").Buffer;

// Hermes ne fournit pas les API web atob/btoa, or le bundle web de buttercup
// (dist/web/index.js) s'en sert pour décoder les coffres au format base64.
// Sans polyfill, le déverrouillage Dropbox échoue avec :
//   "Failed unlocking source: Property 'atob' doesn't exist"
if (typeof globalThis.atob !== "function") {
    globalThis.atob = function atob(data) {
        return Buffer.from(String(data), "base64").toString("binary");
    };
}
if (typeof globalThis.btoa !== "function") {
    globalThis.btoa = function btoa(data) {
        return Buffer.from(String(data), "binary").toString("base64");
    };
}
// Certaines cibles (iOS/JSC, old chrome) exposent window.atob sans global :
// le core web utilise la forme globale, mais sécuriser window ne coûte rien.
if (typeof globalThis.window !== "undefined") {
    if (typeof globalThis.window.atob !== "function") globalThis.window.atob = globalThis.atob;
    if (typeof globalThis.window.btoa !== "function") globalThis.window.btoa = globalThis.btoa;
}

// global.location = global.location || { port: 80 }
const isDev = typeof __DEV__ === "boolean" && __DEV__;
process.env["NODE_ENV"] = isDev ? "development" : "production";
if (typeof localStorage !== "undefined") {
    localStorage.debug = isDev ? "*" : "";
}

// If using the crypto shim, uncomment the following line to ensure
// crypto is loaded first, so it can populate global.crypto
// require('crypto')
