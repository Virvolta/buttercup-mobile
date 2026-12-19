import React from "react";
import { create } from "react-test-renderer";
import { ApplicationProvider } from "@ui-kitten/components";
import * as eva from "@eva-design/eva";
import { TypeChooser } from "../source/components/screens/add-vault/TypeChooser";

test("TypeChooser se rend sans crash (repro getItem)", () => {
    create(
        React.createElement(
            ApplicationProvider,
            { ...eva, theme: eva.light } as never,
            React.createElement(TypeChooser, { onSelectType: () => undefined })
        )
    );
});
