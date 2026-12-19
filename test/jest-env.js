/* eslint-env jest */
// iocane/web et autres libs ciblent un environnement navigateur :
// sous jest (preset RN, env node) il manque `self` et `window`.
if (typeof global.self === "undefined") {
    global.self = global;
}
if (typeof global.window === "undefined") {
    global.window = global;
}
jest.mock("@react-native-async-storage/async-storage", () =>
    require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("react-native-reanimated", () => require("react-native-reanimated/mock"));
// L'animation du Spinner ui-kitten se relance en boucle infinie et crash le
// process jest après la fin des tests (Animated undefined au teardown).
jest.mock("@ui-kitten/components/ui/spinner/animation", () => {
    class SpinnerAnimation {
        start(callback) {
            if (callback) callback();
        }
        stop() {}
        toProps() {
            return { style: {} };
        }
    }
    return { __esModule: true, SpinnerAnimation };
});
jest.mock("react-native-encrypted-storage", () => {
    const store = {};
    return {
        default: {
            getItem: jest.fn(async k => (k in store ? store[k] : null)),
            setItem: jest.fn(async (k, v) => {
                store[k] = String(v);
            }),
            removeItem: jest.fn(async k => {
                delete store[k];
            }),
            clear: jest.fn(async () => {
                for (const k of Object.keys(store)) delete store[k];
            })
        }
    };
});
jest.mock("react-native-fs", () => ({
    existsSync: jest.fn(() => false),
    readFile: jest.fn(async () => ""),
    writeFile: jest.fn(async () => {}),
    mkdir: jest.fn(async () => {}),
    unlink: jest.fn(async () => {}),
    DocumentDirectoryPath: "/tmp/documents",
    DownloadDirectoryPath: "/tmp/downloads",
    ExternalDirectoryPath: "/tmp/external",
    ExternalStorageDirectoryPath: "/tmp/external-storage"
}));
jest.mock("@react-native-clipboard/clipboard", () => ({
    getString: jest.fn(async () => ""),
    setString: jest.fn()
}));
jest.mock("react-native-biometrics", () => {
    return {
        __esModule: true,
        default: jest.fn().mockImplementation(() => ({
            isSensorAvailable: jest.fn(async () => ({
                available: true,
                biometryType: "FaceID"
            })),
            simplePrompt: jest.fn(async () => ({ success: true }))
        }))
    };
});
jest.mock("react-native-file-access", () => ({
    fs: {
        exists: jest.fn(async () => false),
        read: jest.fn(async () => ""),
        write: jest.fn(async () => {})
    },
    ifs: {}
}));
jest.mock("@georstat/react-native-image-cache", () => {
    const React = require("react");
    return {
        CachedImage: props => React.createElement("Image", props),
        cacheManager: {
            prefetch: jest.fn(async () => ({})),
            clearMemory: jest.fn(),
            clear: jest.fn()
        }
    };
});
jest.mock("react-native-config", () => ({ __esModule: true, default: {} }));
jest.mock("react-native-randombytes", () => {
    const nodeCrypto = require("crypto");
    return {
        randomBytes: (n, cb) => {
            const buf = nodeCrypto.randomBytes(n);
            return cb ? cb(null, buf) : buf;
        }
    };
});
jest.mock("react-native-svg", () => {
    const React = require("react");
    const stub = name => props => React.createElement(name, props);
    return {
        __esModule: true,
        default: stub("Svg"),
        Svg: stub("Svg"),
        G: stub("G"),
        Path: stub("Path"),
        Circle: stub("Circle"),
        Rect: stub("Rect"),
        Text: stub("Text"),
        Line: stub("Line"),
        Polygon: stub("Polygon")
    };
});
