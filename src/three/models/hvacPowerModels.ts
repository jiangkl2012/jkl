import * as T from "three";
import type { Equipment } from "../../types/warehouse";
import { dimensions, num } from "./dimensions";
import {
  box,
  cyl,
  dark,
  glow,
  louvers,
  mat,
  panel,
  sphere,
  steel,
  textured,
  torus,
} from "./helpers";
export function hvacModel(e: Equipment) {
  const g = new T.Group(),
    p = e.params,
    d = dimensions(e),
    n = (k: string, v = 1) => num(p, k, v);
  if (e.type === "env_sensor") {
    const h = d.height;
    const mount = p.mountMode;
    if (mount === "ceiling") {
      cyl(g, 0, h / 2, 0, 0.025, h, steel());
    } else {
      box(g, 0, 0.025, 0, 0.35, 0.05, 0.35, dark());
      cyl(g, 0, h / 2, 0, 0.025, h, steel());
      if (mount === "wall") box(g, 0, h - 0.2, -0.15, 0.1, 0.3, 0.3, steel());
    }
    box(g, 0, h, 0, 0.24, 0.3, 0.13, mat("#e1e6df"));
    panel(g, 0, h + 0.02, 0.073, 0.18, 0.12, "环境监测", [
      `${n("temperature", 22.6)}℃`,
      `${n("humidity", 46)}%`,
    ]);
    sphere(g, 0.07, h - 0.09, 0.08, 0.018, glow());
    const ring = new T.Mesh(
      new T.RingGeometry(
        n("detectRadius", 3) - 0.035,
        n("detectRadius", 3),
        100,
      ),
      new T.MeshBasicMaterial({
        color: "#57d9c1",
        transparent: true,
        opacity: 0.5,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.userData.overlay = "sensors";
    g.add(ring);
    const disc = new T.Mesh(
      new T.CircleGeometry(n("detectRadius", 3), 64),
      new T.MeshBasicMaterial({
        color: "#40c8ac",
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.045;
    disc.userData.overlay = "sensors";
    g.add(disc);
  } else if (e.type === "server_rack") {
    for (let i = 0; i < n("units"); i++) {
      const x = (i - (n("units") - 1) / 2) * 0.7;
      box(g, x, 1.15, 0, 0.67, 2.3, 1.02, dark());
      box(g, x, 1.16, 0.525, 0.58, 2.12, 0.02, mat("#0c151c"));
      for (let u = 0; u < Math.round((18 * n("utilization", 85)) / 100); u++) {
        const y = 0.19 + u * 0.111;
        box(
          g,
          x,
          y,
          0.55,
          0.54,
          0.085,
          0.045,
          mat(u % 3 ? "#3d484f" : "#647078", 0.7, 0.38),
        );
        box(g, x - 0.18, y, 0.578, 0.07, 0.035, 0.012, mat("#111e25"));
        for (let j = 0; j < 3; j++)
          box(
            g,
            x + 0.13 + j * 0.035,
            y,
            0.58,
            0.013,
            0.012,
            0.009,
            glow(j === 2 ? "#dfa948" : "#52dca9"),
          );
      }
      box(g, x, 1.17, 0.592, 0.57, 2.12, 0.006, textured("mesh"));
      for (const side of [-1, 1])
        box(g, x + side * 0.31, 1.15, 0.6, 0.016, 2.1, 0.025, glow("#339eae"));
      for (let j = 0; j < 2; j++) {
        const fan = torus(g, x, 2.31, (j - 0.5) * 0.47, 0.18, 0.017, steel());
        fan.rotation.x = Math.PI / 2;
      }
      box(g, x, 2.4, -0.3, 0.67, 0.06, 0.2, dark());
      const activity = box(
        g,
        x + 0.24,
        1.98,
        0.61,
        0.025,
        0.07,
        0.012,
        glow("#5ff0bf"),
      );
      activity.userData.dynamic = true;
      activity.userData.serverLED = i + 1;
    }
  } else {
    const units = n("units"),
      step = d.width / units;
    for (let i = 0; i < units; i++) {
      const xx = (i - (units - 1) / 2) * step;
      const power = e.type === "power_cabinet",
        small = e.type === "dehumidifier",
        ahu = e.type === "hvac_unit",
        h = d.height;
      box(
        g,
        xx,
        h / 2,
        0,
        step - 0.04,
        h,
        0.7,
        mat(power ? "#9ca8aa" : small ? "#91a0a4" : "#526671", 0.65, 0.4),
      );
      box(
        g,
        xx,
        h / 2,
        0.365,
        step - 0.12,
        h - 0.14,
        0.035,
        mat("#b5c0c2", 0.65, 0.4),
      );
      louvers(g, xx, h * 0.36, 0.4, step * 0.77, h * 0.5);
      panel(
        g,
        xx,
        h * 0.83,
        0.41,
        step * 0.46,
        h * 0.13,
        power ? "供电监测" : small ? "除湿控制" : "温控系统",
        power
          ? ["电压 380V", "负载 42%"]
          : [`${n("targetTemp", 22)}℃`, "湿度 46%"],
      );
      box(g, xx + step * 0.36, h * 0.7, 0.42, 0.018, 0.2, 0.025, dark());
      if (power) {
        for (let k = 0; k < 3; k++)
          box(g, xx + (k - 1) * 0.15, h * 0.59, 0.42, 0.07, 0.1, 0.035, dark());
        panel(g, xx, h * 0.16, 0.42, step * 0.5, 0.2, "⚡ 高压危险", []);
        sphere(g, xx, h + 0.06, 0, 0.06, glow("#e8a947"));
      }
      if (small) {
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            sphere(g, xx + a * step * 0.35, 0.05, b * 0.26, 0.07, dark());
        for (const side of [-1, 1])
          box(g, xx + (side * step) / 2, h * 0.7, 0, 0.05, 0.08, 0.3, dark());
      }
      if (ahu) {
        box(g, 0, h + 0.28, -0.1, 0.65, 0.55, 0.65, steel());
        for (const x of [-0.45, 0.45]) {
          const fan = torus(g, x, 1.15, 0.41, 0.28, 0.035, dark());
          for (let j = 0; j < 4; j++) {
            const blade = box(g, x, 1.15, 0.42, 0.38, 0.06, 0.02, steel());
            blade.rotation.z = (j * Math.PI) / 2 + 0.5;
          }
          fan.rotation.z = 0.4;
        }
      }
      if ((e.type === "precision_ac" && p.airflowActive) || ahu || small) {
        const airflow = new T.Group();
        airflow.userData.overlay = "airflow";
        airflow.userData.dynamic = true;
        for (let k = 0; k < 22; k++) {
          const particle = sphere(
            airflow,
            xx + ((k % 4) - 1.5) * step * 0.17,
            h - 0.15 + (k % 7) * 0.12,
            0.6 + (k / 22) * 1.8,
            0.023,
            glow("#58d9ed"),
          );
          particle.userData.particle = {
            x: particle.position.x,
            y: particle.position.y,
            phase: k / 22,
            h,
          };
        }
        g.add(airflow);
      }
    }
  }
  return g;
}
