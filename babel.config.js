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
        "react-native-reanimated/plugin" // keep last
    ],
    overrides: [
        {
            // Le bundle web de buttercup 8.x contient des méthodes privées de
            // classe (loose:true pour rester aligné sur le preset Metro).
            // Ces transforms doivent rester LIMITÉS à buttercup : appliqués à
            // tous les fichiers, ils forcent la compilation des class-fields
            // AVANT l'effacement des annotations Flow des sources RN core —
            // "props: Props<ItemT>;" (FlatList.js:306) devient alors
            // "this.props = undefined" juste après super(), ce qui casse
            // FlatList ("Cannot read property 'getItem' of undefined").
            test: /node_modules[\\/](buttercup|@buttercup|sax)[\\/]/,
            plugins: [
                ["@babel/plugin-transform-private-methods", { loose: true }],
                ["@babel/plugin-transform-private-property-in-object", { loose: true }]
            ]
        },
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
