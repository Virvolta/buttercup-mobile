module.exports = {
    presets: ["module:metro-react-native-babel-preset"],
    plugins: [
        [
            "module-resolver",
            {
                alias: {
                    // buttercup: "buttercup/web"
                    webdav: "webdav/dist/react-native"
                },
                extensions: [".tsx", ".ts", ".js", ".jsx", ".json"]
            }
        ],
        // le bundle web de buttercup 8.x contient des méthodes privées de
        // classe ; loose:true pour rester aligné sur le preset Metro
        ["@babel/plugin-transform-private-methods", { loose: true }],
        ["@babel/plugin-transform-private-property-in-object", { loose: true }],
        "react-native-reanimated/plugin" // keep last
    ],
    overrides: [
        {
            // sur les fichiers TS uniquement : déclare la syntaxe TypeScript
            // (avec allowDeclareFields) avant les transforms de classes, sinon
            // reanimated 2.x échoue sur ses champs "declare"
            test: /\.tsx?$/,
            plugins: [
                ["@babel/plugin-transform-typescript", { allowDeclareFields: true }]
            ]
        }
    ]
};
