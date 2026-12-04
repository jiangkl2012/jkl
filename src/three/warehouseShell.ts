import * as T from "three";
import type { Warehouse, Zone } from "../types/warehouse";
import {
  bake,
  beam,
  box,
  dark,
  glow,
  mat,
  panel,
  steel,
  textured,
} from "./models/helpers";
import { textTexture, texture } from "./textures";
export function warehouseShell(config: Warehouse["config"]) {
  const g = new T.Group(),
    w = config.lengthX,
    d = config.widthZ,
    h = config.heightY;
  const floorMap = texture("floor");
  const floor = new T.Mesh(
    new T.BoxGeometry(w, 0.22, d),
    new T.MeshStandardMaterial({
      map: floorMap,
      roughnessMap: floorMap,
      bumpMap: floorMap,
      bumpScale: 0.014,
      metalness: 0.18,
      roughness: 0.48,
    }),
  );
  floor.position.y = -0.13;
  floor.receiveShadow = true;
  g.add(floor);
  box(g, 0, -0.3, 0, w + 0.35, 0.2, d + 0.35, dark());
  // Low cutaway walls and skeletal H-columns retain spatial scale without hiding equipment.
  for (const side of [-1, 1])
    box(g, (side * w) / 2, 0.26, 0, 0.13, 0.55, d, mat("#60777f", 0.6, 0.6));
  box(g, 0, 0.26, -d / 2, w, 0.55, 0.14, mat("#60777f", 0.6, 0.6));
  for (let i = 0; i <= 4; i++) {
    const x = -w / 2 + (i * w) / 4;
    for (const z of [-d / 2, d / 2]) {
      for (const xx of [-0.12, 0.12])
        box(g, x + xx, h / 2, z, 0.045, h, 0.34, steel());
      box(g, x, h / 2, z, 0.24, h, 0.045, steel());
      box(g, x, 0.07, z, 0.5, 0.14, 0.5, dark());
    }
    // Sparse overhead cross members along the rear edge, rather than an opaque roof.
    box(g, x, h - 0.2, -d / 2, 0.14, 0.24, 2.2, dark());
    beam(
      g,
      new T.Vector3(x, h - 1, -d / 2),
      new T.Vector3(x, h - 0.2, -d / 2 + 1),
      0.08,
      steel(),
    );
    box(g, x, h - 0.35, -d / 2 + 1, 0.7, 0.06, 1.2, steel());
    box(g, x, h - 0.39, -d / 2 + 1, 0.62, 0.025, 1.05, glow("#dbf5e8"));
  }
  box(g, 0, h, -d / 2, w, 0.22, 0.18, dark());
  box(g, 0, h - 0.7, -d / 2, w, 0.1, 0.1, steel());
  for (let i = 0; i < 8; i++)
    beam(
      g,
      new T.Vector3(-w / 2 + (i * w) / 8, h, -d / 2),
      new T.Vector3(-w / 2 + ((i + 1) * w) / 8, h - 0.7, -d / 2),
      0.05,
      steel(),
    );
  for (const x of [-4.5, 4.5]) {
    box(g, x, 0.012, 1.8, 0.035, 0.008, d - 4, mat("#d2b656", 0.1, 0.8));
    for (let z = -4; z < d / 2 - 1; z += 1.2)
      box(g, x + 0.12, 0.014, z, 0.025, 0.008, 0.55, mat("#c6ad55", 0.1, 0.8));
  }
  for (const z of [-5.5, 9.4]) {
    box(g, 0, 0.015, z, w - 1, 0.008, 0.04, mat("#d9b952", 0.1, 0.7));
  }
  for (let i = 0; i < 8; i++)
    box(
      g,
      -3.7 + i * 0.44,
      0.016,
      9.95,
      0.24,
      0.008,
      0.75,
      mat("#dbdecf", 0.1, 0.8),
    );
  // Roller loading door behind the presentation, its lower edge intentionally cut away.
  box(g, -w / 2 + 0.07, 1.7, 3, 0.08, 3.4, 4.5, dark());
  for (let i = 0; i < 18; i++)
    box(g, -w / 2 + 0.12, 0.2 + i * 0.18, 3, 0.055, 0.14, 4.1, steel());
  box(g, -w / 2 + 0.16, 0.1, 3, 0.08, 0.17, 4.3, textured("hazard"));
  panel(
    g,
    0,
    3.3,
    -d / 2 + 0.13,
    5.4,
    0.55,
    "智库 · 智慧档案与物联网示范库房",
    [],
  );
  return bake(g);
}
export function zoneModel(z: Zone) {
  const g = new T.Group();
  const floor = new T.Mesh(
    new T.PlaneGeometry(z.width, z.depth),
    new T.MeshBasicMaterial({
      color: z.color,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.008;
  g.add(floor);
  for (const side of [-1, 1]) {
    box(
      g,
      (side * z.width) / 2,
      0.025,
      0,
      0.022,
      0.018,
      z.depth,
      glow(z.color),
    );
    box(
      g,
      0,
      0.025,
      (side * z.depth) / 2,
      z.width,
      0.018,
      0.022,
      glow(z.color),
    );
  }
  for (const xx of [-1, 1])
    for (const zz of [-1, 1]) {
      box(
        g,
        (xx * z.width) / 2,
        0.14,
        (zz * z.depth) / 2,
        0.09,
        0.28,
        0.09,
        mat(z.color),
      );
      box(
        g,
        (xx * z.width) / 2,
        0.28,
        (zz * z.depth) / 2,
        0.09,
        0.025,
        0.09,
        glow(z.color),
      );
    }
  const tex = textTexture(z.name, z.color, "rgba(9,24,31,.94)");
  const label = new T.Mesh(
    new T.PlaneGeometry(Math.min(z.width - 0.5, 4.9), 0.6),
    new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  label.rotation.x = -Math.PI / 2;
  label.position.set(0, 0.041, z.depth / 2 - 0.45);
  g.add(label);
  g.position.set(z.x, 0, z.z);
  g.userData.zoneId = z.id;
  return g;
}
