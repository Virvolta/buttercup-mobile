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

// Hermes (RN 0.72) n'expose pas TextEncoder/TextDecoder : le bundle web de
// buttercup en fait un usage intensif (encodage des entrées du coffre).
require("./source/polyfill/base64Text");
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
// Hermes ne fournit pas non plus WebCrypto : le cœur buttercup (8.x, bundle
// web) appelle crypto.subtle (PBKDF2/digest/AES) pour déverrouiller les
// coffres — sans lui : "Cannot read property 'subtle' of undefined".
// react-native-quick-crypto implésume subtle en natif (JSI).
if (typeof globalThis.crypto === "undefined" || typeof globalThis.crypto.subtle !== "object") {
    try {
        require("react-native-quick-crypto").install();
    } catch (err) {
        console.warn("quick-crypto install failed", err && err.message);
    }
}
// getRandomValues : requis par le dropbox-client/génération de clefs ; le
// module ci-dessus l'expose, mais on sécurise au cas où la version native
// serait absente (jest/node ont déjà un crypto global complet).
if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues !== "function") {
    // filet de sécurité non cryptographique — ne doit jamais servir en
    // pratique (quick-crypto l'expose), présent pour éviter un crash dur.
    globalThis.crypto.getRandomValues = function (arr) {
        for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
        return arr;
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
