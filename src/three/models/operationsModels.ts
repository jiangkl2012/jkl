import * as T from "three";
import type { Equipment } from "../../types/warehouse";
import { num } from "./dimensions";
import {
  bake,
  beam,
  box,
  cyl,
  dark,
  glow,
  mat,
  pallet,
  panel,
  sphere,
  steel,
  textured,
  torus,
} from "./helpers";
export function operationsModel(e: Equipment) {
  const g = new T.Group(),
    p = e.params,
    n = (k: string, v = 1) => num(p, k, v);
  if (e.type === "workbench") {
    const w = n("width", 1.8);
    box(g, 0, 0.86, 0, w, 0.07, 0.75, mat("#377e71", 0.1, 0.7));
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08])
      for (const z of [-0.28, 0.28])
        box(g, x, 0.43, z, 0.055, 0.86, 0.055, steel());
    box(g, w / 2 - 0.25, 0.45, -0.05, 0.4, 0.7, 0.6, mat("#52656e"));
    for (let j = 0; j < 3; j++)
      box(g, w / 2 - 0.25, 0.25 + j * 0.2, 0.26, 0.16, 0.02, 0.02, steel());
    box(g, 0, 1.35, -0.37, w, 1, 0.035, mat("#536972"));
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 4; j++)
        box(
          g,
          -w / 2 + 0.1 + (i * (w - 0.2)) / 10,
          1.1 + j * 0.16,
          -0.345,
          0.016,
          0.016,
          0.008,
          dark(),
        );
    for (const x of [-0.4, 0.4]) {
      box(g, x, 1.03, -0.08, 0.04, 0.3, 0.04, steel());
      panel(g, x, 1.25, 0.01, 0.65, 0.4, "库房管理", [
        "库位 运行正常",
        "智能调度就绪",
      ]);
    }
    box(g, 0, 0.92, 0.23, 0.55, 0.025, 0.16, dark());
    box(g, 0, 1.89, -0.1, w, 0.045, 0.3, steel());
    box(g, 0, 1.86, -0.05, w - 0.1, 0.012, 0.2, glow("#c8f2e6"));
    cyl(g, 0, 0.4, 0.8, 0.035, 0.6, steel());
    box(g, 0, 0.57, 0.8, 0.48, 0.1, 0.44, dark());
    box(g, 0, 0.85, 1.01, 0.46, 0.5, 0.07, dark());
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      beam(
        g,
        new T.Vector3(0, 0.15, 0.8),
        new T.Vector3(Math.sin(a) * 0.3, 0.1, 0.8 + Math.cos(a) * 0.3),
        0.025,
        steel(),
      );
    }
  }
  if (e.type === "pallet_stack") {
    for (let i = 0; i < n("cols"); i++)
      for (let j = 0; j < n("stackLevels"); j++)
        pallet(g, (i - (n("cols") - 1) / 2) * 1.25, j * 0.65, 0, 1.15, 1.05);
  }
  if (e.type === "safety_barrier") {
    const len = n("length", 3);
    for (let i = 0; i <= Math.ceil(len); i++) {
      const xx = -len / 2 + (i * len) / Math.ceil(len);
      box(g, xx, 0.03, 0, 0.24, 0.06, 0.24, dark());
      cyl(g, xx, 0.46, 0, 0.065, 0.9, textured("hazard"));
      for (const a of [-1, 1])
        sphere(g, xx + a * 0.08, 0.065, 0.08, 0.016, steel());
    }
    if (p.style === "rail")
      for (const yy of [0.4, 0.8])
        box(g, 0, yy, 0, len, 0.09, 0.07, textured("hazard"));
  }
  if (e.type === "agv_robot") {
    const body = new T.Group();
    box(body, 0, 0.23, 0, 0.8, 0.35, 1.25, mat("#da8738", 0.6, 0.32));
    box(body, 0, 0.16, 0.64, 0.7, 0.08, 0.025, dark());
    box(body, 0, 0.2, 0.66, 0.55, 0.018, 0.015, glow());
    pallet(body, 0, 0.42, 0, 0.65, 0.85);
    cyl(body, 0, 0.84, -0.45, 0.08, 0.1, dark());
    const ring = torus(body, 0, 0.045, 0, 0.69, 0.012, glow());
    ring.rotation.x = Math.PI / 2;
    bake(body);
    body.userData.dynamic = true;
    body.userData.agv = p.patrolEnabled ? n("patrolDistance", 6) : 0;
    g.add(body);
  }
  if (e.type === "forklift") {
    const yellow = mat("#dba835", 0.55, 0.35);
    box(g, 0, 0.62, 0.25, 1.1, 0.65, 1.5, yellow);
    box(g, 0, 0.65, 0.95, 1.1, 0.6, 0.3, dark());
    for (const xx of [-0.58, 0.58])
      for (const zz of [-0.55, 0.75]) {
        const tire = cyl(
          g,
          xx,
          0.3,
          zz,
          0.3,
          0.2,
          mat("#20262a", 0.1, 0.9),
          24,
        );
        tire.rotation.z = Math.PI / 2;
        const hub = cyl(g, xx * 1.02, 0.3, zz, 0.14, 0.21, steel());
        hub.rotation.z = Math.PI / 2;
      }
    for (const xx of [-0.46, 0.46]) {
      box(g, xx, 1.4, -0.65, 0.1, 2.7, 0.13, dark());
      box(g, xx, 0.32, -1.16, 0.12, 0.08, 1.1, steel());
      cyl(g, xx * 0.65, 1.2, -0.7, 0.035, 1.7, steel());
      for (const zz of [-0.45, 0.75])
        box(g, xx, 1.65, zz, 0.055, 1.6, 0.055, dark());
    }
    box(g, 0, 2.45, 0.15, 1.12, 0.07, 1.4, dark());
    for (let i = 0; i < 6; i++)
      box(g, (i - 2.5) * 0.15, 2.47, 0.15, 0.035, 0.03, 1.3, steel());
    box(g, 0, 1.03, 0.3, 0.6, 0.16, 0.6, dark());
    box(g, 0, 1.33, 0.57, 0.6, 0.55, 0.12, dark());
    const wheel = torus(g, 0, 1.45, -0.3, 0.17, 0.018, dark());
    wheel.rotation.x = -0.6;
    beam(
      g,
      new T.Vector3(0, 1, -0.2),
      new T.Vector3(0, 1.45, -0.3),
      0.035,
      steel(),
    );
    pallet(g, 0, 0.38, -1.12, 0.9, 0.8);
    for (const xx of [-0.4, 0.4])
      box(g, xx, 1, -0.72, 0.15, 0.12, 0.04, glow("#e6efd6"));
    const beacon = new T.Group();
    cyl(beacon, 0, 0, 0, 0.065, 0.12, glow("#e8a12b"));
    bake(beacon);
    beacon.position.set(0.35, 2.57, 0.5);
    beacon.userData.dynamic = true;
    beacon.userData.beacon = true;
    g.add(beacon);
  }
  return g;
}
