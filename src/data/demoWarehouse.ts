import type {
  Equipment,
  EquipmentType,
  Params,
  Warehouse,
  Zone,
} from "../types/warehouse";
import { getCatalog } from "./catalog";
export const makeEquipment = (
  type: EquipmentType,
  x = 0,
  z = 0,
  params: Params = {},
  zoneId?: string,
): Equipment => ({
  id: crypto.randomUUID(),
  type,
  name: getCatalog(type).name,
  x,
  z,
  rotation: 0,
  params: { ...getCatalog(type).defaults, ...params },
  zoneId,
});
export function demoWarehouse(): Warehouse {
  const zones: Zone[] = [
    {
      id: "a",
      name: "A区 · 智能密集档案区",
      category: "archive",
      x: -10,
      z: 2,
      width: 10,
      depth: 14,
      color: "#58b9bb",
      description: "智能档案存储与环境监测",
    },
    {
      id: "b",
      name: "B区 · 智能物联存取区",
      category: "smart_storage",
      x: 0,
      z: 2,
      width: 8,
      depth: 14,
      color: "#7a9cdf",
      description: "智能格口与安全存取",
    },
    {
      id: "c",
      name: "C区 · 重型立体仓储区",
      category: "heavy_storage",
      x: 10,
      z: 2,
      width: 10,
      depth: 14,
      color: "#dfaa58",
      description: "托盘仓储与自动搬运",
    },
    {
      id: "d",
      name: "D区 · 机房与环控动力区",
      category: "datacenter",
      x: -7.5,
      z: -8,
      width: 15,
      depth: 4,
      color: "#6db48c",
      description: "算力、供电与温湿度保障",
    },
    {
      id: "e",
      name: "E区 · 安防指挥与通道区",
      category: "operations",
      x: 8,
      z: -8,
      width: 15,
      depth: 4,
      color: "#ac91ce",
      description: "安全指挥与人员出入管理",
    },
  ];
  const equipment: Equipment[] = [];
  const add = (
    type: EquipmentType,
    x: number,
    z: number,
    params: Params = {},
    zoneId?: string,
  ) => equipment.push(makeEquipment(type, x, z, params, zoneId));
  add("mobile_shelving", -10, -1, { columns: 6, openAisleIndex: 3 }, "a");
  add("mobile_shelving", -10, 5, { columns: 5, openAisleIndex: 0 }, "a");
  add("env_sensor", -14, 0, {}, "a");
  add("env_sensor", -6, 7, { detectRadius: 2 }, "a");
  add("security_camera", -14, -4, {}, "a");
  add(
    "smart_cabinet",
    0,
    -2,
    { groups: 5, doorRows: 4, doorCols: 2, demoOpenDoor: true },
    "b",
  );
  add("smart_cabinet", 0, 2, { rows: 2, groups: 4, doorRows: 3 }, "b");
  add("secure_cabinet", -2.5, 6.7, {}, "b");
  add("workbench", 0.5, 7, {}, "b");
  add("safety_barrier", 0, 8.5, { length: 6 }, "b");
  for (let i = 0; i < 3; i++)
    add("heavy_rack", 10, -3 + i * 3, { bays: 3, levels: 4 }, "c");
  add("pallet_stack", 12.5, 7, { cols: 2 }, "c");
  add("forklift", 7, 6.5, {}, "c");
  add("safety_barrier", 14.5, 7.5, { length: 1, style: "bollard" }, "c");
  add("agv_robot", 0, 9.7, { patrolDistance: 5 });
  equipment[equipment.length - 1].rotation = 90;
  add("server_rack", -12.6, -8, { units: 4 }, "d");
  add("precision_ac", -9.6, -8, { units: 2 }, "d");
  add("dehumidifier", -7.8, -8, {}, "d");
  add("hvac_unit", -6.2, -8, {}, "d");
  add("power_cabinet", -4.2, -8, {}, "d");
  add("fire_suppression", -1.6, -8, { cylinders: 6 }, "d");
  add("led_display", 7.8, -9.5, { width: 5.8, height: 2.6 }, "e");
  add("access_gate", 3, -7.3, { lanes: 3 }, "e");
  add("workbench", 12.5, -8.1, {}, "e");
  add("fire_hydrant", 14.8, -8, {}, "e");
  add("security_camera", 14.8, -6.5, { cameraType: "bullet" }, "e");
  return {
    version: 1,
    config: { lengthX: 32, widthZ: 22, heightY: 7.5 },
    zones,
    equipment,
  };
}
