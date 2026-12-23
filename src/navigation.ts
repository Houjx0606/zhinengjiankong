import type { SceneId } from "./types";

export type RootStackParamList = {
  Tabs: undefined;
  Scene: { sceneId: SceneId; title: string };
};

export type TabsParamList = {
  Dashboard: undefined;
  Rules: undefined;
  Console: undefined;
};
