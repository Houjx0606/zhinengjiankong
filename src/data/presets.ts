import type { Device, EnvReading, Rule, SceneMeta } from "../types";

export const SCENES: SceneMeta[] = [
  { id: "dorm", name: "智能宿舍", color: "#F5A524", desc: "温控照明 · 人体感应 · 安防联动" },
  { id: "home", name: "智能家居", color: "#4DA3FF", desc: "空气净化 · 窗帘照明 · 就寝模式" },
  { id: "robot", name: "虚拟机器人", color: "#E05CD7", desc: "电量调度 · 自动回充 · 巡检监控" },
  { id: "greenhouse", name: "智能温室", color: "#3DD68C", desc: "滴灌通风 · 遮阳补光 · CO₂ 调节" },
];

export const sceneColor = (id: string) => SCENES.find((s) => s.id === id)?.color ?? "#35E0C8";

const env = (
  sceneId: EnvReading["sceneId"],
  key: string,
  label: string,
  unit: string,
  value: number,
  min: number,
  max: number
): EnvReading => ({ key, sceneId, label, unit, value, min, max, history: [] });

export const initialDevices: Device[] = [
  // ---- 智能宿舍 ----
  { id: "dorm_light_main", sceneId: "dorm", name: "顶灯", icon: "light", online: true, powered: false, level: 80 },
  { id: "dorm_light_desk", sceneId: "dorm", name: "台灯", icon: "light", online: true, powered: false, level: 60 },
  { id: "dorm_ac", sceneId: "dorm", name: "空调", icon: "ac", online: true, powered: false, target: 26 },
  { id: "dorm_plug", sceneId: "dorm", name: "智能插座", icon: "plug", online: true, powered: true },
  { id: "dorm_fan", sceneId: "dorm", name: "风扇", icon: "fan", online: true, powered: false, level: 40 },
  { id: "dorm_door", sceneId: "dorm", name: "门窗磁", icon: "door", online: true, powered: true, meta: { open: false } },
  { id: "dorm_smoke", sceneId: "dorm", name: "烟雾报警器", icon: "smoke", online: true, powered: true },
  // ---- 智能家居 ----
  { id: "home_light_main", sceneId: "home", name: "客厅主灯", icon: "light", online: true, powered: true, level: 70 },
  { id: "home_curtain", sceneId: "home", name: "电动窗帘", icon: "curtain", online: true, powered: true, level: 100 },
  { id: "home_purifier", sceneId: "home", name: "空气净化器", icon: "wind", online: true, powered: false, level: 50 },
  { id: "home_robotvac", sceneId: "home", name: "扫地机器人", icon: "bot", online: true, powered: false, meta: { battery: 80 } },
  { id: "home_tv", sceneId: "home", name: "电视", icon: "tv", online: true, powered: false },
  { id: "home_speaker", sceneId: "home", name: "音箱", icon: "speaker", online: true, powered: false },
  // ---- 虚拟机器人 ----
  { id: "robot_main", sceneId: "robot", name: "巡检机器人", icon: "bot", online: true, powered: true, meta: { battery: 46, x: 30, y: 20, charging: false } },
  { id: "robot_pile", sceneId: "robot", name: "充电桩", icon: "plug", online: true, powered: false },
  { id: "robot_cam", sceneId: "robot", name: "巡检摄像头", icon: "camera", online: true, powered: true },
  { id: "robot_arm", sceneId: "robot", name: "机械臂", icon: "arm", online: true, powered: false },
  // ---- 智能温室 ----
  { id: "gh_shade", sceneId: "greenhouse", name: "遮阳棚", icon: "shade", online: true, powered: true, level: 30 },
  { id: "gh_pump", sceneId: "greenhouse", name: "滴灌水泵", icon: "water", online: true, powered: false },
  { id: "gh_fan", sceneId: "greenhouse", name: "通风扇", icon: "fan", online: true, powered: false },
  { id: "gh_growlight", sceneId: "greenhouse", name: "补光灯", icon: "light", online: true, powered: false, level: 50 },
  { id: "gh_humid", sceneId: "greenhouse", name: "加湿器", icon: "humid", online: true, powered: false },
];

