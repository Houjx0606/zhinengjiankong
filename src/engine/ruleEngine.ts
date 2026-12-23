import type { Condition, Device, EnvReading, Rule, RuleAction } from "../types";

/** 取条件当前实际值（按规则所属场景过滤环境，避免跨场景同名指标串扰） */
export function resolveValue(
  cond: Condition,
  devices: Device[],
  envs: EnvReading[],
  sceneId?: string
): number | boolean | undefined {
  if (cond.source === "env") {
    const e = envs.find((x) => x.key === cond.refKey && (!sceneId || x.sceneId === sceneId));
    return e?.value;
  }
  const d = devices.find((x) => x.id === cond.refKey);
  if (!d) return undefined;
  switch (cond.field) {
    case "powered":
      return d.powered;
    case "level":
      return d.level ?? 0;
    case "battery":
      return (d.meta?.battery as number) ?? 0;
    default:
      return undefined;
  }
}

/** 单条件求值 */
export function evalCondition(
  cond: Condition,
  devices: Device[],
  envs: EnvReading[],
  sceneId?: string
): boolean {
  const v = resolveValue(cond, devices, envs, sceneId);
  if (v === undefined) return false;
  const c = cond.compare;
  if (typeof v === "boolean" && typeof c === "boolean") {
    return cond.operator === "!=" ? v !== c : v === c;
  }
  const n = Number(v);
  const nc = Number(c);
  switch (cond.operator) {
    case ">":
      return n > nc;
    case "<":
      return n < nc;
    case ">=":
      return n >= nc;
    case "<=":
      return n <= nc;
    case "==":
      return n === nc;
    case "!=":
      return n !== nc;
  }
}

/** 规则整体求值 */
export function evalRule(rule: Rule, devices: Device[], envs: EnvReading[]): boolean {
  if (rule.conditions.length === 0) return false;
  const results = rule.conditions.map((c) => evalCondition(c, devices, envs, rule.sceneId));
  return rule.logic === "AND" ? results.every(Boolean) : results.some(Boolean);
}

/** 执行动作，返回更新后的设备列表 */
export function applyActions(devices: Device[], actions: RuleAction[]): Device[] {
  const next = devices.map((d) => ({ ...d, meta: { ...(d.meta ?? {}) } }));
  for (const a of actions) {
    const idx = next.findIndex((d) => d.id === a.deviceId);
    if (idx < 0) continue;
    const d = next[idx];
    if (a.action === "setPower") {
      d.powered = Boolean(a.value);
    } else if (a.action === "setLevel") {
      d.level = Math.max(0, Math.min(100, Number(a.value)));
    } else if (a.action === "setTarget") {
      d.target = Number(a.value);
    }
  }
  return next;
}

export function describeAction(a: RuleAction, devices: Device[]): string {
  const name = devices.find((d) => d.id === a.deviceId)?.name ?? a.deviceId;
  switch (a.action) {
    case "setPower":
      return `${name} ${a.value ? "开启" : "关闭"}`;
    case "setLevel":
      return `${name} 调至 ${a.value}%`;
    case "setTarget":
      return `${name} 目标设为 ${a.value}`;
  }
}
