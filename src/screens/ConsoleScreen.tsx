import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pause, Play, Trash2 } from "lucide-react-native";
import { useSimStore } from "../store/simStore";
import { SCENES, sceneColor } from "../data/presets";
import { C, alpha, fmtClock, mono } from "../theme";
import { Card, PanelTitle } from "../components/Card";
import Sparkline from "../components/Sparkline";
import EventLog from "../components/EventLog";

const SPEEDS: { value: 0 | 1 | 10 | 60; label: string }[] = [
  { value: 0, label: "暂停" },
  { value: 1, label: "×1" },
  { value: 10, label: "×10" },
  { value: 60, label: "×60" },
];

export default function ConsoleScreen() {
  const envs = useSimStore((s) => s.envs);
  const simTs = useSimStore((s) => s.simTs);
  const speed = useSimStore((s) => s.speed);
  const setSpeed = useSimStore((s) => s.setSpeed);
  const clearLogs = useSimStore((s) => s.clearLogs);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 时钟控制 */}
      <Card style={{ padding: 16 }}>
        <PanelTitle>仿真时钟</PanelTitle>
        <Text style={[mono, styles.clock]}>{fmtClock(simTs)}</Text>

        <View style={styles.speeds}>
          {SPEEDS.map((sp) => {
            const active = speed === sp.value;
            return (
              <Pressable
                key={sp.value}
                onPress={() => setSpeed(sp.value)}
                style={[
                  styles.speedBtn,
                  active && {
                    borderColor: C.cyan,
                    backgroundColor: alpha(C.cyan, 0.12),
                  },
                ]}
              >
                {sp.value === 0 ? (
                  <Pause size={11} color={active ? C.cyan : C.text} />
                ) : (
                  <Play size={11} color={active ? C.cyan : C.text} />
                )}
                <Text
                  style={[styles.speedText, active && { color: C.cyan }]}
                >
                  {sp.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.bar}>
          <View
            style={[styles.barFill, { width: `${(simTs % 3600) / 36}%` }]}
          />
        </View>
        <Text style={styles.barHint}>1 模拟分钟进度 · 当前 ×{speed}</Text>
      </Card>

      {/* 漂移曲线 */}
      <View style={{ gap: 8 }}>
        <PanelTitle>环境漂移曲线（近 60 拍）</PanelTitle>
        {SCENES.map((sc) => {
          const list = envs.filter((e) => e.sceneId === sc.id);
          return (
            <Card key={sc.id}>
              <Text style={[styles.sceneName, { color: sc.color }]}>{sc.name}</Text>
              <View style={{ gap: 6, marginTop: 8 }}>
                {list.map((e) => (
                  <View key={e.key} style={styles.driftRow}>
                    <Text style={styles.driftLabel} numberOfLines={1}>
                      {e.label}
                    </Text>
                    <Sparkline
                      data={e.history}
                      color={sceneColor(sc.id)}
                      width={110}
                      height={22}
                    />
                    <Text style={[mono, styles.driftValue]} numberOfLines={1}>
                      {e.value.toFixed(0)}
                      {e.unit}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          );
        })}
      </View>

      {/* 事件回放 */}
      <Card>
        <View style={styles.logHead}>
          <PanelTitle>事件回放 · 全部场景</PanelTitle>
          <Pressable
            onPress={clearLogs}
            style={({ pressed }) => [styles.clearBtn, pressed && { borderColor: C.red }]}
          >
            <Trash2 size={10} color={C.dim} />
            <Text style={styles.clearText}>清空</Text>
          </Pressable>
        </View>
        <View style={{ marginTop: 10 }}>
          <EventLog limit={30} />
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  clock: {
    fontSize: 40,
    fontWeight: "700",
    color: C.cyan,
    marginTop: 6,
    letterSpacing: 1,
    textShadowColor: alpha(C.cyan, 0.45),
    textShadowRadius: 14,
  },
  speeds: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  speedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: C.line2,
    backgroundColor: C.panel2,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  speedText: { fontSize: 11, color: C.text },
  bar: {
    height: 3,
    borderRadius: 2,
    backgroundColor: C.line2,
    marginTop: 14,
    overflow: "hidden",
  },
  barFill: { height: 3, backgroundColor: C.cyan },
  barHint: { fontSize: 9, color: C.dim, marginTop: 6 },
  sceneName: { fontSize: 11, fontWeight: "700" },
  driftRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  driftLabel: { width: 68, fontSize: 9, color: C.dim },
  driftValue: { width: 62, fontSize: 9, color: C.text, textAlign: "right" },
  logHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: C.line2,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  clearText: { fontSize: 9, color: C.text },
});
