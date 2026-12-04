import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { screenTexture, texture } from "../textures";
const materials = new Map<string, T.MeshStandardMaterial>();
export const mat = (
  color: string,
  metalness = 0.35,
  roughness = 0.48,
  emissive = false,
) => {
  const k = `${color}${metalness}${roughness}${emissive}`;
  if (!materials.has(k))
    materials.set(
      k,
      new T.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        ...(emissive ? { emissive: color, emissiveIntensity: 2.8 } : {}),
      }),
    );
  materials.get(k)!.userData.shared = true;
  return materials.get(k)!;
};
export const steel = () => mat("#87979e", 0.8, 0.28);
export const dark = () => mat("#24313b", 0.6, 0.4);
export const glow = (c = "#48e9d1") => mat(c, 0.2, 0.25, true);
const maps = new Map<string, T.Material>();
export function textured(
  kind: "carton" | "wood" | "hazard" | "metal" | "mesh",
) {
  if (!maps.has(kind))
    maps.set(
      kind,
      new T.MeshStandardMaterial({
        map: texture(kind),
        metalness: kind === "metal" ? 0.75 : 0.05,
        roughness: 0.7,
        transparent: kind === "mesh",
        side: T.DoubleSide,
      }),
    );
  maps.get(kind)!.userData.shared = true;
  return maps.get(kind)!;
}
export function box(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  m: T.Material,
) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
export function cyl(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  m: T.Material,
  segments = 12,
) {
  const mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, segments), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}
export function sphere(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  m: T.Material,
) {
  const s = new T.Mesh(new T.SphereGeometry(r, 16, 12), m);
  s.position.set(x, y, z);
  g.add(s);
  return s;
}
export function torus(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  tube: number,
  m: T.Material,
) {
  const mesh = new T.Mesh(new T.TorusGeometry(r, tube, 8, 24), m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
export function beam(
  g: T.Object3D,
  a: T.Vector3,
  b: T.Vector3,
  size: number,
  m: T.Material,
) {
  const v = b.clone().sub(a);
  const o = box(g, 0, 0, 0, size, v.length(), size, m);
  o.position.copy(a.clone().add(b).multiplyScalar(0.5));
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
}
export function panel(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  title: string,
  lines: string[],
  large = false,
) {
  box(g, x, y, z - 0.025, w + 0.06, h + 0.06, 0.075, dark());
  const tex = screenTexture(title, lines, large);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: "#ffffff",
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
  );
  mesh.position.set(x, y, z + 0.018);
  g.add(mesh);
  return tex;
}
export function louvers(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  box(g, x, y, z, w, h, 0.03, dark());
  for (let i = 0; i < 10; i++)
    box(
      g,
      x,
      y - h / 2 + (i * h) / 10,
      z + 0.025,
      w - 0.04,
      0.017,
      0.035,
      steel(),
    );
}
export function pallet(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w = 1,
  d = 0.85,
  loaded = true,
) {
  for (let i = 0; i < 5; i++)
    box(
      g,
      x - w / 2 + ((i + 0.5) * w) / 5,
      y + 0.09,
      z,
      w / 5 - 0.025,
      0.08,
      d,
      textured("wood"),
    );
  for (const a of [-0.35, 0.35])
    box(g, x + a * w, y + 0.025, z, 0.12, 0.1, d, textured("wood"));
  if (loaded) {
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        box(
          g,
          x + (i - 0.5) * w * 0.47,
          y + 0.37,
          z + (j - 0.5) * d * 0.47,
          w * 0.44,
          0.46,
          d * 0.44,
          textured("carton"),
        );
  }
}
// Bake static subtrees by material; animated children remain independent and movable.
export function bake(group: T.Group) {
  group.updateMatrixWorld(true);
  const bins = new Map<T.Material, T.BufferGeometry[]>();
  const remove: T.Object3D[] = [];
  function walk(o: T.Object3D) {
    for (const child of [...o.children]) {
      if (child.userData.dynamic || child.userData.overlay) continue;
      if (child instanceof T.Mesh && child.material instanceof T.Material) {
        const arr = bins.get(child.material) || [];
        arr.push(child.geometry.clone().applyMatrix4(child.matrixWorld));
        bins.set(child.material, arr);
        remove.push(child);
      } else walk(child);
    }
  }
  walk(group);
  remove.forEach((o) => {
    (o as T.Mesh).geometry.dispose();
    o.removeFromParent();
  });
  for (const [m, geos] of bins) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) {
      const mesh = new T.Mesh(merged, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
export function glass() {
  return new T.MeshStandardMaterial({
    color: "#7cc5c9",
    transparent: true,
    opacity: 0.25,
    metalness: 0.35,
    roughness: 0.15,
    depthWrite: false,
  });
}
