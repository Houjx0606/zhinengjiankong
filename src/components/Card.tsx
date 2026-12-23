import { ReactNode } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { C, alpha } from "../theme";

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 顶部装饰色条（场景卡片用） */
  accent?: string;
  /** 强调边框色（设备开启时） */
  borderColor?: string;
}

export function Card({ children, style, accent, borderColor }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        borderColor ? { borderColor: alpha(borderColor, 0.35) } : null,
        style,
      ]}
    >
      {accent ? <View style={[styles.accent, { backgroundColor: accent }]} /> : null}
      {children}
    </View>
  );
}

interface TitleProps {
  children: string;
  style?: StyleProp<ViewStyle>;
}

/** 面板小标题：大写 + 字距 */
export function PanelTitle({ children, style }: TitleProps) {
  return <Text style={[styles.title, style as any]}>{children}</Text>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: alpha(C.panel, 0.85),
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 10,
    padding: 14,
    overflow: "hidden",
  },
  accent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  title: {
    color: C.dim,
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: "600",
  },
});
