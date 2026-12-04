export type EquipmentType =
  | "mobile_shelving"
  | "smart_cabinet"
  | "heavy_rack"
  | "secure_cabinet"
  | "env_sensor"
  | "precision_ac"
  | "dehumidifier"
  | "hvac_unit"
  | "server_rack"
  | "power_cabinet"
  | "access_gate"
  | "security_camera"
  | "fire_suppression"
  | "fire_hydrant"
  | "led_display"
  | "workbench"
  | "agv_robot"
  | "forklift"
  | "pallet_stack"
  | "safety_barrier";
export type Category =
  | "archive"
  | "smart_storage"
  | "heavy_storage"
  | "datacenter"
  | "operations"
  | "custom";
export interface Zone {
  id: string;
  name: string;
  category: Category;
  x: number;
  z: number;
  width: number;
  depth: number;
  color: string;
  description: string;
}
export type Params = Record<string, number | boolean | string>;
export interface Equipment {
  id: string;
  type: EquipmentType;
  name: string;
  zoneId?: string;
  x: number;
  z: number;
  rotation: number;
  params: Params;
}
export interface Warehouse {
  version: 1;
  config: { lengthX: number; widthZ: number; heightY: number };
  zones: Zone[];
  equipment: Equipment[];
}
export interface Field {
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  unit?: string;
}
export interface CatalogItem {
  type: EquipmentType;
  name: string;
  category: string;
  desc: string;
  defaults: Params;
  fields: Field[];
}
export type Theme = "day" | "night" | "blueprint";
export interface Layers {
  sensors: boolean;
  airflow: boolean;
  cameras: boolean;
  labels: boolean;
  animation: boolean;
}
