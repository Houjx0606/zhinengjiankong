# 智能场景中控 · Smart Scene IoT Console

> 基于 **React Native + Expo** 的智能场景规则编排与交互仿真移动端应用，覆盖 **智能宿舍 / 智能家居 / 虚拟机器人 / 智能温室** 四大场景，支持设备控制、环境监测、规则编排与仿真运行。

---

## 一、项目介绍

「智能场景中控」是一个面向教学与演示的物联网仿真应用。它将多个典型智能场景的设备、环境传感器与自动化规则统一建模，通过移动端界面直观地展示"感知 → 决策 → 执行"的完整闭环：

- **设备层**：灯、空调、窗帘、扫地机器人、巡检机器人、滴灌水泵、通风扇等可交互设备；
- **感知层**：温度、湿度、光照、PM2.5、CO₂、人体存在等环境读数，带实时历史曲线；
- **决策层**：内置 IF-THEN 规则引擎，可在界面上可视化编排、启停规则；
- **执行层**：规则命中后自动联动设备，并在事件日志中留痕；
- **持久层**：设备状态、规则配置、事件日志与仿真时钟自动落盘，重启应用自动恢复现场。

应用采用 Zustand 做状态管理，逻辑层（类型定义 / 场景预设 / 规则引擎 / 仿真状态）与 UI 层解耦，因此同一套业务逻辑同时驱动 Web 端与 Android 端。

## 二、功能说明

| 模块 | 说明 |
| --- | --- |
| 🏠 **四大场景** | 智能宿舍（温控照明·人体感应·安防联动）、智能家居（空气净化·窗帘照明·就寝模式）、虚拟机器人（电量调度·自动回充·巡检监控）、智能温室（滴灌通风·遮阳补光·CO₂ 调节） |
| 📊 **仪表盘** | 概览各场景在线设备数、告警数、关键环境指标，快速掌握全局状态 |
| 🎛 **场景控制** | 按场景查看与操控设备（开关、亮度、温度目标值等），实时刷新设备状态 |
| 🌡 **环境监测** | 各场景环境读数实时更新，附带 Sparkline 历史趋势曲线 |
| ⚙️ **规则编排** | 可视化增删改查自动化规则（条件 → 动作），可单独启停，即时生效于仿真 |
| 📜 **事件日志** | 记录规则触发、设备动作、仿真事件，便于排查与演示 |
| 💾 **本地持久化** | 设备状态、规则启停、日志与仿真时钟自动保存到本机（AsyncStorage），异常退出后重进可恢复到上次状态 |

应用底部为四 Tab 导航：**仪表盘 / 场景 / 规则 / 控制台**。

### 数据持久化设计

| 关键点 | 做法 |
| --- | --- |
| 存储介质 | `@react-native-async-storage/async-storage`（键值文本存储，单键 `smartscene.state.v1`） |
| 存档内容 | 设备状态（开关/档位）、规则配置（含启停）、事件日志（最近 50 条）、仿真时钟、倍速 |
| 体积控制 | 环境读数只保留最近 20 个历史点，日志只留 50 条；实测 22 设备 + 14 读数 + 8 规则全量存档 ≈ 10 KB |
| 写入策略 | 状态变化节流 2 s 落盘一次（仿真每 500 ms 就 `set()` 一次，全量写会拖慢主线程）；切后台/退出时立即 flush |
| 恢复策略 | 启动时先 `hydrate()` 读档，成功则整体覆盖预置数据并写一条"已从本地存档恢复"日志；无档/损坏/版本不符则回落预置数据 |
| 容错 | 存档解析失败、字段缺失、档位越界（夹取 0~100）、版本号不匹配均不抛异常，保证应用始终可启动 |

## 三、运行截图

> 以下为安卓端真机运行画面（深色主题）。点击任一图片可查看大图。

### 主界面

| 总览驾驶舱 | 规则编排器 |
| :---: | :---: |
| ![总览驾驶舱](screenshots/01-dashboard.jpg) | ![规则编排器](screenshots/06-rules.jpg) |

| 仿真控制台 |
| :---: |
| ![仿真控制台](screenshots/07-console.jpg) |

### 四大场景

| 智能宿舍 | 智能家居 |
| :---: | :---: |
| ![智能宿舍](screenshots/02-scene-dorm.jpg) | ![智能家居](screenshots/03-scene-home.jpg) |

| 虚拟机器人 | 智能温室 |
| :---: | :---: |
| ![虚拟机器人](screenshots/04-scene-robot.jpg) | ![智能温室](screenshots/05-scene-greenhouse.jpg) |

## 四、开发环境

| 类别 | 版本 / 说明 |
| --- | --- |
| 语言 | TypeScript |
| 框架 | React Native 0.88 · Expo SDK 58 |
| 状态管理 | Zustand |
| 本地存储 | @react-native-async-storage/async-storage |
| 导航 | React Navigation（Bottom Tabs + Native Stack） |
| 图标 | lucide-react-native |
| JDK | 17（构建工具链） |
| Android SDK | compileSdk 37 · build-tools 37.0.0 · minSdk 24 · targetSdk 36 |
| NDK | 27.1.12297006 |
| CMake | 3.31.6（新架构 Native 编译） |
| 包名 | `com.smartscene.iot` |
| 架构 | 新架构（newArchEnabled = true）· Hermes 引擎 |

## 五、运行方式

### 方式一：直接安装（最快）

仓库已附带构建好的安装包，直接下载安装到安卓手机即可：

```
releases/app-release.apk
```

> 手机需开启「允许安装未知来源应用」。

### 方式二：本地开发预览（实时热更新）

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm start

# 3. 安卓手机连电脑（开启 USB 调试），在项目根目录执行
npm run android
```

改完 `src/` 下的代码保存后，手机上会秒级自动刷新（Fast Refresh）。

### 方式三：本地构建 Release APK

```bash
# 1. 安装依赖
npm install

# 2. 生成 Android 原生工程（首次或原生配置变更时）
npx expo prebuild --platform android

# 3. 配置 SDK 路径：在 android/local.properties 中写入
#    sdk.dir=C:\\Android\\Sdk

# 4. 构建 Release 包
cd android
./gradlew assembleRelease
```

构建产物位于：

```
android/app/build/outputs/apk/release/app-release.apk
```

## 六、项目结构

```
smart-home-rn/
├── App.tsx                  # 应用入口（导航容器）
├── app.json                 # Expo 配置（应用名、包名、图标等）
├── src/
│   ├── types.ts             # 类型定义（设备/环境/规则/场景）
│   ├── data/
│   │   └── presets.ts       # 四大场景的设备与环境初始预设
│   ├── engine/
│   │   └── ruleEngine.ts    # IF-THEN 规则匹配与执行引擎
│   ├── store/
│   │   ├── simStore.ts      # Zustand 仿真状态（设备/环境/规则/日志）
│   │   ├── persist.ts       # AsyncStorage 读写 + 节流落盘
│   │   └── persistSchema.ts # 存档结构、序列化与反序列化（含校验与容错）
│   ├── components/          # 通用组件（卡片、开关、滑块、趋势图等）
│   ├── screens/             # 四个主屏幕（仪表盘/场景/规则/控制台）
│   ├── navigation.ts        # 底部 Tab 导航配置
│   └── theme.ts             # 主题（深色配色）
├── android/                 # 原生 Android 工程（可直接构建）
├── releases/
│   └── app-release.apk      # 已构建的安装包
└── screenshots/             # 运行截图
```
