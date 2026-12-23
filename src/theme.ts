import { Platform, TextStyle } from "react-native";

/** SCADA 深色中控台配色（与 Web 端保持一致） */
export const C = {
  bg: "#0B0F14",
  panel: "#11161D",
  panel2: "#151C25",
  line: "#1F2937",
  line2: "#2A3646",
  text: "#D7E0EA",
  dim: "#7C8DA1",
  cyan: "#35E0C8",
  red: "#FF5C5C",
  amber: "#F5A524",
  blue: "#4DA3FF",
  magenta: "#E05CD7",
  green: "#3DD68C",
};

const MONO_FAMILY = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
}) as string;

/** 等宽数字字体（对齐 Web 端 JetBrains Mono 的读数观感） */
export const mono: TextStyle = { fontFamily: MONO_FAMILY };

/** 给十六进制颜色加透明度，用于 chip / 光晕底色 */
export function alpha(hex: string, a: number): string {
  const v = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${v}`;
}

/** 模拟时钟 mm:ss */
export function fmtClock(ts: number): string {
  const total = Math.floor(ts);
  const m = String(Math.floor(total / 60) % 60).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/** 日志时间戳 hh:mm（模拟时间） */
export function fmtLogTs(ts: number): string {
  const totalMin = Math.floor(ts / 60);
  const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const m = String(totalMin % 60).padStart(2, "0");
  return `${h}:${m}`;
}
