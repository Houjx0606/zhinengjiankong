import { ComponentType } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Slider from "@react-native-community/slider";
import {
  AirVent,
  Armchair,
  Bot,
  Camera,
  CloudFog,
  CloudRain,
  CloudSun,
  DoorClosed,
  Droplets,
  Fan,
  Lightbulb,
  Plug,
  Speaker,
  SunDim,
  Tv,
  Wind,
} from "lucide-react-native";
import { useSimStore } from "../store/simStore";
import { SCENES, sceneColor } from "../data/presets";
import type { RootStackParamList } from "../navigation";
import type { SceneId } from "../types";
import { C, alpha, mono } from "../theme";
import { Card, PanelTitle } from "../components/Card";
import Chip from "../components/Chip";
import Sparkline from "../components/Sparkline";
import Toggle from "../components/Toggle";
import EventLog from "../components/EventLog";

type IconCmp = ComponentType<{ size?: number; color?: string }>;

const ICONS: Record<string, IconCmp> = {
  light: Lightbulb,
  ac: AirVent,
  plug: Plug,
  fan: Fan,
  door: DoorClosed,
  smoke: CloudFog,
  curtain: CloudSun,
  wind: Wind,
  bot: Bot,
  tv: Tv,
  speaker: Speaker,
  camera: Camera,
  arm: Armchair,
  shade: SunDim,
  water: Droplets,
  humid: CloudRain,
  growlight: Lightbulb,
};

/** 各场景的事件注入器 */
const INJECTS: Record<SceneId, { key: string; label: string; delta: number | boolean }[]> = {
  dorm: [
    { key: "human", label: "有人进入", delta: true },
    { key: "human", label: "人离开", delta: false },
    { key: "temp", label: "室温 +5℃", delta: 5 },
    { key: "light", label: "关灯 -100lux", delta: -100 },
  ],
  home: [
    { key: "pm25", label: "雾霾入侵 +80", delta: 80 },
    { key: "hour", label: "时间跳到 23 点", delta: 9 },
  ],
  robot: [
    { key: "battery", label: "耗电 -40%", delta: -40 },
    { key: "smokeEvent", label: "巡检区烟雾", delta: true },
  ],
  greenhouse: [
    { key: "soil", label: "土壤干旱 -20", delta: -20 },
    { key: "temp", label: "热浪 +10℃", delta: 10 },
    { key: "light", label: "阴云 -4000lux", delta: -4000 },
  ],
};

type Props = NativeStackScreenProps<RootStackParamList, "Scene">;

function DeviceCard({ deviceId }: { deviceId: string }) {
  const device = useSimStore((s) => s.devices.find((d) => d.id === deviceId));
  const manualDevice = useSimStore((s) => s.manualDevice);
  const setDeviceLevel = useSimStore((s) => s.setDeviceLevel);

  if (!device) return null;
  const color = sceneColor(device.sceneId);
  const Icon = ICONS[device.icon] ?? Lightbulb;

  const status = [
    device.powered ? "运行中" : "已关闭",
    device.target !== undefined && device.powered ? `目标 ${device.target}℃` : "",
    device.meta?.battery !== undefined ? `电量 ${Math.round(Number(device.meta.battery))}%` : "",
    device.meta?.charging ? "充电中" : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card borderColor={device.powered ? color : undefined} style={styles.device}>
      <View style={styles.deviceHead}>
        <View
          style={[
            styles.deviceIcon,
            {
              backgroundColor: device.powered ? alpha(color, 0.15) : C.panel2,
            },
          ]}
        >
          <Icon size={15} color={device.powered ? color : C.dim} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.deviceName}>{device.name}</Text>
          <Text style={styles.deviceStatus}>{status}</Text>
        </View>
        <Toggle
          on={device.powered}
          color={color}
          onChange={(v) => manualDevice(device.id, v)}
        />
      </View>

      {device.level !== undefined ? (
        <View style={styles.levelRow}>
          <Slider
            style={{ flex: 1, height: 28 }}
            minimumValue={0}
            maximumValue={100}
            step={1}
            value={device.level}
            onValueChange={(v) => setDeviceLevel(device.id, Math.round(v))}
            minimumTrackTintColor={color}
            maximumTrackTintColor={C.line2}
            thumbTintColor={color}
          />
          <Text style={[mono, styles.levelValue]}>{Math.round(device.level)}%</Text>
        </View>
      ) : null}
    </Card>
  );
}

