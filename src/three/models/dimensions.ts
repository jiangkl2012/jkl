import type { Equipment, Params, Zone } from "../../types/warehouse";
export const num = (p: Params, k: string, d = 1) =>
  typeof p[k] === "number" ? (p[k] as number) : d;
export function dimensions(e: Pick<Equipment, "type" | "params">) {
  const p = e.params,
    n = (k: string, d = 1) => num(p, k, d);
  let w = 1,
    d = 1,
    h = 2;
  switch (e.type) {
    case "mobile_shelving":
      w =
        n("columns") * n("columnDepth", 0.56) + n("aisleOpenWidth", 1.1) + 0.2;
      d = n("groups") * n("bayWidth", 0.9);
      h = n("levels") * n("levelHeight", 0.36) + 0.35;
      break;
    case "smart_cabinet":
      w = n("groups") * 0.85 + (p.hasControlHost ? 0.55 : 0);
      d = n("rows") * 0.65 + (n("rows") - 1) * 1.1;
      h = 2.25;
      break;
    case "heavy_rack":
      w = n("bays") * n("bayWidth", 2.2) + 0.12;
      d = n("rows") * n("depth") + (n("rows") - 1) * 1.4;
      h = n("levels") * 0.85 + 0.25;
      break;
    case "secure_cabinet":
      w = n("groups") * 0.85;
      d = 0.6;
      break;
    case "env_sensor":
      w = 0.4;
      d = 0.4;
      h = p.mountMode === "ceiling" ? 5.8 : p.mountMode === "wall" ? 2.8 : 1.8;
      break;
    case "precision_ac":
      w = n("units") * 0.95;
      d = 0.8;
      h = 2.2;
      break;
    case "dehumidifier":
      w = n("units") * 0.65;
      d = 0.6;
      h = 1.15;
      break;
    case "hvac_unit":
      w = 1.8;
      d = 1;
      h = 2.6;
      break;
    case "server_rack":
      w = n("units") * 0.7;
      d = 1.05;
      h = 2.3;
      break;
    case "power_cabinet":
      w = n("units") * 0.75;
      d = 0.7;
      h = 2.1;
      break;
    case "access_gate":
      w = n("lanes") * 1.1 + 0.3;
      d = 1.3;
      h = 1.1;
      break;
    case "security_camera":
      w = 0.45;
      d = 0.6;
      h = n("mountHeight", 4.2);
      break;
    case "fire_suppression":
      w = n("cylinders") * 0.42 + 0.15;
      d = 0.65;
      h = 1.9;
      break;
    case "fire_hydrant":
      w = 0.8;
      d = 0.35;
      h = 1.3;
      break;
    case "led_display":
      w = n("width", 4.4);
      d = 0.5;
      h = n("height", 2.4) + 1;
      break;
    case "workbench":
      w = n("width", 1.8);
      d = 1.4;
      h = 2;
      break;
    case "agv_robot":
      w = 0.85;
      d = 1.3;
      h = 0.85;
      break;
    case "forklift":
      w = 1.3;
      d = 3;
      h = 2.65;
      break;
    case "pallet_stack":
      w = n("cols") * 1.25;
      d = 1.1;
      h = n("stackLevels") * 0.65;
      break;
    case "safety_barrier":
      w = n("length", 3);
      d = 0.2;
      h = 0.9;
  }
  return { width: w, depth: d, height: h };
}
export function capacity(e: Pick<Equipment, "type" | "params">) {
  const p = e.params,
    n = (k: string) => num(p, k);
  if (e.type === "mobile_shelving")
    return n("columns") * n("groups") * n("levels") * (p.doubleSided ? 2 : 1);
  if (e.type === "smart_cabinet")
    return n("rows") * n("groups") * n("doorRows") * n("doorCols");
  if (e.type === "heavy_rack") return n("rows") * n("bays") * n("levels") * 2;
  return 0;
}
export function footprint(e: Equipment) {
  const d = dimensions(e);
  return Math.abs(e.rotation % 180) === 90
    ? { width: d.depth, depth: d.width }
    : { width: d.width, depth: d.depth };
}
export function contains(z: Zone, e: Equipment) {
  const d = footprint(e);
  return (
    e.x - d.width / 2 >= z.x - z.width / 2 - 0.001 &&
    e.x + d.width / 2 <= z.x + z.width / 2 + 0.001 &&
    e.z - d.depth / 2 >= z.z - z.depth / 2 - 0.001 &&
    e.z + d.depth / 2 <= z.z + z.depth / 2 + 0.001
  );
}
export function overlaps(a: Equipment, b: Equipment, gap = 0.15) {
  const x = footprint(a),
    y = footprint(b);
  return (
    Math.abs(a.x - b.x) < (x.width + y.width) / 2 + gap &&
    Math.abs(a.z - b.z) < (x.depth + y.depth) / 2 + gap
  );
}
export function placeInZone(
  e: Equipment,
  z: Zone,
  others: Equipment[],
): Equipment | null {
  const d = footprint(e);
  for (
    let zz = z.z - z.depth / 2 + d.depth / 2 + 0.2;
    zz <= z.z + z.depth / 2 - d.depth / 2 - 0.19;
    zz += 0.25
  )
    for (
      let xx = z.x - z.width / 2 + d.width / 2 + 0.2;
      xx <= z.x + z.width / 2 - d.width / 2 - 0.19;
      xx += 0.25
    ) {
      const candidate = { ...e, x: xx, z: zz, zoneId: z.id };
      if (!others.some((o) => overlaps(candidate, o))) return candidate;
    }
  return null;
}
export function summary(e: Equipment) {
  const p = e.params,
    n = (k: string) => num(p, k);
  if (e.type === "mobile_shelving")
    return `${n("columns")}列 × ${n("groups")}组 × ${n("levels")}层 · ${p.doubleSided ? "双面" : "单面"} · ${capacity(e)} 格位`;
  if (e.type === "smart_cabinet")
    return `${n("rows")}排 × ${n("groups")}组 × ${n("doorRows") * n("doorCols")}门 · 共 ${capacity(e)} 个智能格口`;
  if (e.type === "heavy_rack")
    return `${n("rows")}排 × ${n("bays")}联 × ${n("levels")}层 · ${capacity(e)} 货位`;
  const d = dimensions(e);
  return `${d.width.toFixed(2)} × ${d.depth.toFixed(2)} × ${d.height.toFixed(2)} m`;
}
