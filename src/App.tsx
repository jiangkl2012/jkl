import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Grid2X2,
  Layers,
  Maximize2,
  MousePointer2,
  Move3D,
  Pause,
  Play,
  Redo2,
  Save,
  Settings2,
  SquareDashed,
  Sun,
  Undo2,
  Upload,
  View,
} from "lucide-react";
import type {
  EquipmentType,
  Layers as LayerState,
  Theme,
  Zone,
} from "./types/warehouse";
import { useWarehouse, store } from "./store/warehouseStore";
import { demoWarehouse, makeEquipment } from "./data/demoWarehouse";
import { placeInZone } from "./three/models/dimensions";
import { SceneEngine } from "./three/sceneEngine";
import { AssetDock } from "./components/AssetDock";
import { Inspector } from "./components/Inspector";
import "./styles/app.css";
export default function App() {
  const w = useWarehouse(),
    [selected, setSelected] = useState<string | null>(null),
    [theme, setTheme] = useState<Theme>("day"),
    [mode, setMode] = useState<"select" | "draw">("select"),
    [camera, setCamera] = useState("overview"),
    [layers, setLayers] = useState<LayerState>({
      sensors: true,
      airflow: true,
      cameras: false,
      labels: false,
      animation: true,
    }),
    [snap, setSnap] = useState(0.25),
    [left, setLeft] = useState(() => window.innerWidth > 900),
    [right, setRight] = useState(() => window.innerWidth > 900),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [stats, setStats] = useState({ fps: 0, calls: 0 }),
    [more, setMore] = useState(false);
  const host = useRef<HTMLDivElement>(null),
    engine = useRef<SceneEngine | null>(null),
    input = useRef<HTMLInputElement>(null),
    toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }, []);
  const createZone = useCallback(
    (rect: Pick<Zone, "x" | "z" | "width" | "depth">) => {
      const id = crypto.randomUUID();
      store.commit((w) => {
        w.zones.push({
          id,
          name: `自定义区域 ${w.zones.length + 1}`,
          category: "custom",
          color: "#58b9bb",
          description: "",
          ...rect,
        });
      });
      setSelected(id);
      setMode("select");
      notify("区域已创建，点击设备库即可添加设备");
    },
    [notify],
  );
  useEffect(() => {
    if (!host.current) return;
    try {
      const e = new SceneEngine(host.current, {
        select: setSelected,
        move: (id, x, z) => store.updateEquipment(id, { x, z }),
        zone: createZone,
        stats: (fps, calls) => setStats({ fps, calls }),
        error: setError,
      });
      engine.current = e;
      return () => {
        e.dispose();
        engine.current = null;
      };
    } catch (err) {
      setError(
        `无法初始化三维引擎：${err instanceof Error ? err.message : "请检查浏览器 WebGL 支持"}`,
      );
    }
  }, [createZone]);
  useEffect(() => {
    engine.current?.sync(w, selected);
  }, [w, selected]);
  useEffect(() => {
    engine.current?.setTheme(theme);
  }, [theme]);
  useEffect(() => {
    engine.current?.setMode(mode);
  }, [mode]);
  useEffect(() => {
    if (engine.current) engine.current.layers = layers;
  }, [layers]);
  useEffect(() => {
    if (engine.current) engine.current.snap = snap;
  }, [snap]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const preset = (m: string) => {
    engine.current?.preset(m);
    setCamera(m);
  };
  const add = (type: EquipmentType) => {
    if (w.equipment.length >= 250) {
      notify("设备数量已达 250 台上限");
      return;
    }
    let e = makeEquipment(type);
    const zone =
      w.zones.find((z) => z.id === selected) ||
      w.zones.find(
        (z) => z.id === w.equipment.find((e) => e.id === selected)?.zoneId,
      );
    const bounds = zone || {
      id: "",
      name: "库房",
      x: 0,
      z: 0,
      width: w.config.lengthX,
      depth: w.config.widthZ,
      color: "#58b9bb",
      description: "",
      category: "custom" as const,
    };
    const placed = placeInZone(e, bounds, w.equipment);
    if (!placed) {
      notify("区域空间不足，请扩大区域或减小设备参数");
      return;
    }
    e = { ...placed, zoneId: zone?.id };
    store.commit((w) => w.equipment.push(e));
    setSelected(e.id);
    notify(`已添加${e.name}${zone ? `至${zone.name}` : ""}`);
  };
  const duplicate = () => {
    const e = w.equipment.find((e) => e.id === selected);
    if (!e) return;
    const zone = w.zones.find((z) => z.id === e.zoneId);
    const bounds = zone || {
      id: "",
      name: "",
      category: "custom" as const,
      x: 0,
      z: 0,
      width: w.config.lengthX,
      depth: w.config.widthZ,
      color: "#58b9bb",
      description: "",
    };
    const copy = placeInZone(
      { ...e, id: crypto.randomUUID(), name: `${e.name} · 副本` },
      bounds,
      w.equipment,
    );
    if (!copy) {
      notify("没有足够的空间复制设备");
      return;
    }
    copy.zoneId = zone?.id;
    store.commit((w) => w.equipment.push(copy));
    setSelected(copy.id);
    notify("设备已复制");
  };
  const remove = () => {
    if (!selected) return;
    const z = w.zones.find((z) => z.id === selected);
    if (z && !confirm("删除区域？区域内设备将保留，不再分配区域。")) return;
    store.remove(selected);
    setSelected(null);
    notify(z ? "区域已删除，设备已保留" : "设备已删除");
  };
  const exportJSON = () => {
    const blob = new Blob([store.export()], { type: "application/json" }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "智慧库房.json";
    a.click();
    URL.revokeObjectURL(url);
    notify("库房 JSON 文件已导出");
  };
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? store.redo() : store.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        store.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        exportJSON();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
      } else if (e.key.toLowerCase() === "r") {
        const eq = w.equipment.find((x) => x.id === selected);
        if (eq)
          store.updateEquipment(eq.id, { rotation: (eq.rotation + 90) % 360 });
      } else if (e.key === "Escape") {
        setMode("select");
        setCamera("overview");
      } else if (e.key.toLowerCase() === "f") preset("focus");
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const activeZone =
    w.zones.find((z) => z.id === selected) ||
    w.zones.find(
      (z) => z.id === w.equipment.find((e) => e.id === selected)?.zoneId,
    );
  return (
    <div className="app">
      <header className="command-header">
        <div className="brand">
          <span className="brand-mark">
            <Box size={23} strokeWidth={1.7} />
          </span>
          <div>
            <h1>
              智库 <b>3D</b>
              <span>库房搭建平台</span>
            </h1>
            <small>空间规划 · 设备定制 · 数字孪生</small>
          </div>
        </div>
        <div className="document-name">
          <i />
          智慧档案与物联网示范库房<small>本地编辑</small>
        </div>
        <div className="header-actions">
          <span className="save-state">
            <Check size={12} />
            实时本地仿真
          </span>
          <button title="导入 JSON" onClick={() => input.current?.click()}>
            <Upload size={14} />
            导入
          </button>
          <button className="export-button" onClick={exportJSON}>
            <Download size={14} />
            导出库房
          </button>
        </div>
      </header>
      <div className="command-toolbar">
        <div className="tool-segment">
          <button
            className={mode === "select" ? "active" : ""}
            onClick={() => setMode("select")}
            title="选择/移动"
          >
            <MousePointer2 size={15} />
            选择 / 移动
          </button>
          <button
            className={mode === "draw" ? "active" : ""}
            onClick={() => {
              setMode("draw");
              notify("在三维地面上按住拖动，框选一个矩形区域");
            }}
          >
            <SquareDashed size={15} />
            绘制区域
          </button>
        </div>
        <div className="toolbar-divider" />
        <div className="theme-switch">
          {(
            [
              ["day", "写实日光"],
              ["night", "科技夜景"],
              ["blueprint", "巡检蓝光"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              className={theme === key ? "active" : ""}
              onClick={() => setTheme(key)}
            >
              {key === "day" && <Sun size={13} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-divider" />
        <div className="camera-switch">
          {[
            ["overview", "全景"],
            ["top", "顶视"],
            ["walk", "漫游"],
            ["orbit", "环绕"],
          ].map(([m, label]) => (
            <button
              key={m}
              className={camera === m ? "active" : ""}
              onClick={() => preset(m)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="toolbar-spacer" />
        <button
          title="撤销 Ctrl+Z"
          aria-label="撤销"
          disabled={!store.canUndo}
          onClick={store.undo}
        >
          <Undo2 size={16} />
        </button>
        <button
          title="重做 Ctrl+Shift+Z"
          aria-label="重做"
          disabled={!store.canRedo}
          onClick={store.redo}
        >
          <Redo2 size={16} />
        </button>
        <div className="toolbar-divider" />
        <div className="more-wrap">
          <button
            className={more ? "active" : ""}
            onClick={() => setMore(!more)}
          >
            <Settings2 size={15} />
            库房设置
          </button>
          {more && (
            <div className="more-menu">
              <button
                onClick={() => {
                  if (confirm("加载示范库房将替换当前布局，可通过撤销恢复。")) {
                    store.replace(demoWarehouse());
                    setSelected(null);
                    preset("overview");
                  }
                  setMore(false);
                }}
              >
                加载示范库房
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (confirm("确认清空全部设备与区域？可通过撤销恢复。")) {
                    store.commit((w) => {
                      w.equipment = [];
                      w.zones = [];
                    });
                    setSelected(null);
                  }
                  setMore(false);
                }}
              >
                清空库房
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        className={`workspace ${!left ? "hide-left" : ""} ${!right ? "hide-right" : ""}`}
      >
        <aside className="asset-dock" aria-label="设备与区域">
          <AssetDock
            w={w}
            selected={selected}
            select={setSelected}
            add={add}
            draw={() => setMode("draw")}
            quick={() => createZone({ x: 0, z: 0, width: 6, depth: 5 })}
          />
        </aside>
        <main className="viewport">
          <div ref={host} className="three-host" />
          <div className={`scene-heading ${selected ? "compact" : ""}`}>
            <div className="scene-label">
              <i />
              实时三维场景 <span>空间编辑器</span>
            </div>
            <h2>
              让每一寸空间
              <br />
              井然有序<span>。</span>
            </h2>
            <div className="scene-summary">
              <span>
                <b>{w.zones.length.toString().padStart(2, "0")}</b> 个区域
              </span>
              <span>
                <b>{w.equipment.length.toString().padStart(2, "0")}</b> 台设备
              </span>
              <span>
                <b>
                  {w.config.lengthX} × {w.config.widthZ}
                </b>{" "}
                m
              </span>
            </div>
          </div>
          <div className="scene-top-right">
            <span className="live-badge">
              <i />
              三维引擎在线
            </span>
            <button
              onClick={() => preset("overview")}
              aria-label="重置全景视角"
              title="重置全景视角"
            >
              <Maximize2 size={15} />
            </button>
          </div>
          <div className="dock-collapse left">
            <button
              aria-label={left ? "收起设备库" : "展开设备库"}
              title={left ? "收起设备库" : "展开设备库"}
              onClick={() => setLeft(!left)}
            >
              {left ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
          <div className="dock-collapse right">
            <button
              aria-label={right ? "收起属性面板" : "展开属性面板"}
              title={right ? "收起属性面板" : "展开属性面板"}
              onClick={() => setRight(!right)}
            >
              {right ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>
          <div className="scene-bottom">
            <div className="scene-layers">
              <span>
                <Layers size={13} />
                可视图层
              </span>
              {(
                [
                  ["sensors", "热力光圈"],
                  ["airflow", "冷气气流"],
                  ["cameras", "监控视锥"],
                  ["labels", "设备铭牌"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={layers[key]}
                  className={layers[key] ? "on" : ""}
                  onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
                >
                  <i />
                  {label}
                </button>
              ))}
              <button
                aria-label="动态运行"
                className={layers.animation ? "on" : ""}
                onClick={() =>
                  setLayers((l) => ({ ...l, animation: !l.animation }))
                }
              >
                {layers.animation ? <Pause size={12} /> : <Play size={12} />}
                动态运行
              </button>
            </div>
            <div className="viewport-hint">
              {camera === "walk"
                ? "WASD / 方向键移动 · 按住鼠标拖动环顾 · Esc 退出"
                : mode === "draw"
                  ? "在地面按住并拖动以创建区域 · Esc 取消"
                  : "左键旋转视角 · 右键平移 · 滚轮缩放 · 双击设备聚焦"}
            </div>
          </div>
          <div className="axis-widget">
            <span className="axis-y">高</span>
            <span className="axis-x">东</span>
            <span className="axis-z">北</span>
            <i />
          </div>
          {toast && (
            <div className="toast" role="status">
              <Check size={15} />
              {toast}
            </div>
          )}
          {error && (
            <div className="error-overlay" role="alert">
              <h2>三维引擎需要您的关注</h2>
              <p>{error}</p>
              <button onClick={exportJSON}>
                <Save size={14} />
                导出当前库房
              </button>
            </div>
          )}
        </main>
        <aside className="inspector" aria-label="属性检查器">
          <Inspector
            w={w}
            selected={selected}
            select={setSelected}
            focus={() => preset("focus")}
            duplicate={duplicate}
            remove={remove}
            add={add}
          />
        </aside>
      </div>
      <footer className="status-bar">
        <span className="engine-status">
          <i />
          {stats.fps || "—"} 帧/秒
          <span className="status-secondary">{stats.calls} 次绘制</span>
        </span>
        <span className="mode-status">
          {mode === "draw" ? <SquareDashed size={12} /> : <Move3D size={12} />}{" "}
          {mode === "draw" ? "框选新建区域" : "选择 / 移动"}
        </span>
        <button
          className="snap-button"
          onClick={() =>
            setSnap((s) => (s === 0.25 ? 0.5 : s === 0.5 ? 0 : 0.25))
          }
        >
          <Grid2X2 size={12} />
          网格吸附 {snap ? `${snap}m` : "关闭"}
        </button>
        {activeZone && (
          <span className="active-zone">
            <i style={{ background: activeZone.color }} />
            {activeZone.name}
          </span>
        )}
        <div className="status-spacer" />
        <span className="shortcut-chip">
          <kbd>R</kbd>旋转
        </span>
        <span className="shortcut-chip">
          <kbd>Del</kbd>删除
        </span>
        <span className="shortcut-chip">
          <kbd>F</kbd>聚焦
        </span>
        <span className="shortcut-chip">
          <kbd>Ctrl Z</kbd>撤销
        </span>
        <button
          title="隐藏两侧面板"
          aria-label="切换沉浸模式"
          onClick={() => {
            setLeft(!left);
            setRight(!right);
          }}
        >
          <View size={14} />
        </button>
      </footer>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            if (f.size > 2_000_000)
              throw Error("文件大于 2MB，请选择有效库房文件");
            store.import(await f.text());
            setSelected(null);
            notify("库房已导入");
            preset("overview");
          } catch (err) {
            notify(err instanceof Error ? err.message : "导入失败");
          }
          e.target.value = "";
        }}
      />
    </div>
  );
}