export const initialEnv: EnvReading[] = [
  // 宿舍
  env("dorm", "temp", "室内温度", "°C", 26.5, 10, 40),
  env("dorm", "humidity", "湿度", "%", 55, 20, 90),
  env("dorm", "light", "光照", "lux", 120, 0, 800),
  env("dorm", "human", "人体存在", "人", 0, 0, 1),
  // 家居
  env("home", "pm25", "PM2.5", "μg/m³", 45, 0, 200),
  env("home", "bright", "室内亮度", "%", 60, 0, 100),
  env("home", "hour", "时钟", "时", 14, 0, 24),
  // 机器人
  env("robot", "battery", "机器人电量", "%", 46, 0, 100),
  env("robot", "smokeEvent", "巡检区烟雾", "级", 0, 0, 1),
  // 温室
  env("greenhouse", "soil", "土壤湿度", "%", 42, 0, 100),
  env("greenhouse", "temp", "空气温度", "°C", 28, 10, 50),
  env("greenhouse", "humidity", "空气湿度", "%", 60, 20, 100),
  env("greenhouse", "light", "光照", "lux", 6000, 0, 20000),
  env("greenhouse", "co2", "CO₂", "ppm", 600, 300, 1500),
];

const cid = () => Math.random().toString(36).slice(2, 9);

export const initialRules: Rule[] = [
  {
    id: "rule_dorm_light",
    sceneId: "dorm",
    name: "人来灯亮",
    enabled: true,
    logic: "AND",
    cooldownSec: 30,
    conditions: [
      { id: cid(), source: "env", refKey: "human", field: "value", operator: "==", compare: 1 },
      { id: cid(), source: "env", refKey: "light", field: "value", operator: "<", compare: 50 },
    ],
    actions: [{ deviceId: "dorm_light_main", action: "setPower", value: true }],
  },
  {
    id: "rule_dorm_ac",
    sceneId: "dorm",
    name: "高温防暑",
    enabled: true,
    logic: "AND",
    cooldownSec: 60,
    conditions: [
      { id: cid(), source: "env", refKey: "temp", field: "value", operator: ">", compare: 28 },
    ],
    actions: [
      { deviceId: "dorm_ac", action: "setPower", value: true },
      { deviceId: "dorm_ac", action: "setTarget", value: 26 },
    ],
  },
  {
    id: "rule_home_purifier",
    sceneId: "home",
    name: "空气净化",
    enabled: true,
    logic: "AND",
    cooldownSec: 60,
    conditions: [
      { id: cid(), source: "env", refKey: "pm25", field: "value", operator: ">", compare: 75 },
    ],
    actions: [
      { deviceId: "home_purifier", action: "setPower", value: true },
      { deviceId: "home_purifier", action: "setLevel", value: 80 },
    ],
  },
  {
    id: "rule_home_night",
    sceneId: "home",
    name: "就寝模式",
    enabled: true,
    logic: "AND",
    cooldownSec: 300,
    conditions: [
      { id: cid(), source: "env", refKey: "hour", field: "value", operator: ">=", compare: 23 },
    ],
    actions: [
      { deviceId: "home_tv", action: "setPower", value: false },
      { deviceId: "home_light_main", action: "setPower", value: false },
      { deviceId: "home_curtain", action: "setLevel", value: 0 },
    ],
  },
  {
    id: "rule_robot_charge",
    sceneId: "robot",
    name: "低电自动回充",
    enabled: true,
    logic: "AND",
    cooldownSec: 120,
    conditions: [
      { id: cid(), source: "env", refKey: "battery", field: "value", operator: "<", compare: 20 },
    ],
    actions: [
      { deviceId: "robot_pile", action: "setPower", value: true },
      { deviceId: "robot_main", action: "setPower", value: true },
    ],
  },
  {
    id: "rule_gh_irrigate",
    sceneId: "greenhouse",
    name: "干旱灌溉",
    enabled: true,
    logic: "AND",
    cooldownSec: 90,
    conditions: [
      { id: cid(), source: "env", refKey: "soil", field: "value", operator: "<", compare: 30 },
    ],
    actions: [{ deviceId: "gh_pump", action: "setPower", value: true }],
  },
  {
    id: "rule_gh_cool",
    sceneId: "greenhouse",
    name: "高温通风",
    enabled: true,
    logic: "AND",
    cooldownSec: 90,
    conditions: [
      { id: cid(), source: "env", refKey: "temp", field: "value", operator: ">", compare: 35 },
    ],
    actions: [
      { deviceId: "gh_fan", action: "setPower", value: true },
      { deviceId: "gh_shade", action: "setLevel", value: 100 },
    ],
  },
  {
    id: "rule_gh_light",
    sceneId: "greenhouse",
    name: "弱光补光",
    enabled: true,
    logic: "AND",
    cooldownSec: 60,
    conditions: [
      { id: cid(), source: "env", refKey: "light", field: "value", operator: "<", compare: 4000 },
    ],
    actions: [{ deviceId: "gh_growlight", action: "setPower", value: true }],
  },
];
