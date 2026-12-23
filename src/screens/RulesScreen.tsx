import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GitBranch, Plus, Trash2 } from "lucide-react-native";
import { useSimStore } from "../store/simStore";
import { SCENES, sceneColor } from "../data/presets";
import { evalCondition, evalRule } from "../engine/ruleEngine";
import type {
  Condition,
  Device,
  EnvReading,
  Operator,
  Rule,
  RuleAction,
  SceneId,
} from "../types";
import { C, mono } from "../theme";
import { Card, PanelTitle } from "../components/Card";
import Chip from "../components/Chip";
import Select from "../components/Select";
import Toggle from "../components/Toggle";

const OPS: Operator[] = [">", "<", ">=", "<=", "==", "!="];
const OPS_OPTIONS = OPS.map((o) => ({ label: o, value: o }));

const cid = () => Math.random().toString(36).slice(2, 9);

function blankRule(sceneId: SceneId): Rule {
  return {
    id: `rule_${cid()}`,
    sceneId,
    name: "新规则",
    enabled: true,
    logic: "AND",
    cooldownSec: 30,
    conditions: [
      { id: cid(), source: "env", refKey: "temp", field: "value", operator: ">", compare: 30 },
    ],
    actions: [{ deviceId: "", action: "setPower", value: true }],
  };
}

function defaultValue(source: "env" | "device", field: string): number | boolean {
  if (source === "device" && field === "powered") return true;
  return 0;
}

/** IF 条件行编辑器 */
function ConditionRow({
  cond,
  sceneId,
  devices,
  envs,
  onChange,
  onRemove,
}: {
  cond: Condition;
  sceneId: SceneId;
  devices: Device[];
  envs: EnvReading[];
  onChange: (c: Condition) => void;
  onRemove: () => void;
}) {
  const envOptions = envs
    .filter((e) => e.sceneId === sceneId)
    .map((e) => ({ label: e.label, value: e.key }));
  const devOptions = devices
    .filter((d) => d.sceneId === sceneId)
    .map((d) => ({ label: d.name, value: d.id }));
  const isBool = cond.source === "device" && cond.field === "powered";
  const passed = evalCondition(cond, devices, envs, sceneId);

  return (
    <View style={styles.editorRow}>
      <View style={styles.editorLine}>
        <Chip label={passed ? "✓ 真" : "✗ 假"} color={passed ? C.green : C.red} />
        <Select
          value={cond.source}
          options={[
            { label: "环境指标", value: "env" },
            { label: "设备状态", value: "device" },
          ]}
          onChange={(v) =>
            onChange({
              ...cond,
              source: v as "env" | "device",
              refKey: v === "env" ? envOptions[0]?.value ?? "" : devOptions[0]?.value ?? "",
              field: v === "env" ? "value" : "powered",
              compare: defaultValue(v as "env" | "device", v === "env" ? "value" : "powered"),
            })
          }
        />
        <Select
          value={cond.refKey}
          options={cond.source === "env" ? envOptions : devOptions}
          onChange={(v) => onChange({ ...cond, refKey: v })}
          style={{ maxWidth: 110 }}
        />
        {cond.source === "device" ? (
          <Select
            value={cond.field}
            options={[
              { label: "运行中", value: "powered" },
              { label: "档位", value: "level" },
              { label: "电量", value: "battery" },
            ]}
            onChange={(v) =>
              onChange({ ...cond, field: v, compare: defaultValue("device", v) })
            }
          />
        ) : null}
      </View>

      <View style={styles.editorLine}>
        <Select
          value={cond.operator}
          options={OPS_OPTIONS}
          onChange={(v) => onChange({ ...cond, operator: v as Operator })}
          style={{ minWidth: 58 }}
          mono
        />
        {isBool ? (
          <Select
            value={cond.compare ? "1" : "0"}
            options={[
              { label: "是 / 运行", value: "1" },
              { label: "否 / 关闭", value: "0" },
            ]}
            onChange={(v) => onChange({ ...cond, compare: v === "1" })}
          />
        ) : (
          <TextInput
            style={[styles.input, mono, { minWidth: 76 }]}
            keyboardType="numeric"
            value={String(Number(cond.compare))}
            onChangeText={(t) => onChange({ ...cond, compare: Number(t.replace(/[^0-9.\-]/g, "")) || 0 })}
          />
        )}
        <Pressable onPress={onRemove} hitSlop={8} style={styles.rowDelete}>
          <Trash2 size={13} color={C.dim} />
        </Pressable>
      </View>
    </View>
  );
}

