// Shim "fs"/"fs/promises" pour le bundling React Native.
// @buttercup/importer require ces modules au niveau top-level (code Node de
// loadFromFile), mais le mobile n'utilise QUE les constructeurs acceptant des
// strings — jamais ces fonctions. On renvoie des stubs qui lèvent si appelés.
function unsupported() {
    throw new Error("Node fs is not available on React Native — use importer constructors with raw strings");
}

module.exports = {
    readFile: unsupported,
    readFileSync: unsupported,
    writeFile: unsupported,
    writeFileSync: unsupported,
    statSync: unsupported,
    existsSync: unsupported,
    mkdir: unsupported,
    mkdirSync: unsupported,
    default: undefined
};
