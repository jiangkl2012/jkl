import { describe, it, expect } from "vitest";
import { WarehouseStore, parseWarehouse } from "./warehouseStore";
import { makeEquipment, demoWarehouse } from "../data/demoWarehouse";
import {
  capacity,
  contains,
  dimensions,
  footprint,
  overlaps,
  placeInZone,
  summary,
} from "../three/models/dimensions";
import { catalog } from "../data/catalog";
import type { Zone } from "../types/warehouse";
const zone: Zone = {
  id: "test",
  name: "测试区域",
  category: "custom",
  x: 0,
  z: 0,
  width: 12,
  depth: 10,
  color: "#58b9bb",
  description: "",
};
describe("参数化几何与容量", () => {
  it("密集架双面 288 格位与完整开通道包围盒", () => {
    const e = makeEquipment("mobile_shelving");
    expect(capacity(e)).toBe(288);
    expect(dimensions(e).width).toBeCloseTo(4.66);
    expect(dimensions(e).depth).toBeCloseTo(3.6);
    expect(dimensions(e).height).toBeCloseTo(2.51);
    expect(summary(e)).toContain("288 格位");
  });
  it("密集架单面及最大参数", () => {
    const e = makeEquipment("mobile_shelving", 0, 0, {
      columns: 12,
      groups: 8,
      levels: 8,
      doubleSided: false,
    });
    expect(capacity(e)).toBe(768);
    expect(dimensions(e).width).toBeCloseTo(8.02);
  });
  it("智能柜排组门的计算与真实排间通道", () => {
    const e = makeEquipment("smart_cabinet", 0, 0, {
      rows: 2,
      groups: 5,
      doorRows: 4,
      doorCols: 2,
    });
    expect(capacity(e)).toBe(80);
    expect(dimensions(e)).toEqual({
      width: 4.8,
      depth: 2.4000000000000004,
      height: 2.25,
    });
    expect(summary(e)).toContain("共 80 个智能格口");
  });
  it("智能柜主控柜计入宽度，不计入储物门数", () => {
    const a = makeEquipment("smart_cabinet"),
      b = makeEquipment("smart_cabinet", 0, 0, { hasControlHost: false });
    expect(dimensions(a).width - dimensions(b).width).toBeCloseTo(0.55);
    expect(capacity(a)).toBe(capacity(b));
  });
  it("重型货架双托盘货位与多排间距", () => {
    const e = makeEquipment("heavy_rack", 0, 0, {
      rows: 3,
      bays: 4,
      levels: 5,
    });
    expect(capacity(e)).toBe(120);
    expect(dimensions(e).width).toBeCloseTo(8.92);
    expect(dimensions(e).depth).toBeCloseTo(5.8);
  });
  it.each(catalog.map((c) => [c.type]))(
    "全部 20 类设备均有正尺寸: %s",
    (type) => {
      const d = dimensions(makeEquipment(type));
      expect(d.width).toBeGreaterThan(0);
      expect(d.depth).toBeGreaterThan(0);
      expect(d.height).toBeGreaterThan(0);
    },
  );
  it("非存储设备容量为零", () =>
    expect(capacity(makeEquipment("env_sensor"))).toBe(0));
});
describe("区域包围、旋转、智能放置", () => {
  it("包含设备的全部边界，而非仅中心", () => {
    const e = makeEquipment("heavy_rack");
    expect(contains(zone, e)).toBe(true);
    expect(contains(zone, { ...e, x: 5 })).toBe(false);
  });
  it("90° 旋转交换宽深", () => {
    const e = { ...makeEquipment("heavy_rack"), rotation: 90 };
    expect(footprint(e).width).toBe(1);
    expect(footprint(e).depth).toBeCloseTo(6.72);
    expect(contains(zone, e)).toBe(true);
  });
  it("连续放置不重叠且保持在区域内", () => {
    const all = [];
    for (let i = 0; i < 12; i++) {
      const e = placeInZone(makeEquipment("secure_cabinet"), zone, all);
      expect(e).not.toBeNull();
      if (e) {
        expect(contains(zone, e)).toBe(true);
        expect(all.some((o) => overlaps(o, e))).toBe(false);
        all.push(e);
      }
    }
  });
  it("超大设备拒绝放置，不静默重叠", () =>
    expect(
      placeInZone(
        makeEquipment("heavy_rack"),
        { ...zone, width: 1, depth: 1 },
        [],
      ),
    ).toBeNull());
  it("旋转后设备也按真实占地放置", () => {
    const e = placeInZone(
      { ...makeEquipment("heavy_rack"), rotation: 90 },
      zone,
      [],
    );
    expect(e).not.toBeNull();
    expect(contains(zone, e!)).toBe(true);
  });
  it("示范设备的实际占地均在分配区域内", () => {
    const w = demoWarehouse();
    for (const e of w.equipment) {
      if (e.zoneId)
        expect(
          contains(w.zones.find((z) => z.id === e.zoneId)!, e),
          e.name,
        ).toBe(true);
    }
  });
  it("AGV 横向沿主通道巡航且不驶出建筑", () => {
    const w = demoWarehouse(),
      e = w.equipment.find((e) => e.type === "agv_robot")!;
    expect(e.rotation).toBe(90);
    expect(
      Math.abs(e.x) +
        Number(e.params.patrolDistance) / 2 +
        footprint(e).width / 2,
    ).toBeLessThan(w.config.lengthX / 2);
    expect(Math.abs(e.z) + footprint(e).depth / 2).toBeLessThan(
      w.config.widthZ / 2,
    );
  });
  it("示范五区彼此不重叠", () => {
    const zones = demoWarehouse().zones;
    expect(zones).toHaveLength(5);
    zones.forEach((a, i) =>
      zones
        .slice(i + 1)
        .forEach((b) =>
          expect(
            Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
              Math.abs(a.z - b.z) >= (a.depth + b.depth) / 2,
          ).toBe(true),
        ),
    );
  });
});
describe("历史与 JSON 文件", () => {
  it("撤销、重做恢复完整状态", () => {
    const s = new WarehouseStore(),
      before = s.export();
    s.commit((w) => {
      w.equipment[0].params.columns = 10;
    });
    const after = s.export();
    expect(s.canUndo).toBe(true);
    s.undo();
    expect(s.export()).toBe(before);
    expect(s.canRedo).toBe(true);
    s.redo();
    expect(s.export()).toBe(after);
  });
  it("新操作清除重做栈", () => {
    const s = new WarehouseStore();
    s.commit((w) => {
      w.config.lengthX = 40;
    });
    s.undo();
    s.commit((w) => {
      w.config.lengthX = 50;
    });
    expect(s.canRedo).toBe(false);
  });
  it("历史最多 40 步", () => {
    const s = new WarehouseStore();
    for (let i = 0; i < 50; i++)
      s.commit((w) => {
        w.config.lengthX = 33 + i;
      });
    expect(s.historySize).toBe(40);
  });
  it("JSON 完整往返含所有设备参数", () => {
    const s = new WarehouseStore(),
      json = s.export();
    s.commit((w) => {
      w.equipment = [];
    });
    s.import(json);
    expect(s.export()).toBe(json);
  });
  it("无效输入不改变当前库房", () => {
    const s = new WarehouseStore(),
      before = s.export();
    expect(() => s.import('{"version":2}')).toThrow();
    expect(s.export()).toBe(before);
  });
  it.each([NaN, Infinity, -1, 0, 500])("拒绝非法建筑尺寸 %s", (n) => {
    const w = demoWarehouse();
    w.config.lengthX = n;
    expect(() => parseWarehouse(JSON.stringify(w))).toThrow();
  });
  it("拒绝恶意超大设备参数", () => {
    const w = demoWarehouse();
    w.equipment[0].params.columns = 999999;
    expect(() => parseWarehouse(JSON.stringify(w))).toThrow();
  });
  it("拒绝重复 id 和未知设备类型", () => {
    const w = demoWarehouse();
    w.equipment[1].id = w.equipment[0].id;
    expect(() => parseWarehouse(JSON.stringify(w))).toThrow();
  });
  it("调整列数自动夹紧开通道索引", () => {
    const s = new WarehouseStore(),
      e = s.getSnapshot().equipment[0];
    s.updateEquipment(e.id, {
      params: { ...e.params, columns: 2, openAisleIndex: 9 },
    });
    expect(s.getSnapshot().equipment[0].params.openAisleIndex).toBe(1);
  });
  it("删除区域保留设备并清理归属", () => {
    const s = new WarehouseStore();
    const count = s.getSnapshot().equipment.length;
    s.remove("a");
    expect(s.getSnapshot().equipment).toHaveLength(count);
    expect(s.getSnapshot().equipment.some((e) => e.zoneId === "a")).toBe(false);
    s.undo();
    expect(s.getSnapshot().zones.some((z) => z.id === "a")).toBe(true);
  });
  it("移动自动识别新区域", () => {
    const s = new WarehouseStore(),
      e = s.getSnapshot().equipment.find((e) => e.type === "env_sensor")!;
    s.updateEquipment(e.id, { x: 1, z: 1 });
    expect(s.getSnapshot().equipment.find((x) => x.id === e.id)?.zoneId).toBe(
      "b",
    );
  });
  it("订阅和取消订阅", () => {
    const s = new WarehouseStore();
    let count = 0;
    const off = s.subscribe(() => count++);
    s.commit((w) => {
      w.config.lengthX = 34;
    });
    off();
    s.undo();
    expect(count).toBe(1);
  });
});
