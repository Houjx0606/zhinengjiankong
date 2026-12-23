import { create } from "zustand";
import type { Device, EnvReading, LogEvent, LogLevel, Rule, SceneId } from "../types";
import { initialDevices, initialEnv, initialRules } from "../data/presets";
import { applyActions, describeAction, evalRule } from "../engine/ruleEngine";
import { loadPersisted, savePersisted } from "./persist";

let eventSeq = 0;
const mkEvent = (sceneId: SceneId, level: LogLevel, message: string, simTs: number): LogEvent => ({
  id: `evt_${Date.now()}_${eventSeq++}`,
  simTs,
  sceneId,
  level,
  message,
});

const HISTORY_LEN = 60;

export interface SimState {
  devices: Device[];
  envs: EnvReading[];
  rules: Rule[];
  logs: LogEvent[];
  simTs: number; // 模拟时钟（秒）
  speed: 0 | 1 | 10 | 60;
  running: boolean;
  hydrated: boolean; // 本地存档是否已尝试载入（载入完成前不启动时钟）

  hydrate: () => Promise<void>;
  resetAll: () => Promise<void>;
  setSpeed: (s: 0 | 1 | 10 | 60) => void;
  toggleRule: (id: string) => void;
  upsertRule: (rule: Rule) => void;
  deleteRule: (id: string) => void;
  manualDevice: (deviceId: string, powered: boolean) => void;
  setDeviceLevel: (deviceId: string, level: number) => void;
  inject: (sceneId: SceneId, envKey: string, delta: number | boolean, label: string) => void;
  clearLogs: () => void;
  clearOffsets: (sceneId?: SceneId) => void;
  tick: (realDtSec: number) => void;
}

/** 设备开启强度比例（0-1），未开启为 0 */
const levelRatio = (d: Device | undefined) => (d?.powered ? (d.level ?? 50) / 100 : 0);

