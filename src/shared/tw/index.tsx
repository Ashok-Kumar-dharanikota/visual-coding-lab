import React from "react";
import {
  View as RNView,
  Text as RNText,
  Pressable as RNPressable,
  ScrollView as RNScrollView,
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { useCssElement } from "react-native-css";

const styleMapping = { className: "style" } as const;
const scrollMapping = {
  className: "style",
  contentContainerClassName: "contentContainerStyle",
} as const;

export type ViewProps = React.ComponentProps<typeof RNView> & {
  className?: string;
};

export function View(props: ViewProps): React.ReactElement {
  return useCssElement(RNView as any, props, styleMapping) as React.ReactElement;
}
View.displayName = "CSS(View)";

export type TextProps = React.ComponentProps<typeof RNText> & {
  className?: string;
};

export function Text(props: TextProps): React.ReactElement {
  return useCssElement(RNText as any, props, styleMapping) as React.ReactElement;
}
Text.displayName = "CSS(Text)";

export type PressableProps = React.ComponentProps<typeof RNPressable> & {
  className?: string;
};

export function Pressable(props: PressableProps): React.ReactElement {
  return useCssElement(
    RNPressable as any,
    props,
    styleMapping,
  ) as React.ReactElement;
}
Pressable.displayName = "CSS(Pressable)";

export type ScrollViewProps = React.ComponentProps<typeof RNScrollView> & {
  className?: string;
  contentContainerClassName?: string;
};

export function ScrollView(props: ScrollViewProps): React.ReactElement {
  return useCssElement(
    RNScrollView as any,
    props,
    scrollMapping,
  ) as React.ReactElement;
}
ScrollView.displayName = "CSS(ScrollView)";

export type SafeAreaViewProps = React.ComponentProps<typeof RNSafeAreaView> & {
  className?: string;
};

export function SafeAreaView(props: SafeAreaViewProps): React.ReactElement {
  return useCssElement(
    RNSafeAreaView as any,
    props,
    styleMapping,
  ) as React.ReactElement;
}
SafeAreaView.displayName = "CSS(SafeAreaView)";
