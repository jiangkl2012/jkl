import * as T from "three";
import type { Equipment } from "../../types/warehouse";
import { dimensions, num } from "./dimensions";
import {
  bake,
  beam,
  box,
  cyl,
  dark,
  glass,
  glow,
  louvers,
  mat,
  pallet,
  panel,
  steel,
  torus,
} from "./helpers";
export function storageModel(e: Equipment) {
  const g = new T.Group(),
    p = e.params,
    n = (k: string, d = 1) => num(p, k, d),
    d = dimensions(e),
    finish = mat(String(p.finishColor || "#d6dedf"), 0.55, 0.36);
  if (e.type === "mobile_shelving") {
    const count = n("columns"),
      depth = n("columnDepth", 0.56),
      bw = n("bayWidth", 0.9),
      len = n("groups") * bw,
      hh = d.height;
    for (let j = 0; j <= n("groups"); j++)
      box(g, 0, 0.025, -len / 2 + j * bw, d.width, 0.035, 0.065, steel());
    for (let c = 0; c < count; c++) {
      const col = new T.Group();
      const base = (-count * depth) / 2 + (c + 0.5) * depth;
      const aisle =
        c >= n("openAisleIndex") && n("openAisleIndex") > 0
          ? n("aisleOpenWidth", 1.1)
          : 0;
      box(col, 0, 0.14, 0, depth - 0.025, 0.2, len + 0.06, dark());
      for (const zz of [-len / 2 + 0.2, len / 2 - 0.2]) {
        const wheel = cyl(col, 0, 0.08, zz, 0.08, depth, steel());
        wheel.rotation.z = Math.PI / 2;
      }
      for (const zz of [-len / 2, len / 2])
        box(col, 0, (hh + 0.2) / 2, zz, depth - 0.035, hh - 0.2, 0.045, finish);
      box(col, 0, hh, 0, depth + 0.025, 0.065, len + 0.08, finish);
      for (let j = 0; j <= n("groups"); j++)
        box(col, 0, hh / 2, -len / 2 + j * bw, 0.035, hh, 0.035, finish);
      for (let level = 0; level < n("levels"); level++) {
        const y = 0.27 + level * n("levelHeight", 0.36);
        box(col, 0, y, 0, depth - 0.05, 0.025, len, finish);
        for (let j = 0; j < n("groups"); j++) {
          const total = 6;
          for (let k = 0; k < total; k++) {
            if (
              (c * 17 + j * 11 + level * 7 + k * 13) % 100 >
              n("fillRatio", 78)
            )
              continue;
            const zz =
              -len / 2 + j * bw + 0.08 + ((k + 0.5) * (bw - 0.16)) / total;
            const color = [
              "#a19a7b",
              "#b8ad8f",
              "#738d83",
              "#b8b5a5",
              "#6e8d99",
            ][(j + level + k) % 5];
            box(
              col,
              0,
              y + 0.14,
              zz,
              depth * 0.77,
              0.27,
              (bw - 0.18) / total - 0.016,
              mat(color, 0.02, 0.84),
            );
            for (const side of p.doubleSided ? [-1, 1] : [1]) {
              box(
                col,
                side * depth * 0.391,
                y + 0.16,
                zz,
                0.006,
                0.095,
                0.055,
                mat("#e4e0cc", 0, 0.9),
              );
              box(
                col,
                side * depth * 0.398,
                y + 0.2,
                zz,
                0.008,
                0.014,
                0.035,
                mat("#636b65"),
              );
            }
          }
        }
      }
      louvers(col, 0, 0.65, len / 2 + 0.025, depth * 0.7, 0.3);
      panel(
        col,
        0,
        hh - 0.38,
        len / 2 + 0.05,
        depth * 0.77,
        0.28,
        `第 ${String(c + 1).padStart(2, "0")} 列`,
        ["22.6℃  46%", "运行正常"],
      );
      const wh = torus(col, 0, 1.12, len / 2 + 0.1, 0.14, 0.016, steel());
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        beam(
          col,
          new T.Vector3(0, 1.12, len / 2 + 0.1),
          new T.Vector3(
            Math.sin(a) * 0.14,
            1.12 + Math.cos(a) * 0.14,
            len / 2 + 0.1,
          ),
          0.013,
          steel(),
        );
      }
      wh.rotation.z = 0.2;
      bake(col);
      col.userData.dynamic = true;
      col.userData.aisle = {
        base: base - n("aisleOpenWidth", 1.1) / 2,
        target: base + aisle - n("aisleOpenWidth", 1.1) / 2,
      };
      col.position.x = col.userData.aisle.base;
      g.add(col);
    }
  } else if (e.type === "smart_cabinet") {
    const rows = n("rows"),
      groups = n("groups"),
      dr = n("doorRows"),
      dc = n("doorCols");
    for (let r = 0; r < rows; r++) {
      const zz = (r - (rows - 1) / 2) * 1.75;
      for (let c = 0; c < groups; c++) {
        const xx = -d.width / 2 + c * 0.85 + 0.425;
        box(g, xx, 1.1, zz, 0.83, 2.2, 0.62, finish);
        box(g, xx, 0.08, zz + 0.325, 0.8, 0.12, 0.04, dark());
        box(g, xx, 2.18, zz + 0.326, 0.78, 0.025, 0.025, glow());
        for (let y = 0; y < dr; y++)
          for (let x = 0; x < dc; x++) {
            const dw = 0.78 / dc,
              dh = 1.98 / dr;
            const dx = xx - 0.39 + x * dw,
              yy = 0.17 + y * dh;
            box(
              g,
              dx + dw / 2,
              yy + dh / 2,
              zz + 0.324,
              dw - 0.014,
              dh - 0.018,
              0.018,
              dark(),
            );
            box(
              g,
              dx + dw / 2,
              yy + 0.03,
              zz + 0.15,
              dw - 0.03,
              0.02,
              0.3,
              finish,
            );
            box(
              g,
              dx + dw * 0.5,
              yy + 0.13,
              zz + 0.1,
              dw * 0.45,
              0.16,
              0.25,
              mat("#b99565", 0.05, 0.8),
            );
            const door = new T.Group();
            box(
              door,
              dw / 2,
              dh / 2,
              0,
              dw - 0.022,
              dh - 0.024,
              0.035,
              p.transparentDoors ? glass() : finish,
            );
            for (const edge of [0, dh])
              box(door, dw / 2, edge, 0, dw, 0.015, 0.035, finish);
            for (const edge of [0, dw])
              box(door, edge, dh / 2, 0, 0.015, dh, 0.035, finish);
            box(door, dw - 0.04, dh * 0.5, 0.032, 0.018, 0.09, 0.025, steel());
            box(door, 0.04, dh - 0.04, 0.03, 0.022, 0.012, 0.01, glow());
            bake(door);
            door.position.set(dx, yy, zz + 0.355);
            door.userData.dynamic = true;
            if (r === 0 && c % 2 === 0 && x === 0 && y === dr - 2)
              door.userData.doorTarget = p.demoOpenDoor ? -0.95 : 0;
            g.add(door);
          }
      }
      if (p.hasControlHost) {
        const xx = d.width / 2 - 0.275;
        box(g, xx, 1.1, zz, 0.52, 2.2, 0.62, dark());
        panel(g, xx, 1.45, zz + 0.33, 0.42, 0.59, "智能存取", [
          "人脸识别",
          "请刷卡取件",
          "系统运行正常",
        ]);
        box(g, xx, 1.9, zz + 0.35, 0.29, 0.06, 0.04, mat("#101b22"));
        cyl(g, xx + 0.06, 1.9, zz + 0.39, 0.018, 0.015, glow());
        box(g, xx, 0.9, zz + 0.35, 0.15, 0.14, 0.02, mat("#4d6a77"));
      }
    }
  } else if (e.type === "heavy_rack") {
    const bw = n("bayWidth", 2.2),
      dep = n("depth"),
      levels = n("levels");
    for (let r = 0; r < n("rows"); r++) {
      const zz = (r - (n("rows") - 1) / 2) * (dep + 1.4);
      for (let i = 0; i <= n("bays"); i++) {
        const xx = (-n("bays") * bw) / 2 + i * bw;
        for (const side of [-1, 1]) {
          box(
            g,
            xx,
            d.height / 2,
            zz + (side * dep) / 2,
            0.1,
            d.height,
            0.1,
            mat("#24629a", 0.6, 0.4),
          );
          box(
            g,
            xx,
            0.18,
            zz + (side * dep) / 2,
            0.2,
            0.35,
            0.2,
            mat("#eac443"),
          );
        }
        for (let level = 0; level < levels; level++) {
          beam(
            g,
            new T.Vector3(xx, level * 0.85 + 0.2, zz - dep / 2),
            new T.Vector3(xx, level * 0.85 + 0.95, zz + dep / 2),
            0.035,
            mat("#38627e"),
          );
        }
      }
      for (let b = 0; b < n("bays"); b++)
        for (let l = 0; l < levels; l++) {
          const xx = (-n("bays") * bw) / 2 + (b + 0.5) * bw,
            yy = 0.18 + l * 0.85;
          for (const side of [-1, 1])
            box(
              g,
              xx,
              yy,
              zz + (side * dep) / 2,
              bw,
              0.12,
              0.065,
              mat("#ec782d", 0.45, 0.4),
            );
          if ((b * 19 + l * 13 + r * 17) % 100 < n("fillRatio", 80)) {
            pallet(g, xx - bw * 0.24, yy + 0.06, zz, bw * 0.44, dep * 0.9);
            pallet(g, xx + bw * 0.24, yy + 0.06, zz, bw * 0.44, dep * 0.9);
            if ((b + l) % 3 === 0)
              box(
                g,
                xx,
                yy + 0.48,
                zz,
                bw * 0.35,
                0.42,
                dep * 0.8,
                mat("#3a7995", 0.1, 0.65),
              );
          }
        }
    }
  } else {
    for (let i = 0; i < n("groups"); i++) {
      const xx = (i - (n("groups") - 1) / 2) * 0.85;
      box(g, xx, 1, 0, 0.8, 2, 0.6, mat("#687778", 0.7, 0.35));
      box(g, xx, 1, 0.32, 0.72, 1.87, 0.045, mat("#939f9b", 0.7, 0.35));
      for (const yy of [0.75, 1.4]) {
        const dial = cyl(g, xx - 0.15, yy, 0.37, 0.07, 0.04, steel(), 24);
        dial.rotation.x = Math.PI / 2;
        box(g, xx + 0.15, yy, 0.4, 0.13, 0.025, 0.05, steel());
      }
      box(g, xx, 1.85, 0.36, 0.04, 0.025, 0.02, glow("#59e6a5"));
    }
  }
  return g;
}