/** 环境漂移 + 设备反馈，返回新的 envs */
function driftEnvs(envs: EnvReading[], devices: Device[], simTs: number, dt: number): EnvReading[] {
  const dev = (id: string) => devices.find((d) => d.id === id);
  const jitter = (amp: number) => (Math.random() - 0.5) * amp;

  return envs.map((e) => {
    let v = e.value;
    switch (e.key) {
      case "temp": {
        v += jitter(0.15) * dt;
        // 自然基线 + 注入偏移（热浪等）
        const base = e.sceneId === "dorm" ? 26.5 : 28;
        v += (base + (e.offset ?? 0) - v) * 0.05 * dt;
        if (e.sceneId === "dorm") {
          // 空调：向 target 收敛，速率随档位
          const ac = dev("dorm_ac");
          const fan = dev("dorm_fan");
          if (ac?.powered) v += ((ac.target ?? 26) - v) * (0.03 + 0.05 * levelRatio(ac)) * dt;
          if (fan?.powered) v += (24 - v) * 0.04 * levelRatio(fan) * dt; // 风扇加速降温
        }
        if (e.sceneId === "greenhouse") {
          const fan = dev("gh_fan");
          if (fan?.powered) v += (30 - v) * (0.02 + 0.03 * levelRatio(fan)) * dt;
        }
        break;
      }
      case "humidity": {
        v += jitter(0.4) * dt;
        const base = e.sceneId === "dorm" ? 55 : 60;
        v += (base + (e.offset ?? 0) - v) * 0.01 * dt;
        if (e.sceneId === "greenhouse") {
          const hum = dev("gh_humid");
          if (hum?.powered) v += 1.0 * levelRatio(hum) * dt; // 加湿器提升湿度
        }
        break;
      }
      case "light": {
        if (e.sceneId === "dorm") {
          v += jitter(2) * dt;
          // 主灯：目标亮度 = 400 × 档位比例
          const main = dev("dorm_light_main");
          const desk = dev("dorm_light_desk");
          const target = 400 * levelRatio(main) + 150 * levelRatio(desk);
          v += (target - v) * 0.08 * dt;
        } else if (e.sceneId === "greenhouse") {
          // 补光灯开启时：光照稳定由室内补光决定（固定区间，不随昼夜/阴云波动）
          // 补光灯关闭时：光照由自然光（昼夜×遮阳+阴云偏移）决定
          const hour = envs.find((x) => x.key === "hour")?.value ?? 12;
          const day = Math.max(0, Math.sin(((hour - 6) / 24) * Math.PI * 2));
          const shade = dev("gh_shade");
          const openRatio = 1 - levelRatio(shade); // 遮阳 level 越高，进光越少
          const grow = dev("gh_growlight");
          let target: number;
          if (grow?.powered) {
            // 纯室内光源：光照 = 补光档位对应的固定值（3000~6000lux），稳定不漂移
            target = 6000 * levelRatio(grow);
          } else {
            // 无补光：自然光基线（昼夜×遮阳+阴云偏移）
            target = Math.max(0, (4000 + 2000 * day) * (0.5 + 0.5 * openRatio) + (e.offset ?? 0));
          }
          v += (target - v) * 0.1 * dt;
        }
        break;
      }
      case "human":
        // 人体存在为状态量，保持注入值，不自动衰减
        break;
      case "pm25": {
        v += jitter(2) * dt;
        v += (45 + (e.offset ?? 0) - v) * 0.01 * dt; // 基线 + 雾霾偏移
        const purifier = dev("home_purifier");
        if (purifier?.powered) v -= 2.0 * levelRatio(purifier) * dt; // 净化速率随档位
        break;
      }
      case "bright": {
        // 室内亮度：由窗帘开合 + 主灯共同决定
        const curtain = dev("home_curtain");
        const light = dev("home_light_main");
        const targetBright = 60 * levelRatio(curtain) + 40 * levelRatio(light);
        v += (targetBright - v) * 0.05 * dt;
        break;
      }
      case "hour": {
        v = (v + (dt / 60) * 24) % 24; // 1 模拟秒 ≈ 4 分钟
        break;
      }
      case "battery": {
        // 机器人电量：仅本体开启时耗电，关闭不掉电；充电桩开启且<100时回充
        const robot = dev("robot_main");
        const pile = dev("robot_pile");
        const charging = Boolean(pile?.powered && v < 100);
        if (charging) v += 2.0 * dt;
        else if (robot?.powered) v -= 0.15 * dt; // 运行耗电
        // 扫地机电量同步（家居场景）
        v = Math.max(0, Math.min(100, v));
        break;
      }
      case "smokeEvent":
        if (v > 0) v = Math.max(0, v - 0.05 * dt);
        break;
      case "soil": {
        v += jitter(0.3) * dt;
        v += (42 + (e.offset ?? 0) - v) * 0.05 * dt; // 基线 + 干旱偏移
        const pump = dev("gh_pump");
        if (pump?.powered) v += 1.5 * levelRatio(pump) * dt; // 灌溉速率随档位
        break;
      }
      case "co2":
        v += jitter(5) * dt;
        break;
    }
    v = Math.max(e.min, Math.min(e.max, v));
    const history = [...e.history, v].slice(-HISTORY_LEN);
    return { ...e, value: v, history };
  });
}

