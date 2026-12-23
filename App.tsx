import { useEffect, useRef } from "react";
import { AppState, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DefaultTheme, Theme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Gauge, LayoutDashboard, Workflow } from "lucide-react-native";
import { useSimStore } from "./src/store/simStore";
import { createThrottledSaver } from "./src/store/persist";
import type { RootStackParamList, TabsParamList } from "./src/navigation";
import { C } from "./src/theme";
import DashboardScreen from "./src/screens/DashboardScreen";
import SceneScreen from "./src/screens/SceneScreen";
import RulesScreen from "./src/screens/RulesScreen";
import ConsoleScreen from "./src/screens/ConsoleScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabsParamList>();

const NAV_THEME: Theme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: C.cyan,
    background: C.bg,
    card: C.panel,
    text: C.text,
    border: C.line,
    notification: C.amber,
  },
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: C.panel },
        headerTitleStyle: { fontSize: 15, fontWeight: "700", letterSpacing: 0.6 },
        headerTintColor: C.text,
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: C.panel,
          borderTopColor: C.line,
          height: 58,
        },
        tabBarActiveTintColor: C.cyan,
        tabBarInactiveTintColor: C.dim,
        tabBarLabelStyle: { fontSize: 10, marginBottom: 6 },
        tabBarIconStyle: { marginTop: 4 },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: "总览驾驶舱",
          tabBarLabel: "总览",
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size - 4} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Rules"
        component={RulesScreen}
        options={{
          title: "规则编排器",
          tabBarLabel: "规则",
          tabBarIcon: ({ color, size }) => <Workflow size={size - 4} color={color} />,
        }}
      />
      <Tab.Screen
        name="Console"
        component={ConsoleScreen}
        options={{
          title: "仿真控制台",
          tabBarLabel: "控制台",
          tabBarIcon: ({ color, size }) => <Gauge size={size - 4} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const tick = useSimStore((s) => s.tick);
  const hydrated = useSimStore((s) => s.hydrated);
  const lastTs = useRef<number>(Date.now());

  // 启动：先从本地存档恢复状态，再启动仿真时钟
  useEffect(() => {
    void useSimStore.getState().hydrate();
  }, []);

  // 仿真时钟：每 500ms 推进一步（与 Web 端 tick 语义一致）
  useEffect(() => {
    if (!hydrated) return;
    lastTs.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const realDt = Math.min(1, (now - lastTs.current) / 1000);
      lastTs.current = now;
      tick(realDt);
    }, 500);
    return () => clearInterval(id);
  }, [tick, hydrated]);

  // 持久化：状态变化节流 2s 落盘，切后台/退出时立即写入
  useEffect(() => {
    const saver = createThrottledSaver(2000);
    const unsubscribe = useSimStore.subscribe((s) => {
      if (!s.hydrated) return;
      saver.push({
        devices: s.devices,
        envs: s.envs,
        rules: s.rules,
        logs: s.logs,
        simTs: s.simTs,
        speed: s.speed,
      });
    });
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") void saver.flush();
    });
    return () => {
      unsubscribe();
      sub.remove();
      void saver.flush();
    };
  }, []);

  // 存档恢复完成前保持深色空屏，避免闪一下预置数据
  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={NAV_THEME}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: C.panel },
          headerTintColor: C.text,
          headerTitleStyle: { fontSize: 15, fontWeight: "700" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="Scene"
          component={SceneScreen}
          options={({ route }) => ({ title: route.params.title })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
