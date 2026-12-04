import * as T from "three";
import type { Equipment } from "../../types/warehouse";
import { getCatalog } from "../../data/catalog";
import { bake } from "./helpers";
import { storageModel } from "./storageModels";
import { hvacModel } from "./hvacPowerModels";
import { securityModel } from "./securityFireModels";
import { operationsModel } from "./operationsModels";
export function createModel(e: Equipment) {
  const category = getCatalog(e.type).category;
  const g =
    category === "存储设备"
      ? storageModel(e)
      : category === "环控动力"
        ? hvacModel(e)
        : category === "安防消防"
          ? securityModel(e)
          : operationsModel(e);
  bake(g);
  g.position.set(e.x, 0, e.z);
  g.rotation.y = (e.rotation * Math.PI) / 180;
  g.userData.equipmentId = e.id;
  return g;
}
export function disposeObject(o: T.Object3D) {
  const materials = new Set<T.Material>();
  o.traverse((child) => {
    if (child instanceof T.Mesh || child instanceof T.Sprite) {
      if (child instanceof T.Mesh) child.geometry.dispose();
      const list = Array.isArray(child.material)
        ? child.material
        : [child.material];
      list.forEach((m) => {
        if (!m.userData.shared) materials.add(m);
      });
    }
  });
  for (const m of materials) {
    for (const key of [
      "map",
      "emissiveMap",
      "roughnessMap",
      "bumpMap",
    ] as const) {
      const tex = (m as T.MeshStandardMaterial)[key];
      if (tex instanceof T.Texture) tex.dispose();
    }
    m.dispose();
  }
  o.removeFromParent();
}