export default function SceneScreen({ route }: Props) {
  const sceneId = route.params.sceneId;
  const meta = SCENES.find((s) => s.id === sceneId);
  const envs = useSimStore((s) => s.envs);
  const devices = useSimStore((s) => s.devices);
  const inject = useSimStore((s) => s.inject);
  const clearOffsets = useSimStore((s) => s.clearOffsets);

  if (!meta) return null;
  const color = meta.color;
  const sceneEnvs = envs.filter((e) => e.sceneId === meta.id);
  const sceneDevices = devices.filter((d) => d.sceneId === meta.id);
  const running = sceneDevices.filter((d) => d.powered).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color }]}>{meta.name}</Text>
          <Text style={styles.desc}>{meta.desc}</Text>
        </View>
        <Chip label={`${sceneDevices.length} 台`} color={C.cyan} />
        <Chip label={`${running} 运行中`} color={C.blue} />
      </View>

      {/* 环境指标 */}
      <View style={{ gap: 8 }}>
        <PanelTitle>环境指标</PanelTitle>
        <View style={styles.grid}>
          {sceneEnvs.map((e) => {
            const ratio = Math.max(
              0,
              Math.min(1, (e.value - e.min) / (e.max - e.min || 1))
            );
            const text =
              e.key === "human"
                ? e.value > 0.5
                  ? "有人"
                  : "无人"
                : e.value.toFixed(e.value > 100 ? 0 : 1);
            return (
              <Card key={e.key} style={styles.envCard}>
                <View style={styles.envHead}>
                  <Text style={styles.envLabel}>{e.label}</Text>
                  <Text style={[mono, styles.envUnit]}>{e.unit}</Text>
                </View>
                <View style={styles.envBody}>
                  <Text style={[mono, styles.envValue, { color }]}>{text}</Text>
                  <Sparkline data={e.history} color={color} width={64} height={24} />
                </View>
                <View style={styles.bar}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${ratio * 100}%`, backgroundColor: color },
                    ]}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      </View>

      {/* 事件注入器 */}
      <Card>
        <PanelTitle>事件注入器 · 制造扰动触发联动</PanelTitle>
        <View style={styles.injectWrap}>
          {INJECTS[meta.id].map((inj) => (
            <Pressable
              key={inj.label}
              onPress={() => inject(meta.id, inj.key, inj.delta, inj.label)}
              style={({ pressed }) => [
                styles.btn,
                pressed && { borderColor: C.cyan },
              ]}
            >
              <Text style={styles.btnText}>{inj.label}</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => clearOffsets(meta.id)}
            style={({ pressed }) => [styles.btn, pressed && { borderColor: C.amber }]}
          >
            <Text style={[styles.btnText, { color: C.amber }]}>清除扰动</Text>
          </Pressable>
        </View>
      </Card>

      {/* 设备矩阵 */}
      <View style={{ gap: 8 }}>
        <PanelTitle>设备矩阵 · 手动控制</PanelTitle>
        {sceneDevices.map((d) => (
          <DeviceCard key={d.id} deviceId={d.id} />
        ))}
      </View>

      {/* 场景日志 */}
      <Card>
        <PanelTitle>本场景联动日志</PanelTitle>
        <View style={{ marginTop: 10 }}>
          <EventLog sceneId={meta.id} limit={10} />
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 18, fontWeight: "700", letterSpacing: 0.5 },
  desc: { fontSize: 10, color: C.dim, marginTop: 3 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  envCard: { width: "47.8%", flexGrow: 1, padding: 12 },
  envHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  envLabel: { fontSize: 10, color: C.dim },
  envUnit: { fontSize: 9, color: C.dim },
  envBody: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 4,
  },
  envValue: { fontSize: 20, fontWeight: "700" },
  bar: {
    height: 3,
    borderRadius: 2,
    backgroundColor: C.line2,
    marginTop: 8,
    overflow: "hidden",
  },
  barFill: { height: 3, borderRadius: 2 },
  injectWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  btn: {
    borderWidth: 1,
    borderColor: C.line2,
    backgroundColor: C.panel2,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  btnText: { fontSize: 11, color: C.text },
  device: { padding: 12 },
  deviceHead: { flexDirection: "row", alignItems: "center", gap: 9 },
  deviceIcon: {
    width: 30,
    height: 30,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  deviceName: { fontSize: 12, fontWeight: "600", color: C.text },
  deviceStatus: { fontSize: 9, color: C.dim, marginTop: 2 },
  levelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  levelValue: { fontSize: 9, color: C.dim, width: 34, textAlign: "right" },
});
