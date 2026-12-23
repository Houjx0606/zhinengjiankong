import { Pressable, StyleSheet, View } from "react-native";
import { C, alpha } from "../theme";

interface Props {
  on: boolean;
  onChange: (v: boolean) => void;
  color?: string;
}

/** 发光拨杆开关 */
export default function Toggle({ on, onChange, color = C.cyan }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      hitSlop={10}
      onPress={() => onChange(!on)}
      style={[
        styles.track,
        {
          borderColor: on ? color : C.line2,
          backgroundColor: on ? alpha(color, 0.25) : C.panel2,
          alignItems: on ? "flex-end" : "flex-start",
          shadowColor: on ? color : "transparent",
        },
      ]}
    >
      <View
        style={[
          styles.knob,
          { backgroundColor: on ? color : C.dim },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 40,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 3,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  knob: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
