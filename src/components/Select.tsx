import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { C, alpha, mono } from "../theme";

export interface Option {
  label: string;
  value: string;
}

interface Props {
  label?: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  style?: ViewStyle;
  /** 数值类内容用等宽字体 */
  mono?: boolean;
}

/** 下拉选择：原生没有 select，用底部弹层替代 */
export default function Select({
  value,
  options,
  onChange,
  style,
  mono: useMono,
}: Props) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.field, style]}
      >
        <Text
          numberOfLines={1}
          style={[styles.value, useMono ? mono : null]}
        >
          {current?.label ?? "请选择"}
        </Text>
        <ChevronDown size={12} color={C.dim} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <ScrollView style={{ maxHeight: 380 }}>
              {options.map((o) => {
                const active = o.value === value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    style={[styles.option, active && { backgroundColor: alpha(C.cyan, 0.08) }]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        useMono ? mono : null,
                        active && { color: C.cyan },
                      ]}
                    >
                      {o.label}
                    </Text>
                    {active ? <Check size={13} color={C.cyan} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: C.line2,
    backgroundColor: C.panel,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 78,
  },
  value: { flexShrink: 1, fontSize: 11, color: C.text },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.panel,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: 1,
    borderColor: C.line2,
    paddingVertical: 8,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  optionText: { fontSize: 13, color: C.text },
});