/** THEN 动作行编辑器 */
function ActionRow({
  action,
  sceneId,
  devices,
  onChange,
  onRemove,
}: {
  action: RuleAction;
  sceneId: SceneId;
  devices: Device[];
  onChange: (a: RuleAction) => void;
  onRemove: () => void;
}) {
  const devOptions = devices
    .filter((d) => d.sceneId === sceneId)
    .map((d) => ({ label: d.name, value: d.id }));

  return (
    <View style={styles.editorRow}>
      <View style={styles.editorLine}>
        <Select
          value={action.deviceId}
          options={[{ label: "选择设备…", value: "" }, ...devOptions]}
          onChange={(v) => onChange({ ...action, deviceId: v })}
          style={{ maxWidth: 120 }}
        />
        <Select
          value={action.action}
          options={[
            { label: "开启/关闭", value: "setPower" },
            { label: "设置档位", value: "setLevel" },
            { label: "设置目标", value: "setTarget" },
          ]}
          onChange={(v) =>
            onChange({
              ...action,
              action: v as RuleAction["action"],
              value: v === "setPower" ? true : 50,
            })
          }
        />
      </View>
      <View style={styles.editorLine}>
        {action.action === "setPower" ? (
          <Select
            value={action.value ? "1" : "0"}
            options={[
              { label: "开启", value: "1" },
              { label: "关闭", value: "0" },
            ]}
            onChange={(v) => onChange({ ...action, value: v === "1" })}
          />
        ) : (
          <TextInput
            style={[styles.input, mono, { minWidth: 76 }]}
            keyboardType="numeric"
            value={String(Number(action.value))}
            onChangeText={(t) =>
              onChange({ ...action, value: Number(t.replace(/[^0-9.\-]/g, "")) || 0 })
            }
          />
        )}
        <Pressable onPress={onRemove} hitSlop={8} style={styles.rowDelete}>
          <Trash2 size={13} color={C.dim} />
        </Pressable>
      </View>
    </View>
  );
}

