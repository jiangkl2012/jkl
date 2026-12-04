import * as T from "three";
import type { Equipment } from "../../types/warehouse";
import { dimensions, num } from "./dimensions";
import {
  bake,
  box,
  cyl,
  dark,
  glass,
  glow,
  mat,
  panel,
  sphere,
  steel,
  torus,
} from "./helpers";
export function securityModel(e: Equipment) {
  const g = new T.Group(),
    p = e.params,
    d = dimensions(e),
    n = (k: string, v = 1) => num(p, k, v);
  if (e.type === "access_gate") {
    for (let i = 0; i <= n("lanes"); i++) {
      const x = -d.width / 2 + 0.15 + i * 1.1;
      box(g, x, 0.5, 0, 0.27, 1, 1.2, steel());
      box(g, x, 0.99, 0.15, 0.25, 0.03, 0.85, glow());
      box(g, x, 1.08, 0.35, 0.21, 0.13, 0.22, dark());
      panel(g, x, 1.12, 0.47, 0.14, 0.1, "通行", ["核验通过"]);
      if (i < n("lanes")) box(g, x + 0.55, 0.55, 0, 0.72, 0.65, 0.035, glass());
    }
  }
  if (e.type === "security_camera") {
    const h = n("mountHeight", 4.2);
    cyl(g, 0, h / 2, -0.2, 0.035, h, steel());
    box(g, 0, h, -0.05, 0.08, 0.08, 0.5, steel());
    const head = new T.Group();
    if (p.cameraType === "dome") {
      sphere(head, 0, -0.05, 0, 0.17, mat("#dce2df"));
      sphere(head, 0, -0.12, 0.03, 0.12, dark());
    } else {
      box(head, 0, -0.05, 0.1, 0.22, 0.2, 0.45, mat("#dce2df"));
      box(head, 0, 0.07, 0.15, 0.28, 0.035, 0.5, mat("#abbabe"));
    }
    const lens = cyl(head, 0, -0.09, 0.3, 0.07, 0.04, dark(), 24);
    lens.rotation.x = Math.PI / 2;
    torus(head, 0, -0.09, 0.325, 0.054, 0.006, glow("#d95d58"));
    bake(head);
    head.position.y = h;
    head.userData.dynamic = true;
    head.userData.camera = p.patrolEnabled;
    const cone = new T.Mesh(
      new T.ConeGeometry(
        Math.tan((n("fovAngle", 70) * Math.PI) / 360) * 3.8,
        3.8,
        32,
        1,
        true,
      ),
      new T.MeshBasicMaterial({
        color: "#44d6bb",
        transparent: true,
        opacity: 0.045,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, -0.09, 2.2);
    cone.userData.overlay = "cameras";
    head.add(cone);
    g.add(head);
  }
  if (e.type === "fire_suppression") {
    box(g, 0, 0.08, 0, d.width, 0.12, 0.6, dark());
    for (let i = 0; i < n("cylinders"); i++) {
      const xx = (i - (n("cylinders") - 1) / 2) * 0.42;
      cyl(g, xx, 0.8, 0, 0.165, 1.45, mat("#b92e32", 0.5, 0.25), 24);
      sphere(g, xx, 1.52, 0, 0.162, mat("#b92e32", 0.5, 0.25));
      cyl(g, xx, 1.75, 0, 0.035, 0.28, mat("#bea56a", 0.8, 0.27));
      torus(g, xx, 1.79, 0.07, 0.052, 0.009, steel());
      box(g, xx, 0.92, 0.17, 0.13, 0.26, 0.008, mat("#e7e1cf"));
      cyl(g, xx, 1.9, 0, 0.024, 0.15, steel());
    }
    box(g, 0, 1.95, 0, d.width, 0.05, 0.05, steel());
    for (const y of [0.5, 1.25])
      box(g, 0, y, 0.18, d.width, 0.05, 0.04, steel());
  }
  if (e.type === "fire_hydrant") {
    box(g, 0, 0.75, 0, 0.8, 1.3, 0.3, mat("#b82f33", 0.45, 0.28));
    box(g, 0, 0.75, 0.16, 0.67, 1.05, 0.025, glass());
    for (let i = 0; i < 4; i++)
      torus(
        g,
        -0.08,
        0.72,
        0.18,
        0.22 - i * 0.03,
        0.022,
        mat("#d7ceb0", 0, 0.9),
      );
    box(g, 0.22, 0.7, 0.19, 0.045, 0.5, 0.04, steel());
    panel(g, 0, 1.24, 0.18, 0.68, 0.15, "消火栓 119", []);
  }
  if (e.type === "led_display") {
    for (const side of [-1, 1]) {
      box(g, side * d.width * 0.35, 0.6, 0, 0.09, 1.2, 0.15, steel());
      box(g, side * d.width * 0.35, 0.04, 0.08, 0.6, 0.08, 0.7, dark());
    }
    const tex = panel(
      g,
      0,
      1 + n("height", 2.4) / 2,
      0.05,
      n("width", 4.4),
      n("height", 2.4),
      "智慧库房 · 全域运行态势",
      [
        "区域 05   设备 32",
        "环境 22.6℃   湿度 46%",
        "存储系统运行正常",
        "设备在线率 100%",
      ],
      true,
    );
    g.userData.dashboard = tex;
    box(g, 0, 1 + n("height", 2.4) + 0.06, 0.05, d.width, 0.025, 0.06, glow());
  }
  return g;
}
