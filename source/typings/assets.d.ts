declare module "*.svg" {
    import React from "react";
    import { SvgProps } from "react-native-svg";
    const content: React.FunctionComponent<SvgProps>;
    export default content;
}

declare module "*.png" {
    const value: import("react-native").ImageSourcePropType;
    export default value;
}
