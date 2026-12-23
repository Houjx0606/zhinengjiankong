/**
 * 本地持久化读写（AsyncStorage）。
 * 写入采用节流：仿真每 500ms 就会 set() 一次，若每次都落盘会造成大量 IO，
 * 因此累积 2s 写一次，并在应用进入后台/退出时强制 flush。
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  STORAGE_KEY,
  fromSnapshot,
  toSnapshot,
  type PersistedState,
  type SnapshotInput,
} from "./persistSchema";

/** 读取存档；异常或损坏时返回 null，调用方回落预置数据 */
export async function loadPersisted(): Promise<PersistedState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return fromSnapshot(raw);
  } catch {
    return null;
  }
}

/** 写入存档，返回是否成功（失败不抛异常，避免打断仿真循环） */
export async function savePersisted(input: SnapshotInput): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSnapshot(input)));
    return true;
  } catch {
    return false;
  }
}

export async function clearPersisted(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // 清除失败不影响运行
  }
}

export interface ThrottledSaver {
  /** 提交一份待写入快照（覆盖上一次未写的） */
  push: (input: SnapshotInput) => void;
  /** 立即落盘，用于切后台或卸载 */
  flush: () => Promise<void>;
}

export function createThrottledSaver(delayMs = 2000): ThrottledSaver {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: SnapshotInput | null = null;
  let writing = false;

  const flush = async () => {
    if (writing || !pending) return;
    const snapshot = pending;
    pending = null;
    writing = true;
    try {
      await savePersisted(snapshot);
    } finally {
      writing = false;
    }
  };

  return {
    push(input) {
      pending = input;
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        void flush();
      }, delayMs);
    },
    async flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      await flush();
    },
  };
}
