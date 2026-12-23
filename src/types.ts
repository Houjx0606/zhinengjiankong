export type SceneId = "dorm" | "home" | "robot" | "greenhouse";

export interface Device {
  id: string;
  sceneId: SceneId;
  name: string;
  icon: string; // lucide 图标名，在组件层映射
  online: boolean;
  powered: boolean;
  level?: number; // 0-100 档位
  target?: number; // 目标温度等
  meta?: Record<string, number | boolean>;
}

export interface EnvReading {
  key: string;
  sceneId: SceneId;
  label: string;
  unit: string;
  value: number;
  min: number; // 展示下限
  max: number; // 展示上限
  offset?: number; // 注入的持久偏移（阴云/雾霾等扰动）
  history: number[];
}

export type Operator = ">" | "<" | ">=" | "<=" | "==" | "!=";

export interface Condition {
  id: string;
  source: "env" | "device";
  refKey: string; // 环境 key 或设备 id
  field: string; // value | powered | level | battery
  operator: Operator;
  compare: number | boolean;
}

export type ActionType = "setPower" | "setLevel" | "setTarget";

export interface RuleAction {
  deviceId: string;
  action: ActionType;
  value: number | boolean;
}

export interface Rule {
  id: string;
  sceneId: SceneId;
  name: string;
  enabled: boolean;
  logic: "AND" | "OR";
  conditions: Condition[];
  actions: RuleAction[];
  cooldownSec: number;
  lastFiredAt?: number;
}

export type LogLevel = "rule" | "manual" | "inject" | "info";

export interface LogEvent {
  id: string;
  simTs: number;
  sceneId: SceneId;
  level: LogLevel;
  message: string;
}

export interface SceneMeta {
  id: SceneId;
  name: string;
  color: string; // 场景主题色（tailwind hex）
  desc: string;
}