export default function RulesScreen() {
  const rules = useSimStore((s) => s.rules);
  const devices = useSimStore((s) => s.devices);
  const envs = useSimStore((s) => s.envs);
  const toggleRule = useSimStore((s) => s.toggleRule);
  const upsertRule = useSimStore((s) => s.upsertRule);
  const deleteRule = useSimStore((s) => s.deleteRule);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Rule | null>(null);

  const beginEdit = (r: Rule) => {
    setDraft({
      ...r,
      conditions: r.conditions.map((c) => ({ ...c })),
      actions: r.actions.map((a) => ({ ...a })),
    });
    setEditingId(r.id);
  };

  const beginCreate = (sceneId: SceneId) => {
    const r = blankRule(sceneId);
    setDraft(r);
    setEditingId(r.id);
  };

  const cancelEdit = () => {
    setDraft(null);
    setEditingId(null);
  };

  const save = () => {
    if (!draft) return;
    if (draft.actions.some((a) => !a.deviceId)) {
      Alert.alert("动作未选设备", "THEN 动作组里还有没选设备的行为，请先补全。");
      return;
    }
    upsertRule(draft);
    cancelEdit();
  };

  const confirmDelete = (r: Rule) => {
    Alert.alert("删除规则", `确定删除「${r.name}」？`, [
      { text: "取消", style: "cancel" },
      { text: "删除", style: "destructive", onPress: () => deleteRule(r.id) },
    ]);
  };

  const envLabel = (c: Condition) => {
    if (c.source === "env") return envs.find((e) => e.key === c.refKey)?.label ?? c.refKey;
    return devices.find((d) => d.id === c.refKey)?.name ?? c.refKey;
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.hint}>IF 条件组 · AND/OR · 冷却时间 · 实时求值</Text>

      {SCENES.map((sc) => {
        const list = rules.filter((r) => r.sceneId === sc.id);
        return (
          <Card key={sc.id}>
            <View style={styles.sceneHead}>
              <View style={styles.sceneTitleWrap}>
                <GitBranch size={13} color={sc.color} />
                <Text style={[styles.sceneTitle, { color: sc.color }]}>{sc.name}</Text>
                <Text style={styles.sceneCount}>{list.length} 条</Text>
              </View>
              <Pressable
                onPress={() => beginCreate(sc.id)}
                style={({ pressed }) => [styles.btn, pressed && { borderColor: C.cyan }]}
              >
                <Plus size={11} color={C.text} />
                <Text style={styles.btnText}>新建</Text>
              </Pressable>
            </View>

            <View style={{ gap: 8, marginTop: 10 }}>
              {list.map((r) => {
                const passed = evalRule(r, devices, envs);
                const isEditing = editingId === r.id && draft !== null;
                return (
                  <View key={r.id} style={styles.ruleCard}>
                    <View style={styles.ruleHead}>
                      <Toggle
                        on={r.enabled}
                        color={sc.color}
                        onChange={() => toggleRule(r.id)}
                      />
                      <Text style={styles.ruleName} numberOfLines={1}>
                        {r.name}
                      </Text>
                      <Chip
                        label={passed ? "满足" : "未满足"}
                        color={passed ? C.green : C.dim}
                      />
                      <Chip label={`${r.cooldownSec}s`} color={C.blue} />
                    </View>

                    {!isEditing ? (
                      <>
                        <View style={styles.summary}>
                          <Text style={styles.ifText}>IF</Text>
                          {r.conditions.map((c, i) => (
                            <Text key={c.id} style={[mono, styles.summaryItem]}>
                              {i > 0 ? `${r.logic} ` : ""}
                              {envLabel(c)}
                              {c.source === "device" ? `·${c.field}` : ""} {c.operator}{" "}
                              {String(c.compare)}
                            </Text>
                          ))}
                          <Text style={styles.ifText}>THEN</Text>
                          {r.actions.map((a, i) => (
                            <Text key={`${a.deviceId}_${a.action}_${i}`} style={[mono, styles.summaryItem]}>
                              {devices.find((d) => d.id === a.deviceId)?.name ?? "未选设备"}·
                              {a.action}={String(a.value)}
                            </Text>
                          ))}
                        </View>

                        <View style={styles.ruleActions}>
                          <Pressable
                            onPress={() => beginEdit(r)}
                            style={({ pressed }) => [styles.btn, pressed && { borderColor: C.cyan }]}
                          >
                            <Text style={styles.btnText}>编辑</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => confirmDelete(r)}
                            style={({ pressed }) => [styles.btn, pressed && { borderColor: C.red }]}
                          >
                            <Trash2 size={12} color={C.dim} />
                          </Pressable>
                        </View>
                      </>
                    ) : null}

                    {isEditing && draft ? (
                      <View style={styles.builder}>
                        <TextInput
                          style={[styles.input, { fontSize: 13, paddingVertical: 8 }]}
                          value={draft.name}
                          onChangeText={(t) => setDraft({ ...draft, name: t })}
                          placeholder="规则名称"
                          placeholderTextColor={C.dim}
                        />

                        <View style={styles.editorLine}>
                          <Text style={styles.builderLabel}>条件逻辑</Text>
                          <Select
                            value={draft.logic}
                            options={[
                              { label: "AND 全部满足", value: "AND" },
                              { label: "OR 任一满足", value: "OR" },
                            ]}
                            onChange={(v) => setDraft({ ...draft, logic: v as "AND" | "OR" })}
                          />
                          <Text style={styles.builderLabel}>冷却</Text>
                          <TextInput
                            style={[styles.input, mono, { width: 62 }]}
                            keyboardType="numeric"
                            value={String(draft.cooldownSec)}
                            onChangeText={(t) =>
                              setDraft({
                                ...draft,
                                cooldownSec: Number(t.replace(/[^0-9]/g, "")) || 0,
                              })
                            }
                          />
                          <Text style={styles.builderLabel}>秒</Text>
                        </View>

                        <PanelTitle style={{ marginTop: 6 }}>IF 条件组</PanelTitle>
                        <View style={{ gap: 8, marginTop: 6 }}>
                          {draft.conditions.map((c) => (
                            <ConditionRow
                              key={c.id}
                              cond={c}
                              sceneId={draft.sceneId}
                              devices={devices}
                              envs={envs}
                              onChange={(nc) =>
                                setDraft({
                                  ...draft,
                                  conditions: draft.conditions.map((x) => (x.id === c.id ? nc : x)),
                                })
                              }
                              onRemove={() =>
                                setDraft({
                                  ...draft,
                                  conditions: draft.conditions.filter((x) => x.id !== c.id),
                                })
                              }
                            />
                          ))}
                        </View>

                        <PanelTitle style={{ marginTop: 12 }}>THEN 动作组</PanelTitle>
                        <View style={{ gap: 8, marginTop: 6 }}>
                          {draft.actions.map((a, i) => (
                            <ActionRow
                              key={`${i}_${a.deviceId}_${a.action}`}
                              action={a}
                              sceneId={draft.sceneId}
                              devices={devices}
                              onChange={(na) =>
                                setDraft({
                                  ...draft,
                                  actions: draft.actions.map((x, xi) => (xi === i ? na : x)),
                                })
                              }
                              onRemove={() =>
                                setDraft({
                                  ...draft,
                                  actions: draft.actions.filter((_, xi) => xi !== i),
                                })
                              }
                            />
                          ))}
                        </View>

                        <View style={styles.builderButtons}>
                          <Pressable
                            onPress={() =>
                              setDraft({
                                ...draft,
                                conditions: [
                                  ...draft.conditions,
                                  {
                                    id: cid(),
                                    source: "env",
                                    refKey: "temp",
                                    field: "value",
                                    operator: ">",
                                    compare: 30,
                                  },
                                ],
                              })
                            }
                            style={({ pressed }) => [styles.btn, pressed && { borderColor: C.cyan }]}
                          >
                            <Plus size={11} color={C.text} />
                            <Text style={styles.btnText}>条件</Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              setDraft({
                                ...draft,
                                actions: [
                                  ...draft.actions,
                                  { deviceId: "", action: "setPower", value: true },
                                ],
                              })
                            }
                            style={({ pressed }) => [styles.btn, pressed && { borderColor: C.cyan }]}
                          >
                            <Plus size={11} color={C.text} />
                            <Text style={styles.btnText}>动作</Text>
                          </Pressable>
                          <View style={{ flex: 1 }} />
                          <Pressable
                            onPress={save}
                            style={({ pressed }) => [
                              styles.btn,
                              { borderColor: sceneColor(sc.id) },
                              pressed && { opacity: 0.7 },
                            ]}
                          >
                            <Text style={[styles.btnText, { color: sceneColor(sc.id) }]}>
                              保存
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={cancelEdit}
                            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}
                          >
                            <Text style={styles.btnText}>取消</Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}

              {list.length === 0 ? <Text style={styles.empty}>该场景暂无规则</Text> : null}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  hint: { fontSize: 10, color: C.dim },
  sceneHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sceneTitleWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  sceneTitle: { fontSize: 13, fontWeight: "700" },
  sceneCount: { fontSize: 9, color: C.dim },
  ruleCard: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 8,
    backgroundColor: "rgba(21,28,37,0.55)",
    padding: 10,
  },
  ruleHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  ruleName: { flex: 1, fontSize: 12, fontWeight: "600", color: C.text },
  summary: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4, marginTop: 8 },
  ifText: { fontSize: 9, color: C.cyan, fontWeight: "700" },
  summaryItem: {
    fontSize: 9,
    color: C.dim,
    backgroundColor: C.panel,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
  },
  ruleActions: { flexDirection: "row", gap: 8, marginTop: 10 },
  builder: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.line,
    gap: 8,
  },
  builderLabel: { fontSize: 10, color: C.dim },
  builderButtons: { flexDirection: "row", gap: 8, marginTop: 10, alignItems: "center" },
  editorRow: {
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "rgba(21,28,37,0.6)",
    borderRadius: 7,
    padding: 8,
    gap: 7,
  },
  editorLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  rowDelete: { padding: 4 },
  input: {
    borderWidth: 1,
    borderColor: C.line2,
    backgroundColor: C.panel,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 11,
    color: C.text,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: C.line2,
    backgroundColor: C.panel2,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  btnText: { fontSize: 10, color: C.text },
  empty: { fontSize: 10, color: C.dim, textAlign: "center", paddingVertical: 10 },
});
