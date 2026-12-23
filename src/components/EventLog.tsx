import { StyleSheet, Text, View } from "react-native";
import { useSimStore } from "../store/simStore";
import { sceneColor } from "../data/presets";
import type { LogLevel } from "../types";
import { C, fmtLogTs, mono } from "../theme";
import Chip from "./Chip";

const LEVEL: Record<LogLevel, { label: string; color: string }> = {
  rule: { label: "规则", color: C.cyan },
  manual: { label: "手动", color: C.blue },
  inject: { label: "注入", color: C.amber },
  info: { label: "系统", color: C.dim },
};

interface Props {
  sceneId?: string;
  limit?: number;
}

/** 事件流：时间戳 + 级别标签 + 场景色点 + 文案 */
export default function EventLog({ sceneId, limit = 12 }: Props) {
  const logs = useSimStore((s) => s.logs);
  const items = logs.filter((l) => !sceneId || l.sceneId === sceneId).slice(0, limit);

  if (items.length === 0) {
    return <Text style={styles.empty}>暂无事件</Text>;
  }

  return (
    <View style={{ gap: 7 }}>
      {items.map((l) => {
        const st = LEVEL[l.level] ?? LEVEL.info;
        return (
          <View key={l.id} style={styles.row}>
            <Text style={[mono, styles.ts]}>{fmtLogTs(l.simTs)}</Text>
            <Chip label={st.label} color={st.color} />
            <View style={[styles.dot, { backgroundColor: sceneColor(l.sceneId) }]} />
            <Text style={styles.msg}>{l.message}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  ts: { fontSize: 10, color: C.dim, width: 42, lineHeight: 16 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  msg: { flex: 1, fontSize: 11, lineHeight: 16, color: C.text },
  empty: { fontSize: 11, color: C.dim, textAlign: "center", paddingVertical: 18 },
});
