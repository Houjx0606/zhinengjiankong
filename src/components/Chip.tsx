import { StyleSheet, Text, ViewStyle } from "react-native";
import { C, alpha, mono } from "../theme";

interface Props {
  label: string;
  color?: string;
  style?: ViewStyle;
}

/** 小标签：等宽小字 + 半透明底色 */
export default function Chip({ label, color = C.dim, style }: Props) {
  return (
    <Text
      style={[
        styles.chip,
        mono,
        { color, backgroundColor: alpha(color, 0.14) },
        style,
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    fontSize: 9,
    lineHeight: 14,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    overflow: "hidden",
  },
});