export const useSimStore = create<SimState>((set, get) => ({
  devices: initialDevices,
  envs: initialEnv,
  rules: initialRules,
  logs: [mkEvent("dorm", "info", "仿真系统初始化完成，等待时钟启动", 0)],
  simTs: 0,
  speed: 1,
  running: true,
  hydrated: false,

  /** 启动时载入存档：成功则整体恢复，失败/无档则沿用预置数据 */
  hydrate: async () => {
    const saved = await loadPersisted();
    if (saved) {
      set({
        devices: saved.devices,
        envs: saved.envs,
        rules: saved.rules,
        logs: [
          mkEvent("dorm", "info", `已从本地存档恢复：存档时间 ${new Date(saved.savedAt).toLocaleString()}`, 0),
          ...saved.logs,
        ].slice(0, 200),
        simTs: saved.simTs,
        speed: saved.speed,
        running: saved.speed > 0,
        hydrated: true,
      });
      return;
    }
    set({ hydrated: true });
  },

  /** 恢复到预置初始状态，并清空存档 */
  resetAll: async () => {
    set({
      devices: initialDevices,
      envs: initialEnv,
      rules: initialRules,
      logs: [mkEvent("dorm", "info", "已恢复出厂设置，预置数据已重新载入", 0)],
      simTs: 0,
      speed: 1,
      running: true,
      hydrated: true,
    });
    await savePersisted({
      devices: initialDevices,
      envs: initialEnv,
      rules: initialRules,
      logs: [],
      simTs: 0,
      speed: 1,
    });
  },

  setSpeed: (s) => set({ speed: s, running: s > 0 }),

  toggleRule: (id) =>
    set((st) => ({
      rules: st.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    })),

  upsertRule: (rule) =>
    set((st) => {
      const exists = st.rules.some((r) => r.id === rule.id);
      return {
        rules: exists ? st.rules.map((r) => (r.id === rule.id ? rule : r)) : [...st.rules, rule],
      };
    }),

  deleteRule: (id) => set((st) => ({ rules: st.rules.filter((r) => r.id !== id) })),

  manualDevice: (deviceId, powered) =>
    set((st) => {
      const dev = st.devices.find((d) => d.id === deviceId);
      const devices = st.devices.map((d) => (d.id === deviceId ? { ...d, powered } : d));
      const log = dev
        ? [mkEvent(dev.sceneId, "manual", `手动控制 · ${dev.name} ${powered ? "开启" : "关闭"}`, st.simTs), ...st.logs].slice(0, 200)
        : st.logs;
      return { devices, logs: log };
    }),

  setDeviceLevel: (deviceId, level) =>
    set((st) => ({
      devices: st.devices.map((d) => (d.id === deviceId ? { ...d, level } : d)),
    })),

  inject: (sceneId, envKey, delta, label) =>
    set((st) => {
      const envs = st.envs.map((e) => {
        if (e.sceneId !== sceneId || e.key !== envKey) return e;
        if (typeof delta === "number") {
          // 数字偏移：写入 offset，漂移目标会叠加该偏移，持续生效
          const offset = (e.offset ?? 0) + delta;
          return { ...e, offset };
        }
        // 布尔状态：直接置位（人体存在/烟雾）
        return { ...e, value: delta ? 1 : 0 };
      });
      return {
        envs,
        logs: [mkEvent(sceneId, "inject", `注入扰动 · ${label}`, st.simTs), ...st.logs].slice(0, 200),
      };
    }),

  clearLogs: () => set({ logs: [] }),

  clearOffsets: (sceneId?: SceneId) =>
    set((st) => ({
      envs: st.envs.map((e) => (sceneId && e.sceneId !== sceneId ? e : { ...e, offset: 0 })),
      logs: [mkEvent(sceneId ?? "dorm", "info", "已清除环境扰动偏移", st.simTs), ...st.logs].slice(0, 200),
    })),

  tick: (realDtSec) => {
    const st = get();
    if (!st.running || !st.hydrated) return;
    const simDt = realDtSec * st.speed; // 模拟秒
    const simTs = st.simTs + simDt;

    // 1) 环境漂移
    let envs = driftEnvs(st.envs, st.devices, simTs, simDt);

    // 2) 规则求值 + 执行
    let devices = st.devices;
    const newLogs: LogEvent[] = [];
    const rules = st.rules.map((r) => ({ ...r }));
    for (const r of rules) {
      if (!r.enabled) continue;
      const passed = evalRule(r, devices, envs);
      if (passed && (r.lastFiredAt === undefined || simTs - r.lastFiredAt >= r.cooldownSec)) {
        devices = applyActions(devices, r.actions);
        r.lastFiredAt = simTs;
        const actionDesc = r.actions.map((a) => describeAction(a, devices)).join("；");
        newLogs.push(mkEvent(r.sceneId, "rule", `规则触发「${r.name}」→ ${actionDesc}`, simTs));
      }
    }

    // 3) 机器人充电状态同步
    devices = devices.map((d) => {
      if (d.id !== "robot_main") return d;
      const pileOn = devices.find((p) => p.id === "robot_pile")?.powered;
      const battery = envs.find((e) => e.key === "battery")?.value ?? 50;
      return { ...d, meta: { ...(d.meta ?? {}), charging: Boolean(pileOn && battery < 100) } };
    });

    set({
      devices,
      envs,
      rules,
      simTs,
      logs: [...newLogs.reverse(), ...st.logs].slice(0, 200),
    });
  },
}));
