const path = require("path");
const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import("metro-config").MetroConfig}
 */

// const config = {};
const defaultConfig = getDefaultConfig(__dirname);
const {
    resolver: { assetExts }
} = defaultConfig;

module.exports = mergeConfig(defaultConfig, {
    transformer: {
        babelTransformerPath: require.resolve("react-native-svg-transformer"),
        getTransformOptions: async () => ({
            transform: {
                experimentalImportSupport: false,
                inlineRequires: true
            }
        })
    },
    resolver: {
        // alias: {
        //     webdav: require.resolve("webdav/dist/node/index.js")
        // },
        assetExts: assetExts.filter(ext => ext !== "svg"),
        extraNodeModules: {
            crypto: require.resolve("crypto-browserify"),
            path: require.resolve("path-browserify"),
            stream: require.resolve("stream-browserify")
        },
        // @buttercup/importer|exporter importent des sous-modules exposés via
        // le champ "exports" des paquets csv-* (incompréhensible par Metro 0.76) :
        // on les redirige vers les fichiers physiques équivalents.
        dependencyMap: {
            "csv-stringify/sync": "csv-stringify/lib/sync.js",
            "csv-parse/sync": "csv-parse/lib/sync.js"
        },
        // Les importers Node (@buttercup/importer) requièrent "fs"/"fs/promises"
        // au niveau module. Inutiles sur mobile (on construit avec des strings) :
        // résolu comme module vide plutôt qu'en échec de bundling.
        // NB: dependencyMap ne marche pas sur les sous-chemins avec cette version
        // de Metro (0.76/RN 0.72), d'où les alias explicites ci-dessous.
        resolveRequest: (context, realModuleName, platform, libraryName) => {
            if (realModuleName === "fs" || realModuleName === "fs/promises") {
                return { type: "sourceFile", filePath: path.join(__dirname, "source/library/shims/nodeFsEmpty.js") };
            }
            if (realModuleName === "timers") {
                return { type: "sourceFile", filePath: path.join(__dirname, "source/library/shims/nodeTimers.js") };
            }
            if (realModuleName === "csv-stringify/sync") {
                // chemin physique (les "exports" du paquet bloquent require.resolve)
                return { type: "sourceFile", filePath: path.join(__dirname, "node_modules/csv-stringify/lib/sync.js") };
            }
            if (realModuleName === "csv-parse/sync") {
                return { type: "sourceFile", filePath: path.join(__dirname, "node_modules/csv-parse/lib/sync.js") };
            }
            return context.resolveRequest(context, realModuleName, platform, libraryName);
        },
        sourceExts: ["jsx", "js", "ts", "tsx", "svg", "cjs", "json"]
    }
});
