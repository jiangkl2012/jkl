import {
  Copy,
  Focus,
  Trash2,
  Box,
  SlidersHorizontal,
  MapPin,
} from "lucide-react";
import type { Equipment, Warehouse, Zone } from "../types/warehouse";
import { catalog, getCatalog } from "../data/catalog";
import { capacity, dimensions, summary } from "../three/models/dimensions";
import { store } from "../store/warehouseStore";
export function NumberField({
  label,
  value,
  onChange,
  min = -100,
  max = 100,
  step = 0.25,
  unit = "m",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <div>
        <input
          type="number"
          aria-label={label}
          value={Number(value.toFixed(2))}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            if (
              e.target.value !== "" &&
              Number.isFinite(e.target.valueAsNumber)
            )
              onChange(Math.min(max, Math.max(min, e.target.valueAsNumber)));
          }}
        />
        <em>{unit}</em>
      </div>
    </label>
  );
}
export function Inspector({
  w,
  selected,
  focus,
  duplicate,
  remove,
  add,
  select,
}: {
  w: Warehouse;
  selected: string | null;
  focus: () => void;
  duplicate: () => void;
  remove: () => void;
  add: (type: Equipment["type"]) => void;
  select: (id: string) => void;
}) {
  const e = w.equipment.find((e) => e.id === selected),
    z = w.zones.find((z) => z.id === selected);
  const setP = (key: string, value: number | boolean | string) => {
    if (e)
      store.updateEquipment(e.id, { params: { ...e.params, [key]: value } });
  };
  return (
    <>
      <div className="panel-heading">
        <SlidersHorizontal size={15} />
        <span>属性检查器</span>
        <span className="muted">{e ? "设备" : z ? "区域" : "库房"}</span>
      </div>
      <div className="inspector-body">
        {e ? (
          <>
            <div className="inspector-symbol">
              <Box size={24} />
              <span>{getCatalog(e.type).category}</span>
            </div>
            <input
              className="name-input"
              aria-label="设备名称"
              value={e.name}
              maxLength={80}
              onChange={(v) =>
                store.updateEquipment(e.id, { name: v.target.value })
              }
            />
            <div className="zone-badge">
              <MapPin size={12} />
              {w.zones.find((z) => z.id === e.zoneId)?.name || "未分配区域"}
            </div>
            <div className="summary-box">{summary(e)}</div>
            <h3>空间变换</h3>
            <div className="field-grid">
              <NumberField
                label="位置 X"
                value={e.x}
                onChange={(x) => store.updateEquipment(e.id, { x })}
              />
              <NumberField
                label="位置 Z"
                value={e.z}
                onChange={(z) => store.updateEquipment(e.id, { z })}
              />
            </div>
            <label className="select-field">
              旋转角度
              <select
                aria-label="旋转角度"
                value={e.rotation}
                onChange={(v) =>
                  store.updateEquipment(e.id, {
                    rotation: Number(v.target.value),
                  })
                }
              >
                {[0, 90, 180, 270].map((a) => (
                  <option key={a} value={a}>
                    {a}°
                  </option>
                ))}
              </select>
            </label>
            <h3>
              参数化配置 <small>实时更新</small>
            </h3>
            {getCatalog(e.type).fields.map((f) => {
              const value = e.params[f.key],
                max =
                  f.key === "openAisleIndex"
                    ? Number(e.params.columns) - 1
                    : f.max;
              return f.options ? (
                <label className="select-field" key={f.key}>
                  {f.label}
                  <select
                    aria-label={f.label}
                    value={String(value)}
                    onChange={(v) => setP(f.key, v.target.value)}
                  >
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : typeof value === "boolean" ? (
                <label className="toggle-field" key={f.key}>
                  <span>{f.label}</span>
                  <input
                    type="checkbox"
                    aria-label={f.label}
                    checked={value}
                    onChange={(v) => setP(f.key, v.target.checked)}
                  />
                </label>
              ) : (
                <label className="range-field" key={f.key}>
                  <span>
                    {f.label}
                    <output>
                      {String(value)} <i>{f.unit}</i>
                    </output>
                  </span>
                  <input
                    aria-label={f.label}
                    type="range"
                    min={f.min}
                    max={max}
                    step={f.step}
                    value={Number(value)}
                    onChange={(v) => setP(f.key, Number(v.target.value))}
                  />
                </label>
              );
            })}
            {e.type === "mobile_shelving" && (
              <button
                className="wide accent"
                onClick={() =>
                  setP(
                    "openAisleIndex",
                    e.params.openAisleIndex
                      ? 0
                      : Math.floor(Number(e.params.columns) / 2),
                  )
                }
              >
                {e.params.openAisleIndex ? "闭合全部通道" : "打开密集架通道"}
              </button>
            )}
            {e.type === "smart_cabinet" && (
              <button
                className="wide accent"
                onClick={() => setP("demoOpenDoor", !e.params.demoOpenDoor)}
              >
                开关柜门演示
              </button>
            )}
            <div className="dimensions-note">
              模型尺寸{" "}
              {Object.values(dimensions(e))
                .map((v) => v.toFixed(2))
                .join(" × ")}{" "}
              m
            </div>
            <div className="action-row">
              <button onClick={duplicate}>
                <Copy size={14} />
                复制
              </button>
              <button onClick={focus}>
                <Focus size={14} />
                聚焦
              </button>
              <button className="danger" onClick={remove} aria-label="删除设备">
                <Trash2 size={14} />
              </button>
            </div>
          </>
        ) : z ? (
          <>
            <span className="eyebrow">自定义区域</span>
            <input
              className="name-input"
              aria-label="区域名称"
              value={z.name}
              maxLength={80}
              onChange={(e) => store.updateZone(z.id, { name: e.target.value })}
            />
            <label className="select-field">
              区域分类
              <select
                aria-label="区域分类"
                value={z.category}
                onChange={(e) =>
                  store.updateZone(z.id, {
                    category: e.target.value as Zone["category"],
                  })
                }
              >
                {Object.entries({
                  archive: "档案存储",
                  smart_storage: "智能存取",
                  heavy_storage: "重型仓储",
                  datacenter: "机房动力",
                  operations: "作业通道",
                  custom: "自定义",
                }).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <h3>区域边界</h3>
            <div className="field-grid">
              {(["x", "z", "width", "depth"] as const).map((key, i) => (
                <NumberField
                  key={key}
                  label={["中心 X", "中心 Z", "区域宽度", "区域深度"][i]}
                  value={z[key]}
                  min={i > 1 ? 0.5 : -100}
                  onChange={(v) => store.updateZone(z.id, { [key]: v })}
                />
              ))}
            </div>
            <h3>区域标识色</h3>
            <div className="swatches">
              {[
                "#58b9bb",
                "#7a9cdf",
                "#dfaa58",
                "#6db48c",
                "#ac91ce",
                "#c9857e",
              ].map((c) => (
                <button
                  key={c}
                  title={c}
                  aria-label={`区域颜色 ${c}`}
                  style={{ background: c }}
                  className={z.color === c ? "chosen" : ""}
                  onClick={() => store.updateZone(z.id, { color: c })}
                />
              ))}
              <input
                type="color"
                aria-label="自定义区域颜色"
                value={z.color}
                onChange={(e) =>
                  store.updateZone(z.id, { color: e.target.value })
                }
              />
            </div>
            <label className="description-field">
              区域说明
              <textarea
                aria-label="区域说明"
                value={z.description}
                onChange={(e) =>
                  store.updateZone(z.id, { description: e.target.value })
                }
              />
            </label>
            <h3>
              区域设备{" "}
              <small>
                {w.equipment.filter((e) => e.zoneId === z.id).length} 台
              </small>
            </h3>
            <div className="inside-list">
              {w.equipment
                .filter((e) => e.zoneId === z.id)
                .map((e) => (
                  <button key={e.id} onClick={() => select(e.id)}>
                    <Box size={13} />
                    {e.name}
                    <span>↗</span>
                  </button>
                ))}
            </div>
            <h3>快速添加</h3>
            <div className="quick-add">
              {catalog.slice(0, 4).map((c) => (
                <button key={c.type} onClick={() => add(c.type)}>
                  ＋ {c.name}
                </button>
              ))}
            </div>
            <div className="action-row">
              <button onClick={focus}>
                <Focus size={14} />
                聚焦区域
              </button>
              <button className="danger" onClick={remove}>
                <Trash2 size={14} />
                删除区域
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="eyebrow">全局配置</span>
            <h2>智慧库房总览</h2>
            <p className="intro">从区域到设备，构建可运行的数字库房。</p>
            <div className="warehouse-stats">
              <div>
                <strong>
                  {(w.config.lengthX * w.config.widthZ).toFixed(0)}
                  <em> m²</em>
                </strong>
                <span>库房总面积</span>
              </div>
              <div>
                <strong>
                  {w.equipment
                    .reduce((a, e) => a + capacity(e), 0)
                    .toLocaleString()}
                </strong>
                <span>总存储格位 / 货位</span>
              </div>
            </div>
            <h3>建筑尺寸</h3>
            <NumberField
              label="库房长度"
              value={w.config.lengthX}
              min={8}
              max={100}
              step={1}
              onChange={(v) =>
                store.commit((w) => {
                  w.config.lengthX = v;
                })
              }
            />
            <NumberField
              label="库房宽度"
              value={w.config.widthZ}
              min={8}
              max={100}
              step={1}
              onChange={(v) =>
                store.commit((w) => {
                  w.config.widthZ = v;
                })
              }
            />
            <NumberField
              label="净空高度"
              value={w.config.heightY}
              min={3}
              max={15}
              step={0.5}
              onChange={(v) =>
                store.commit((w) => {
                  w.config.heightY = v;
                })
              }
            />
            <h3>
              区域分布 <small>{w.zones.length} 个</small>
            </h3>
            <div className="zone-overview">
              {w.zones.map((z) => (
                <button key={z.id} onClick={() => select(z.id)}>
                  <i style={{ background: z.color }} />
                  <span>{z.name.replace(/^[A-Z]区 · /, "")}</span>
                  <b>{w.equipment.filter((e) => e.zoneId === z.id).length}</b>
                </button>
              ))}
            </div>
            <div className="system-health">
              <i />
              仿真系统运行正常<span>本地离线 · 无需联网</span>
            </div>
            <h3>操作指南</h3>
            <div className="shortcut-list">
              <p>
                <kbd>拖动</kbd> 旋转视角 / 移动设备
              </p>
              <p>
                <kbd>滚轮</kbd> 拉近 / 拉远
              </p>
              <p>
                <kbd>双击</kbd> 设备特写聚焦
              </p>
              <p>
                <kbd>W A S D</kbd> 第一人称漫游
              </p>
              <p>
                <kbd>Esc</kbd> 退出漫游模式
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
