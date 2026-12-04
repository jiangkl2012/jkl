import { useState } from "react";
import {
  Archive,
  Box,
  Camera,
  CircuitBoard,
  Flame,
  Forklift,
  Grid2X2,
  Layers,
  Monitor,
  Package,
  Plus,
  Search,
  Shield,
  SquareDashed,
  Table2,
  Thermometer,
  Truck,
  Wind,
  Zap,
} from "lucide-react";
import type { EquipmentType, Warehouse } from "../types/warehouse";
import { catalog } from "../data/catalog";
const icons = [
  Archive,
  Grid2X2,
  Layers,
  Shield,
  Thermometer,
  Wind,
  Wind,
  Wind,
  CircuitBoard,
  Zap,
  Shield,
  Camera,
  Flame,
  Flame,
  Monitor,
  Table2,
  Truck,
  Forklift,
  Package,
  SquareDashed,
];
export function AssetDock({
  w,
  selected,
  select,
  add,
  draw,
  quick,
}: {
  w: Warehouse;
  selected: string | null;
  select: (id: string) => void;
  add: (type: EquipmentType) => void;
  draw: () => void;
  quick: () => void;
}) {
  const [tab, setTab] = useState("assets"),
    [search, setSearch] = useState("");
  return (
    <>
      <div className="dock-tabs">
        <button
          className={tab === "assets" ? "active" : ""}
          onClick={() => setTab("assets")}
        >
          <Box size={15} />
          设备库 <span>20</span>
        </button>
        <button
          className={tab === "zones" ? "active" : ""}
          onClick={() => setTab("zones")}
        >
          <Layers size={15} />
          区域
        </button>
      </div>
      {tab === "assets" ? (
        <>
          <label className="search">
            <Search size={14} />
            <input
              aria-label="搜索设备"
              placeholder="搜索设备名称…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <kbd>⌕</kbd>
          </label>
          <div className="dock-subtext">
            {w.zones.some((z) => z.id === selected)
              ? "点击设备，自动放入选中区域"
              : "选择区域，或直接添加设备"}
          </div>
          <div className="catalog-scroll">
            {["存储设备", "环控动力", "安防消防", "作业通道"].map((cat, i) => (
              <section key={cat} className="catalog-group">
                <h3>
                  <span>0{i + 1}</span>
                  {cat}
                  <small>
                    {catalog.filter((c) => c.category === cat).length}
                  </small>
                </h3>
                {catalog
                  .filter(
                    (c) =>
                      c.category === cat &&
                      c.name.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((c) => {
                    const Icon = icons[catalog.indexOf(c)];
                    return (
                      <button
                        className="asset-item"
                        key={c.type}
                        onClick={() => add(c.type)}
                        title={`添加${c.name}`}
                      >
                        <span className={`asset-icon category-${i}`}>
                          <Icon size={20} strokeWidth={1.45} />
                        </span>
                        <span>
                          <b>{c.name}</b>
                          <small>{c.desc}</small>
                        </span>
                        <Plus className="add-plus" size={13} />
                      </button>
                    );
                  })}
              </section>
            ))}
            {search && !catalog.some((c) => c.name.includes(search)) && (
              <p className="empty-note">未找到设备，请尝试其他名称。</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="zone-actions">
            <button className="accent wide" onClick={draw}>
              <SquareDashed size={14} />
              框选新建区域
            </button>
            <button className="wide" onClick={quick}>
              <Plus size={14} />
              快速添加区域
            </button>
          </div>
          <div className="zone-list">
            {w.zones.map((z) => (
              <button
                className={selected === z.id ? "selected" : ""}
                key={z.id}
                onClick={() => select(z.id)}
              >
                <span
                  className="zone-letter"
                  style={{ color: z.color, background: `${z.color}18` }}
                >
                  {z.name[0]}
                </span>
                <b>{z.name}</b>
                <small>
                  {z.width.toFixed(1)} × {z.depth.toFixed(1)} m{" "}
                  <span>
                    {w.equipment.filter((e) => e.zoneId === z.id).length} 台设备
                  </span>
                </small>
                <i style={{ background: z.color }} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="dock-footer">
        <i />
        参数化设备库<span>本地引擎</span>
      </div>
    </>
  );
}
