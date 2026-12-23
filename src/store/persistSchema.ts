/**
 * 持久化数据结构与序列化/反序列化（纯函数，不依赖 React Native 运行时，可单测）。
 * 只保存“业务可恢复”的切片：设备、规则、日志、仿真时钟与倍速；
 * 环境读数保留最近 HISTORY_KEEP 个历史点，避免存档无限膨胀。
 */
import type { Device, EnvReading, LogEvent, Rule, SceneId } from "../types";

export const STORAGE_KEY = "smartscene.state.v1";
export const SCHEMA_VERSION = 1;
export const MAX_PERSISTED_LOGS = 50;
export const HISTORY_KEEP = 20;

export interface PersistedState {
  version: number;
  savedAt: number;
  devices: Device[];
  envs: EnvReading[];
  rules: Rule[];
  logs: LogEvent[];
  simTs: number;
  speed: 0 | 1 | 10 | 60;
}

export interface SnapshotInput {
  devices: Device[];
  envs: EnvReading[];
  rules: Rule[];
  logs: LogEvent[];
  simTs: number;
  speed: 0 | 1 | 10 | 60;
}

/** 归一化档位，越界值夹取到 0~100 */
const clampLevel = (v: unknown): number | undefined => {
  if (typeof v !== "number" || Number.isNaN(v)) return undefined;
  return Math.max(0, Math.min(100, Math.round(v)));
};

const isScene = (v: unknown): v is SceneId =>
  v === "dorm" || v === "home" || v === "robot" || v === "greenhouse";

const isSpeed = (v: unknown): v is 0 | 1 | 10 | 60 =>
  v === 0 || v === 1 || v === 10 || v === 60;

/** 组装待落盘的快照：裁剪历史点与日志条数 */
export function toSnapshot(input: SnapshotInput, now: number = Date.now()): PersistedState {
  return {
    version: SCHEMA_VERSION,
    savedAt: now,
    devices: input.devices.map((d) => ({
      ...d,
      meta: d.meta ? { ...d.meta } : undefined,
    })),
    envs: input.envs.map((e) => ({
      ...e,
      history: e.history.slice(-HISTORY_KEEP),
    })),
    rules: input.rules.map((r) => ({ ...r })),
    logs: input.logs.slice(0, MAX_PERSISTED_LOGS),
    simTs: Number.isFinite(input.simTs) ? input.simTs : 0,
    speed: isSpeed(input.speed) ? input.speed : 1,
  };
}

/** 从存档字符串还原；数据损坏、版本不符或结构异常时返回 null，由调用方回落预置数据 */
export function fromSnapshot(raw: string | null, now: number = Date.now()): PersistedState | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const obj = parsed as Partial<PersistedState>;
  if (obj.version !== SCHEMA_VERSION) return null;
  if (!Array.isArray(obj.devices) || !Array.isArray(obj.envs) || !Array.isArray(obj.rules)) {
    return null;
  }

  const devices = obj.devices
    .filter((d): d is Device => !!d && typeof d.id === "string" && isScene(d.sceneId))
    .map((d) => ({ ...d, level: clampLevel(d.level), powered: Boolean(d.powered) }));

  const envs = obj.envs
    .filter((e): e is EnvReading => !!e && typeof e.key === "string" && isScene(e.sceneId))
    .map((e) => ({
      ...e,
      value: typeof e.value === "number" && Number.isFinite(e.value) ? e.value : e.min,
      history: Array.isArray(e.history)
        ? e.history.filter((n) => typeof n === "number" && Number.isFinite(n)).slice(-HISTORY_KEEP)
        : [],
    }));

  const rules = obj.rules
    .filter((r): r is Rule => !!r && typeof r.id === "string" && Array.isArray(r.conditions))
    .map((r) => ({
      ...r,
      enabled: Boolean(r.enabled),
      logic: r.logic === "OR" ? ("OR" as const) : ("AND" as const),
      conditions: Array.isArray(r.conditions) ? r.conditions : [],
      actions: Array.isArray(r.actions) ? r.actions : [],
      cooldownSec: typeof r.cooldownSec === "number" ? r.cooldownSec : 0,
    }));

  const logs = Array.isArray(obj.logs)
    ? obj.logs
        .filter((l): l is LogEvent => !!l && typeof l.id === "string")
        .slice(0, MAX_PERSISTED_LOGS)
    : [];

  return {
    version: SCHEMA_VERSION,
    savedAt: typeof obj.savedAt === "number" ? obj.savedAt : now,
    devices,
    envs,
    rules,
    logs,
    simTs: typeof obj.simTs === "number" && Number.isFinite(obj.simTs) ? obj.simTs : 0,
    speed: isSpeed(obj.speed) ? obj.speed : 1,
  };
}
