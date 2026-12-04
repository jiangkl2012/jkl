import * as T from "three";
function canvas(w = 512, h = 512) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}
export function texture(
  kind: "floor" | "metal" | "mesh" | "carton" | "wood" | "hazard",
) {
  const { c, ctx } = canvas();
  ctx.fillStyle = {
    floor: "#56686b",
    metal: "#a8b1b5",
    mesh: "#151d22",
    carton: "#b38a53",
    wood: "#a78856",
    hazard: "#e7ba35",
  }[kind];
  ctx.fillRect(0, 0, 512, 512);
  let seed = 31;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  if (
    kind === "floor" ||
    kind === "metal" ||
    kind === "wood" ||
    kind === "carton"
  ) {
    for (let i = 0; i < 8000; i++) {
      const a = rand();
      ctx.fillStyle = `rgba(${a > 0.5 ? "255,255,255" : "0,0,0"},${kind === "wood" ? 0.1 : 0.045})`;
      ctx.fillRect(
        rand() * 512,
        rand() * 512,
        kind === "metal" ? rand() * 100 : kind === "wood" ? rand() * 200 : 2,
        1,
      );
    }
    if (kind === "floor") {
      ctx.strokeStyle = "#7d8c8c";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 510, 510);
    }
  }
  if (kind === "mesh") {
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = "#18252c";
    for (let y = 0; y < 512; y += 12)
      for (let x = 0; x < 512; x += 12) {
        ctx.beginPath();
        ctx.arc(x + (y % 24 ? 6 : 0), y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  if (kind === "carton") {
    ctx.fillStyle = "#d0b079";
    ctx.fillRect(220, 0, 65, 512);
    ctx.fillStyle = "#453b2e";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("↑ ↑", 30, 90);
    ctx.font = "24px sans-serif";
    ctx.fillText("小心轻放", 24, 142);
    for (let i = 0; i < 60; i++)
      if (rand() > 0.4) ctx.fillRect(30 + i * 3, 370, rand() * 3 + 1, 75);
    ctx.strokeStyle = "#715a36";
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 508, 508);
  }
  if (kind === "wood") {
    ctx.strokeStyle = "#5e492c";
    for (let y = 0; y < 512; y += 90) {
      ctx.strokeRect(0, y, 512, 86);
      for (const x of [20, 490]) {
        ctx.fillStyle = "#4c4840";
        ctx.beginPath();
        ctx.arc(x, y + 15, 3, 0, 7);
        ctx.fill();
      }
    }
  }
  if (kind === "hazard") {
    ctx.fillStyle = "#20272b";
    for (let x = -512; x < 1024; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 55, 0);
      ctx.lineTo(x - 457, 512);
      ctx.lineTo(x - 512, 512);
      ctx.fill();
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  if (kind === "floor") t.repeat.set(12, 9);
  return t;
}
export function screenTexture(title: string, lines: string[], large = false) {
  const { c, ctx } = canvas(large ? 1536 : 512, large ? 768 : 384);
  drawScreen(ctx, c.width, c.height, title, lines);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function drawScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  lines: string[],
  time = 0,
) {
  ctx.fillStyle = "#071b28";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#0d3446";
  ctx.fillRect(0, 0, w, h * 0.2);
  ctx.fillStyle = "#7af0dd";
  ctx.font = `600 ${w * 0.045}px "Noto Sans CJK SC",sans-serif`;
  ctx.fillText(title, w * 0.045, h * 0.13);
  ctx.fillStyle = "#a4c9d2";
  ctx.font = `${w * 0.03}px "Noto Sans CJK SC",sans-serif`;
  lines.forEach((l, i) => ctx.fillText(l, w * 0.05, h * (0.3 + i * 0.13)));
  ctx.strokeStyle = "#45c6b4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 80; i++) {
    const x = w * (0.52 + i * 0.0055),
      y =
        h *
        (0.74 + Math.sin(i * 0.28 + time) * 0.04 + Math.cos(i * 0.9) * 0.015);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#55dcaa";
  ctx.fillRect(w * 0.52, h * 0.3, w * 0.39, h * 0.03);
}
export function textTexture(
  text: string,
  color = "#bfe6e4",
  bg = "rgba(10,27,37,.9)",
) {
  const { c, ctx } = canvas(1024, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = color;
  ctx.font = '500 56px "Noto Sans CJK SC",sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 83);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
