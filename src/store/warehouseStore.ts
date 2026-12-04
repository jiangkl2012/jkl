import { useSyncExternalStore } from "react";
import type { Equipment, Warehouse, Zone } from "../types/warehouse";
import { demoWarehouse } from "../data/demoWarehouse";
import { catalog, getCatalog } from "../data/catalog";
import { contains } from "../three/models/dimensions";
const clone = <T>(v: T): T => structuredClone(v);
export function parseWarehouse(json: string): Warehouse {
  const w = JSON.parse(json) as Warehouse;
  if (
    !w ||
    w.version !== 1 ||
    !w.config ||
    !Array.isArray(w.zones) ||
    !Array.isArray(w.equipment) ||
    w.zones.length > 100 ||
    w.equipment.length > 250
  )
    throw Error("库房文件格式无效，最多支持 100 个区域、250 台设备");
  const finite = (v: unknown, min: number, max: number) =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (
    !finite(w.config.lengthX, 8, 100) ||
    !finite(w.config.widthZ, 8, 100) ||
    !finite(w.config.heightY, 3, 15)
  )
    throw Error("库房尺寸超出有效范围");
  const ids = new Set<string>();
  for (const z of w.zones) {
    if (
      typeof z.id !== "string" ||
      ids.has(z.id) ||
      typeof z.name !== "string" ||
      z.name.length > 80 ||
      !/^#[0-9a-f]{6}$/i.test(z.color) ||
      !finite(z.x, -100, 100) ||
      !finite(z.z, -100, 100) ||
      !finite(z.width, 0.5, 100) ||
      !finite(z.depth, 0.5, 100) ||
      ![
        "archive",
        "smart_storage",
        "heavy_storage",
        "datacenter",
        "operations",
        "custom",
      ].includes(z.category)
    )
      throw Error("区域数据无效");
    ids.add(z.id);
  }
  for (const e of w.equipment) {
    const c = catalog.find((c) => c.type === e.type);
    if (
      !c ||
      typeof e.id !== "string" ||
      ids.has(e.id) ||
      typeof e.name !== "string" ||
      e.name.length > 80 ||
      !finite(e.x, -100, 100) ||
      !finite(e.z, -100, 100) ||
      ![0, 90, 180, 270].includes(e.rotation) ||
      !e.params ||
      typeof e.params !== "object"
    )
      throw Error("设备数据无效");
    ids.add(e.id);
    if (e.zoneId && !w.zones.some((z) => z.id === e.zoneId))
      throw Error("设备所属区域不存在");
    e.params = { ...c.defaults, ...e.params };
    for (const f of c.fields) {
      const v = e.params[f.key];
      if (
        f.options
          ? !f.options.some((o) => o.value === v)
          : f.min !== undefined
            ? !finite(v, f.min, f.max!)
            : typeof v !== "boolean"
      )
        throw Error(`${c.name}的${f.label}参数无效`);
      if (f.min !== undefined && f.step === 1 && !Number.isInteger(v))
        throw Error("数量必须为整数");
    }
    if (e.type === "mobile_shelving")
      e.params.openAisleIndex = Math.min(
        Number(e.params.openAisleIndex),
        Number(e.params.columns) - 1,
      );
  }
  return w;
}
export class WarehouseStore {
  private current: Warehouse;
  private past: Warehouse[] = [];
  private future: Warehouse[] = [];
  private listeners = new Set<() => void>();
  constructor(initial = demoWarehouse()) {
    this.current = clone(initial);
  }
  getSnapshot = () => this.current;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  get historySize() {
    return this.past.length;
  }
  private emit() {
    this.listeners.forEach((f) => f());
  }
  commit(fn: (w: Warehouse) => void) {
    const next = clone(this.current);
    fn(next);
    if (JSON.stringify(next) === JSON.stringify(this.current)) return;
    this.past.push(this.current);
    if (this.past.length > 40) this.past.shift();
    this.future = [];
    this.current = next;
    this.emit();
  }
  undo = () => {
    const v = this.past.pop();
    if (v) {
      this.future.push(this.current);
      this.current = v;
      this.emit();
    }
  };
  redo = () => {
    const v = this.future.pop();
    if (v) {
      this.past.push(this.current);
      this.current = v;
      this.emit();
    }
  };
  replace = (w: Warehouse) => this.commit((s) => Object.assign(s, clone(w)));
  updateEquipment = (id: string, patch: Partial<Equipment>) =>
    this.commit((w) => {
      const e = w.equipment.find((e) => e.id === id);
      if (e) {
        Object.assign(e, patch);
        if (e.type === "mobile_shelving")
          e.params.openAisleIndex = Math.min(
            Number(e.params.openAisleIndex),
            Number(e.params.columns) - 1,
          );
        if ("x" in patch || "z" in patch)
          e.zoneId = w.zones.find((z) => contains(z, e))?.id;
      }
    });
  updateZone = (id: string, patch: Partial<Zone>) =>
    this.commit((w) => {
      const z = w.zones.find((z) => z.id === id);
      if (z) Object.assign(z, patch);
    });
  remove = (id: string) =>
    this.commit((w) => {
      w.equipment = w.equipment.filter((e) => e.id !== id);
      w.zones = w.zones.filter((z) => z.id !== id);
      w.equipment.forEach((e) => {
        if (e.zoneId === id) e.zoneId = undefined;
      });
    });
  export = () => JSON.stringify(this.current, null, 2);
  import = (json: string) => this.replace(parseWarehouse(json));
}
export const store = new WarehouseStore();
export const useWarehouse = () =>
  useSyncExternalStore(store.subscribe, store.getSnapshot);
export { getCatalog };
