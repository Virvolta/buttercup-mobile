// Shim du module Node "timers" requis par xml2js (import KeePass XML).
// React Native fournit déjà les globals équivalents.
module.exports = {
    setImmediate: (...args) => global.setImmediate(...args),
    clearImmediate: handle => global.clearImmediate(handle),
    setTimeout: (...args) => global.setTimeout(...args),
    clearTimeout: handle => global.clearTimeout(handle),
    setInterval: (...args) => global.setInterval(...args),
    clearInterval: handle => global.clearInterval(handle)
};
