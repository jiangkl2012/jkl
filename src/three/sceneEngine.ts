import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import type {
  Equipment,
  Layers,
  Theme,
  Warehouse,
  Zone,
} from "../types/warehouse";
import { createModel, disposeObject } from "./models/modelFactory";
import { dimensions } from "./models/dimensions";
import { warehouseShell, zoneModel } from "./warehouseShell";
import { drawScreen, textTexture } from "./textures";
import { capacity } from "./models/dimensions";
export interface EngineCallbacks {
  select: (id: string | null) => void;
  move: (id: string, x: number, z: number) => void;
  zone: (rect: { x: number; z: number; width: number; depth: number }) => void;
  stats: (fps: number, calls: number) => void;
  error: (text: string) => void;
}
export class SceneEngine {
  readonly renderer: T.WebGLRenderer;
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(42, 1, 0.1, 300);
  readonly controls: OrbitControls;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private ambient = new T.HemisphereLight("#e0f6ff", "#4d5a64", 2);
  private sun = new T.DirectionalLight("#fff1da", 3.2);
  private fill = new T.DirectionalLight("#9cddf3", 1.5);
  private env: T.WebGLRenderTarget;
  private modelRoot = new T.Group();
  private zoneRoot = new T.Group();
  private shell: T.Group | null = null;
  private modelCache = new Map<string, { key: string; object: T.Group }>();
  private warehouse: Warehouse | null = null;
  private selected: string | null = null;
  private selection: T.Box3Helper;
  private raycaster = new T.Raycaster();
  private mouse = new T.Vector2();
  private plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private resizeObserver: ResizeObserver;
  private frame = 0;
  private disposed = false;
  private time = 0;
  private last = 0;
  private fpsTime = 0;
  private fpsFrames = 0;
  private lastDashboard = -1;
  private cameraTarget: { eye: T.Vector3; target: T.Vector3 } | null = null;
  private pressed = new Set<string>();
  private pointer: {
    x: number;
    y: number;
    floor: T.Vector3 | null;
    id: string | null;
    dragged: boolean;
    offset?: T.Vector3;
  } | null = null;
  private drawing: T.Line | null = null;
  private pathMode = "overview";
  private orbit = false;
  private lookYaw = 0;
  private lookPitch = -0.12;
  private walking = false;
  private movePreview: T.Group | null = null;
  mode: "select" | "draw" = "select";
  snap = 0.25;
  layers: Layers = {
    sensors: true,
    airflow: true,
    cameras: false,
    labels: false,
    animation: true,
  };
  constructor(
    private host: HTMLDivElement,
    private cb: EngineCallbacks,
  ) {
    this.renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.setClearColor("#253641");
    this.renderer.domElement.setAttribute(
      "aria-label",
      "可交互三维库房，拖动旋转，滚轮缩放",
    );
    host.append(this.renderer.domElement);
    const pmrem = new T.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.env.texture;
    room.dispose();
    pmrem.dispose();
    this.scene.add(
      this.ambient,
      this.sun,
      this.fill,
      this.modelRoot,
      this.zoneRoot,
    );
    this.sun.position.set(-12, 24, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -24,
      right: 24,
      top: 24,
      bottom: -24,
      near: 1,
      far: 70,
    });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.025;
    this.fill.position.set(10, 12, -9);
    this.camera.position.set(29, 27, 34);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 120;
    this.controls.target.set(0, 0, 0);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.38, 0.4, 0.88);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.selection = new T.Box3Helper(new T.Box3(), new T.Color("#6cf4d8"));
    this.selection.visible = false;
    this.selection.renderOrder = 5;
    this.scene.add(this.selection);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    const el = this.renderer.domElement;
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointermove", this.onMove);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointercancel", this.onCancel);
    el.addEventListener("dblclick", this.onDouble);
    el.addEventListener("webglcontextlost", this.onContextLost);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.frame = requestAnimationFrame(this.animate);
  }
  private resize() {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  }
  setTheme(theme: Theme) {
    const day = theme === "day";
    const background = day
      ? "#172832"
      : theme === "night"
        ? "#050c13"
        : "#0a1c2b";
    this.scene.background = new T.Color(background);
    this.renderer.setClearColor(background);
    this.scene.environmentIntensity = day
      ? 0.5
      : theme === "night"
        ? 0.2
        : 0.25;
    this.ambient.intensity = day ? 1.15 : theme === "night" ? 0.4 : 0.5;
    this.sun.intensity = day ? 2.3 : theme === "night" ? 0.65 : 1.1;
    this.sun.color.set(day ? "#fff0d8" : "#79b8eb");
    this.fill.intensity = day ? 0.8 : theme === "night" ? 1.2 : 0.85;
    this.bloom.strength = day ? 0.18 : 0.42;
    this.renderer.toneMappingExposure = day ? 0.95 : 0.9;
  }

  sync(w: Warehouse, selected: string | null) {
    const shellChanged =
      !this.warehouse ||
      JSON.stringify(this.warehouse.config) !== JSON.stringify(w.config);
    if (shellChanged) {
      if (this.shell) disposeObject(this.shell);
      this.shell = warehouseShell(w.config);
      this.scene.add(this.shell);
    }
    if (
      !this.warehouse ||
      JSON.stringify(this.warehouse.zones) !== JSON.stringify(w.zones)
    ) {
      for (const c of [...this.zoneRoot.children]) disposeObject(c);
      w.zones.forEach((z) => this.zoneRoot.add(zoneModel(z)));
    }
    const ids = new Set(w.equipment.map((e) => e.id));
    for (const [id, v] of this.modelCache)
      if (!ids.has(id)) {
        disposeObject(v.object);
        this.modelCache.delete(id);
      }
    for (const e of w.equipment) {
      const key = JSON.stringify({
          type: e.type,
          params: e.params,
          name: e.name,
        }),
        old = this.modelCache.get(e.id);
      let object = old?.object;
      if (old?.key !== key) {
        const priorAisle: number[] = [],
          priorDoors: number[] = [];
        old?.object.traverse((o) => {
          if (o.userData.aisle) priorAisle.push(o.position.x);
          if (o.userData.doorTarget !== undefined)
            priorDoors.push(o.rotation.y);
        });
        if (old) disposeObject(old.object);
        object = createModel({ ...e, x: 0, z: 0, rotation: 0 });
        let aisleIndex = 0,
          doorIndex = 0;
        object.traverse((o) => {
          if (o.userData.aisle) {
            if (priorAisle[aisleIndex] !== undefined)
              o.position.x = priorAisle[aisleIndex];
            aisleIndex++;
          }
          if (o.userData.doorTarget !== undefined) {
            if (priorDoors[doorIndex] !== undefined)
              o.rotation.y = priorDoors[doorIndex];
            doorIndex++;
          }
        });
        const badge = new T.Sprite(
          new T.SpriteMaterial({ map: textTexture(e.name), depthTest: false }),
        );
        badge.position.y = dimensions(e).height + 0.4;
        badge.scale.set(2.4, 0.3, 1);
        badge.userData.overlay = "labels";
        object.add(badge);
        this.modelRoot.add(object);
        this.modelCache.set(e.id, { key, object });
      }
      object!.position.set(e.x, 0, e.z);
      object!.rotation.y = (e.rotation * Math.PI) / 180;
    }
    this.warehouse = w;
    this.lastDashboard = -1;
    this.selected = selected;
    this.updateSelection();
  }
  private updateSelection() {
    const e = this.warehouse?.equipment.find((e) => e.id === this.selected),
      z = this.warehouse?.zones.find((z) => z.id === this.selected);
    if (e) {
      const d = dimensions(e);
      const v = new T.Vector3(d.width, d.height, d.depth);
      if (e.rotation % 180) [v.x, v.z] = [v.z, v.x];
      this.selection.box.setFromCenterAndSize(
        new T.Vector3(e.x, d.height / 2, e.z),
        v.addScalar(0.12),
      );
    } else if (z) {
      this.selection.box.setFromCenterAndSize(
        new T.Vector3(z.x, 0.08, z.z),
        new T.Vector3(z.width, 0.1, z.depth),
      );
    }
    this.selection.visible = !!(e || z);
  }
  preset(mode: string) {
    this.pathMode = mode;
    this.walking = mode === "walk";
    this.orbit = mode === "orbit";
    this.controls.enabled = !this.walking && this.mode !== "draw";
    if (this.walking) {
      this.cameraTarget = null;
      this.camera.position.set(-4.5, 1.68, 9);
      this.lookYaw = 0;
      this.lookPitch = -0.02;
      return;
    }
    const c = this.warehouse?.config || {
      lengthX: 32,
      widthZ: 22,
      heightY: 7.5,
    };
    const scale = Math.max(c.lengthX / 32, c.widthZ / 22);
    if (mode === "focus") {
      const e = this.warehouse?.equipment.find((e) => e.id === this.selected);
      const z = this.warehouse?.zones.find((z) => z.id === this.selected);
      if (e) {
        const d = dimensions(e),
          center = new T.Vector3(e.x, d.height * 0.45, e.z),
          dist = Math.max(d.width, d.depth, d.height) * 1.4;
        this.cameraTarget = {
          eye: center
            .clone()
            .add(new T.Vector3(dist * 0.7, dist * 0.55, dist * 0.85)),
          target: center,
        };
      } else if (z)
        this.cameraTarget = {
          eye: new T.Vector3(
            z.x + z.width * 0.8,
            Math.max(z.width, z.depth) * 1.3,
            z.z + z.depth * 0.9,
          ),
          target: new T.Vector3(z.x, 0, z.z),
        };
      return;
    }
    this.cameraTarget =
      mode === "top"
        ? { eye: new T.Vector3(0, 45 * scale, 0.01), target: new T.Vector3() }
        : {
            eye: new T.Vector3(29 * scale, 27 * scale, 34 * scale),
            target: new T.Vector3(0, 0.2, 0),
          };
  }
  setMode(mode: "select" | "draw") {
    this.mode = mode;
    this.controls.enabled = mode !== "draw" && !this.walking;
    this.renderer.domElement.style.cursor =
      mode === "draw" ? "crosshair" : "grab";
  }
  private floorAt(event: PointerEvent | MouseEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.mouse, this.camera);
    return this.raycaster.ray.intersectPlane(this.plane, new T.Vector3());
  }
  private hit(event: PointerEvent | MouseEvent) {
    this.floorAt(event);
    for (const h of this.raycaster.intersectObjects(
      this.modelRoot.children,
      true,
    )) {
      let o: T.Object3D | null = h.object;
      while (o && o !== this.modelRoot) {
        if (o.userData.equipmentId) return String(o.userData.equipmentId);
        o = o.parent;
      }
    }
    return null;
  }
  private onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const floor = this.floorAt(e)?.clone() || null,
      id = this.mode === "select" ? this.hit(e) : null;
    this.pointer = { x: e.clientX, y: e.clientY, floor, id, dragged: false };
    if (this.walking) {
      this.controls.enabled = false;
      return;
    }
    if (id) {
      this.cb.select(id);
      this.controls.enabled = false;
      const obj = this.modelCache.get(id)?.object;
      if (obj && floor) this.pointer.offset = obj.position.clone().sub(floor);
      this.movePreview = obj || null;
    }
    if (this.mode === "draw") this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };
  private onMove = (e: PointerEvent) => {
    const p = this.pointer;
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (Math.hypot(dx, dy) > 5) p.dragged = true;
    if (this.walking && p.dragged) {
      this.lookYaw -= e.movementX * 0.004;
      this.lookPitch = T.MathUtils.clamp(
        this.lookPitch - e.movementY * 0.004,
        -1.3,
        1.3,
      );
      return;
    }
    const f = this.floorAt(e);
    if (!f || !p.floor || !p.dragged) return;
    if (this.mode === "draw") {
      const a = p.floor,
        b = f;
      const pts = [
        new T.Vector3(a.x, 0.08, a.z),
        new T.Vector3(b.x, 0.08, a.z),
        new T.Vector3(b.x, 0.08, b.z),
        new T.Vector3(a.x, 0.08, b.z),
        new T.Vector3(a.x, 0.08, a.z),
      ];
      if (this.drawing) {
        this.drawing.geometry.dispose();
        this.drawing.geometry = new T.BufferGeometry().setFromPoints(pts);
      } else {
        this.drawing = new T.Line(
          new T.BufferGeometry().setFromPoints(pts),
          new T.LineBasicMaterial({ color: "#5ef0d3" }),
        );
        this.scene.add(this.drawing);
      }
      this.host.dataset.drawing = `${Math.abs(a.x - b.x).toFixed(2)} × ${Math.abs(a.z - b.z).toFixed(2)} m`;
    } else if (this.movePreview && p.offset) {
      const config = this.warehouse!.config,
        eq = this.warehouse!.equipment.find((e) => e.id === p.id)!,
        d = dimensions(eq),
        rot = eq.rotation % 180;
      const width = rot ? d.depth : d.width,
        depth = rot ? d.width : d.depth;
      const snap = (n: number) =>
        this.snap ? Math.round(n / this.snap) * this.snap : n;
      this.movePreview.position.x = T.MathUtils.clamp(
        snap(f.x + p.offset.x),
        -config.lengthX / 2 + width / 2,
        config.lengthX / 2 - width / 2,
      );
      this.movePreview.position.z = T.MathUtils.clamp(
        snap(f.z + p.offset.z),
        -config.widthZ / 2 + depth / 2,
        config.widthZ / 2 - depth / 2,
      );
    }
  };
  private onUp = (e: PointerEvent) => {
    const p = this.pointer;
    if (!p) return;
    const f = this.floorAt(e);
    if (!this.walking) {
      if (this.mode === "draw" && p.dragged && p.floor && f) {
        const w = this.warehouse!.config;
        const a = p.floor,
          b = f;
        const x1 = T.MathUtils.clamp(
            Math.min(a.x, b.x),
            -w.lengthX / 2,
            w.lengthX / 2,
          ),
          x2 = T.MathUtils.clamp(
            Math.max(a.x, b.x),
            -w.lengthX / 2,
            w.lengthX / 2,
          ),
          z1 = T.MathUtils.clamp(
            Math.min(a.z, b.z),
            -w.widthZ / 2,
            w.widthZ / 2,
          ),
          z2 = T.MathUtils.clamp(
            Math.max(a.z, b.z),
            -w.widthZ / 2,
            w.widthZ / 2,
          );
        if (x2 - x1 >= 0.5 && z2 - z1 >= 0.5)
          this.cb.zone({
            x: (x1 + x2) / 2,
            z: (z1 + z2) / 2,
            width: Math.round((x2 - x1) * 4) / 4,
            depth: Math.round((z2 - z1) * 4) / 4,
          });
      } else if (p.dragged && this.movePreview && p.id)
        this.cb.move(
          p.id,
          this.movePreview.position.x,
          this.movePreview.position.z,
        );
      else if (!p.dragged) {
        if (p.id) this.cb.select(p.id);
        else {
          const z = this.warehouse?.zones.find(
            (z) =>
              f &&
              Math.abs(f.x - z.x) <= z.width / 2 &&
              Math.abs(f.z - z.z) <= z.depth / 2,
          );
          this.cb.select(z?.id || null);
        }
      }
    }
    this.onCancel();
  };
  private onCancel = () => {
    this.pointer = null;
    this.movePreview = null;
    this.controls.enabled = this.mode === "select" && !this.walking;
    if (this.drawing) {
      this.drawing.geometry.dispose();
      this.drawing.removeFromParent();
      this.drawing = null;
    }
    delete this.host.dataset.drawing;
  };
  private onDouble = (e: MouseEvent) => {
    const id = this.hit(e);
    if (id) {
      this.selected = id;
      this.cb.select(id);
      this.preset("focus");
    }
  };
  private onKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).matches("input,textarea,select")) return;
    this.pressed.add(e.key.toLowerCase());
    if (
      this.walking &&
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
    )
      e.preventDefault();
    if (e.key === "Escape" && this.walking) this.preset("overview");
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.pressed.delete(e.key.toLowerCase());
  };
  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.cb.error("三维渲染上下文已中断，请刷新页面恢复。请先导出库房文件。");
  };
  private animate = (now: number) => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.animate);
    const dt = Math.min((now - this.last) / 1000, 0.15);
    this.last = now;
    if (this.layers.animation) this.time += dt;
    const t = this.time;
    if (this.cameraTarget) {
      this.camera.position.lerp(this.cameraTarget.eye, 1 - Math.exp(-dt * 5));
      this.controls.target.lerp(
        this.cameraTarget.target,
        1 - Math.exp(-dt * 5),
      );
      if (this.camera.position.distanceTo(this.cameraTarget.eye) < 0.015)
        this.cameraTarget = null;
    }
    if (this.walking) {
      const forward = new T.Vector3(
          -Math.sin(this.lookYaw),
          0,
          -Math.cos(this.lookYaw),
        ),
        right = new T.Vector3().crossVectors(forward, new T.Vector3(0, 1, 0));
      let speed = dt * 3;
      if (this.pressed.has("shift")) speed *= 2;
      for (const key of this.pressed) {
        if (key === "w" || key === "arrowup")
          this.camera.position.addScaledVector(forward, speed);
        if (key === "s" || key === "arrowdown")
          this.camera.position.addScaledVector(forward, -speed);
        if (key === "a" || key === "arrowleft")
          this.camera.position.addScaledVector(right, -speed);
        if (key === "d" || key === "arrowright")
          this.camera.position.addScaledVector(right, speed);
      }
      const c = this.warehouse?.config;
      if (c) {
        this.camera.position.x = T.MathUtils.clamp(
          this.camera.position.x,
          -c.lengthX / 2 + 0.2,
          c.lengthX / 2 - 0.2,
        );
        this.camera.position.z = T.MathUtils.clamp(
          this.camera.position.z,
          -c.widthZ / 2 + 0.2,
          c.widthZ / 2 - 0.2,
        );
      }
      this.camera.position.y = 1.68;
      this.camera.lookAt(
        this.camera.position
          .clone()
          .add(
            new T.Vector3(
              -Math.sin(this.lookYaw) * Math.cos(this.lookPitch),
              Math.sin(this.lookPitch),
              -Math.cos(this.lookYaw) * Math.cos(this.lookPitch),
            ),
          ),
      );
    } else {
      if (this.orbit && !this.cameraTarget) {
        const v = this.camera.position.clone().sub(this.controls.target);
        v.applyAxisAngle(new T.Vector3(0, 1, 0), dt * 0.1);
        this.camera.position.copy(this.controls.target).add(v);
      }
      this.controls.update();
    }
    this.modelRoot.traverse((o) => {
      const u = o.userData;
      if (u.overlay) o.visible = this.layers[u.overlay as keyof Layers];
      if (u.aisle) {
        const target = u.aisle.target;
        o.position.x = T.MathUtils.lerp(
          o.position.x,
          target,
          this.layers.animation ? 1 - Math.exp(-dt * 5) : 0,
        );
      }
      if (u.doorTarget !== undefined && this.layers.animation)
        o.rotation.y = T.MathUtils.lerp(
          o.rotation.y,
          u.doorTarget,
          1 - Math.exp(-dt * 3),
        );
      if (u.serverLED) o.visible = Math.sin(t * 5 + u.serverLED) > -0.6;
      if (u.camera) o.rotation.y = Math.sin(t * 0.32) * 0.55;
      if (u.agv) o.position.z = (Math.sin(t * 0.25) * u.agv) / 2;
      if (u.beacon) o.scale.setScalar(1 + Math.sin(t * 10) * 0.12);
      if (u.particle) {
        o.position.z = 0.5 + ((t * 0.6 + u.particle.phase * 2) % 2);
        o.position.y = u.particle.h - 0.1 + o.position.z * 0.3;
      }
      if (o instanceof T.Sprite && u.overlay === "labels")
        o.visible = this.layers.labels;
    });
    if (Math.floor(t) !== this.lastDashboard && this.warehouse) {
      this.lastDashboard = Math.floor(t);
      const w = this.warehouse;
      for (const { object } of this.modelCache.values()) {
        const tex = object.userData.dashboard as T.CanvasTexture | undefined;
        if (tex) {
          const c = tex.image as HTMLCanvasElement;
          drawScreen(
            c.getContext("2d")!,
            c.width,
            c.height,
            "智慧库房 · 全域运行态势",
            [
              `区域 ${String(w.zones.length).padStart(2, "0")}   设备 ${String(w.equipment.length).padStart(2, "0")}`,
              `温度 22.6℃   湿度 46%`,
              `存储格位 ${w.equipment.reduce((a, e) => a + capacity(e), 0)}`,
              `系统状态 正常   在线率 100%`,
            ],
            t,
          );
          tex.needsUpdate = true;
        }
      }
    }
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.composer.render();
    this.fpsFrames++;
    if (now - this.fpsTime > 1000) {
      this.cb.stats(
        Math.round((this.fpsFrames * 1000) / (now - this.fpsTime)),
        this.renderer.info.render.calls,
      );
      this.fpsFrames = 0;
      this.fpsTime = now;
    }
  };
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    const el = this.renderer.domElement;
    el.removeEventListener("pointerdown", this.onDown);
    el.removeEventListener("pointermove", this.onMove);
    el.removeEventListener("pointerup", this.onUp);
    el.removeEventListener("pointercancel", this.onCancel);
    el.removeEventListener("dblclick", this.onDouble);
    el.removeEventListener("webglcontextlost", this.onContextLost);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.env.dispose();
    this.composer.dispose();
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose();
    });
    this.renderer.dispose();
    el.remove();
  }
  get cameraMode() {
    return this.pathMode;
  }
}
export type { Equipment, Zone };
