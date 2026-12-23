import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Activity, ChevronRight, Clock, Cpu, GitBranch } from "lucide-react-native";
import { useSimStore } from "../store/simStore";
import { SCENES } from "../data/presets";
import type { RootStackParamList } from "../navigation";
import { C, alpha, fmtClock, mono } from "../theme";
import { Card, PanelTitle } from "../components/Card";
import Chip from "../components/Chip";
import EventLog from "../components/EventLog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DashboardScreen() {
  const nav = useNavigation<Nav>();
  const devices = useSimStore((s) => s.devices);
  const rules = useSimStore((s) => s.rules);
  const simTs = useSimStore((s) => s.simTs);
  const speed = useSimStore((s) => s.speed);
  const running = useSimStore((s) => s.running);
  const firedCount = useSimStore((s) => s.logs.filter((l) => l.level === "rule").length);

  const onlineRate = devices.length
    ? Math.round((devices.filter((d) => d.online).length / devices.length) * 100)
    : 0;
  const enabledRules = rules.filter((r) => r.enabled).length;

  const stats = [
    { icon: Cpu, label: "设备总数", value: String(devices.length), sub: `在线率 ${onlineRate}%`, color: C.cyan },
    { icon: GitBranch, label: "启用规则", value: `${enabledRules}/${rules.length}`, sub: "实时求值中", color: C.blue },
    { icon: Activity, label: "联动事件", value: String(firedCount), sub: "近 200 条内", color: C.amber },
    { icon: Clock, label: "仿真倍率", value: running ? `×${speed}` : "已暂停", sub: "控制台可调整", color: C.green },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 状态条 */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <Clock size={12} color={C.cyan} />
          <Text style={styles.statusLabel}>模拟时钟</Text>
          <Text style={[mono, styles.statusValue]}>{fmtClock(simTs)}</Text>
        </View>
        <View style={styles.statusItem}>
          <Activity size={12} color={running ? C.green : C.red} />
          <Text style={[styles.statusValue, { color: running ? C.green : C.red }]}>
            {running ? `运行中 ×${speed}` : "已暂停"}
          </Text>
        </View>
      </View>

      {/* 全局统计 */}
      <View style={styles.grid}>
        {stats.map((s) => (
          <Card key={s.label} style={styles.statCard}>
            <View style={styles.statHead}>
              <PanelTitle>{s.label}</PanelTitle>
              <s.icon size={15} color={s.color} />
            </View>
            <Text style={[mono, styles.statNum]}>{s.value}</Text>
            <Text style={styles.statSub}>{s.sub}</Text>
          </Card>
        ))}
      </View>

      {/* 场景入口 */}
      <View style={{ gap: 10 }}>
        {SCENES.map((sc) => {
          const devs = devices.filter((d) => d.sceneId === sc.id);
          const onDevs = devs.filter((d) => d.powered).length;
          const rls = rules.filter((r) => r.sceneId === sc.id);
          const rate = devs.length ? Math.round((onDevs / devs.length) * 100) : 0;
          return (
            <Pressable
              key={sc.id}
              onPress={() => nav.navigate("Scene", { sceneId: sc.id, title: sc.name })}
            >
              {({ pressed }) => (
                <Card
                  accent={sc.color}
                  borderColor={pressed ? C.cyan : undefined}
                  style={{ opacity: pressed ? 0.85 : 1, paddingTop: 18 }}
                >
                  <View style={styles.sceneHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sceneName, { color: sc.color }]}>{sc.name}</Text>
                      <Text style={styles.sceneDesc}>{sc.desc}</Text>
                    </View>
                    <Chip label={`${onDevs} 台运行中`} color={C.cyan} />
                    <ChevronRight size={14} color={C.dim} />
                  </View>

                  <View style={styles.sceneStats}>
                    <View style={styles.sceneStat}>
                      <Text style={[mono, styles.sceneStatNum]}>{devs.length}</Text>
                      <Text style={styles.sceneStatLabel}>设备</Text>
                    </View>
                    <View style={styles.sceneStat}>
                      <Text style={[mono, styles.sceneStatNum]}>
                        {rls.filter((r) => r.enabled).length}
                      </Text>
                      <Text style={styles.sceneStatLabel}>启用规则</Text>
                    </View>
                    <View style={styles.sceneStat}>
                      <Text style={[mono, styles.sceneStatNum, { color: sc.color }]}>{rate}%</Text>
                      <Text style={styles.sceneStatLabel}>运行率</Text>
                    </View>
                  </View>
                </Card>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* 全局事件流 */}
      <Card>
        <View style={styles.logHead}>
          <PanelTitle>全局联动事件流</PanelTitle>
          <Text style={styles.logHint}>规则 / 手动 / 注入</Text>
        </View>
        <EventLog limit={14} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  statusItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusLabel: { fontSize: 10, color: C.dim },
  statusValue: { fontSize: 10, color: C.text },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: { width: "47.8%", flexGrow: 1 },
  statHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statNum: { fontSize: 22, fontWeight: "700", color: C.text, marginTop: 6 },
  statSub: { fontSize: 9, color: C.dim, marginTop: 2 },
  sceneHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  sceneName: { fontSize: 15, fontWeight: "700", letterSpacing: 0.4 },
  sceneDesc: { fontSize: 10, color: C.dim, marginTop: 3 },
  sceneStats: {
    flexDirection: "row",
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: alpha(C.line, 0.7),
    paddingTop: 10,
  },
  sceneStat: { flex: 1, alignItems: "center" },
  sceneStatNum: { fontSize: 16, fontWeight: "700", color: C.text },
  sceneStatLabel: { fontSize: 9, color: C.dim, marginTop: 2 },
  logHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  logHint: { fontSize: 9, color: C.dim },
});
