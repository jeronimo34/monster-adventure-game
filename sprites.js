"use strict";

// すべて整数ピクセルで描き、拡大時にもドットの輪郭を残す。
class PixelArt {
  constructor(width, height, canvas = document.createElement("canvas")) {
    this.canvas = canvas;
    canvas.width = width;
    canvas.height = height;
    this.ctx = canvas.getContext("2d");
  }

  rect(color, x, y, w = 1, h = 1) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  oval(color, x, y, rx, ry = rx) {
    for (let i = -ry; i <= ry; i++) {
      const half = Math.round(rx * Math.sqrt(1 - i * i / ((ry + 0.2) ** 2)));
      this.rect(color, x - half, y + i, half * 2 + 1);
    }
  }

  line(color, x1, y1, x2, y2, size = 1) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) {
      this.rect(color, x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, size, size);
    }
  }

  poly(color, ...points) {
    const ys = points.filter((_, i) => i % 2);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const crossings = [];
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        const y1 = points[i + 1], y2 = points[j + 1];
        if ((y1 > y) !== (y2 > y)) {
          crossings.push(points[i] + (points[j] - points[i]) * (y - y1) / (y2 - y1));
        }
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        this.rect(color, Math.round(crossings[i]), y, Math.round(crossings[i + 1]) - Math.round(crossings[i]) + 1);
      }
    }
  }

  mirror(draw) {
    draw();
    this.ctx.save();
    this.ctx.translate(this.canvas.width, 0);
    this.ctx.scale(-1, 1);
    draw();
    this.ctx.restore();
  }

  glow(color, x, y, radius) {
    const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    this.rect(gradient, x - radius, y - radius, radius * 2, radius * 2);
  }

  url() {
    return this.canvas.toDataURL();
  }
}

const Sprites = (() => {
  const cache = new Map();
  const icons = {
    compass: '<circle cx="16" cy="16" r="12" fill="#172331"/><circle cx="16" cy="16" r="10"/><path fill="url(#g)" d="m16 1 3 12 12 3-12 3-3 12-3-12-12-3 12-3Z"/><path d="m8 8 5 3m11-3-5 3m5 13-5-3M8 24l5-3"/><path fill="#302630" d="m16 11 4 5-4 5-4-5Z"/>',
    coin: '<circle cx="16" cy="16" r="13" fill="url(#g)"/><circle cx="16" cy="16" r="10" stroke="#553421" fill="#986034"/><path fill="#ffdf8d" d="m16 7 2 6 5 3-5 2-2 7-2-7-5-2 5-3Z"/>',
    stone: '<path stroke="#a0fcff" fill="#286383" d="m16 1 10 15-10 15L6 16Z"/><path stroke="none" fill="#66c8db" d="m16 2 4 14-4 13-9-13Z"/><path stroke="none" fill="#ccfffb" d="m16 2-3 14-6 0Z"/><path stroke="#e1ffff" d="m16 2-3 14 3 13m-9-13h18"/>',
    gear: '<path stroke-width="2" d="m13 3 6 0 1 4 3 1 4-1 3 5-3 3v3l3 3-3 5-5-1-2 1-1 4h-6l-1-4-3-1-4 1-3-5 3-3v-4l-3-3 3-5 4 2 3-1Z"/><circle cx="16" cy="16" r="5" stroke-width="2"/>',
    paw: '<path fill="#312a27" d="m3 3 10 6 3-3 3 3 10-6-3 13 2 5-6-1-6 10-6-10-6 1 2-5Z"/><path fill="url(#g)" d="m6 8 8 7-5-1Zm20 0-8 7 5-1ZM16 9l2 11-2 6-2-6Z"/><path d="m9 18 4 2m10-2-4 2"/>',
    bag: '<path fill="#49372c" d="m9 3 7 2 7-2-3 7q9 6 8 14l-4 5H8l-4-5q-1-8 8-14Z"/><path d="M9 9h14m-13 3 12-1m-9 3-4 9m10-8 3 8M8 27h16"/><path fill="url(#g)" d="m16 14 3 6-3 4-3-4Z"/>',
    book: '<path fill="#503332" d="M5 7 25 2l2 22-20 5-2-3Z"/><path d="m9 6 2 19M6 26l20-5M9 28l16-4"/><path fill="url(#g)" d="m17 8 2 4 4 1-4 2-1 5-2-4-4-1 4-3Z"/>',
    scroll: '<path fill="#493f33" d="M8 3h18l2 3-2 4h-4l1 15-3 4H5l-2-4 2-3h3Z"/><path d="M8 9h14l1-5M5 22h12l2 4 3-1m-10-12h7m-7 4h5"/>',
    fusion: '<circle cx="11" cy="17" r="9" fill="#2d5056"/><circle cx="21" cy="17" r="9" fill="#512e50" fill-opacity=".7"/><path fill="url(#g)" d="m16 2 2 11 6 4-6 3-2 10-2-10-6-3 6-4Z"/>',
    lock: '<path stroke-width="2.4" d="M10 14V9a6 6 0 0 1 12 0v5"/><path fill="#313340" d="M6 14h20v14H6Z"/><path d="M16 20v4" stroke-width="3"/>',
    check: '<path stroke-width="3.2" d="m5 16 7 8L28 7"/>',
    chat: '<path d="M4 5h24v17H16l-8 6v-6H4zm5 7h14M9 16h9" stroke-width="2"/>',
    heart: '<path fill="#884342" d="M16 28 4 15C-3 5 11 0 16 10c5-10 19-5 12 5Z"/><path d="M9 15h14m-7-4v11"/>',
    crown: '<path fill="url(#g)" d="m3 8 8 7 5-12 5 12 8-7-4 15H7ZM7 26h18"/><path fill="#6a3826" d="m16 12 3 6-3 4-3-4Z"/>',
    star: '<path fill="url(#g)" d="m16 1 2 10 8-5-5 8 10 2-10 2 5 8-8-5-2 10-2-10-8 5 5-8-10-2 10-2-5-8 8 5Z"/>',
    potion: '<path fill="#221e2d" d="M11 3h10v5h-2v4a9 9 0 1 1-6 0V8h-2Z"/><path fill="#c84740" stroke="#ff8781" d="M9 20q5-5 14 0a7 7 0 0 1-14 0Z"/><path d="M12 8h8m-8 8 2-2"/>',
    flag: '<path stroke-width="2" d="M14 6 4 16l10 10M5 16h22M19 5h8v22h-8"/>',
    spark: '<path fill="url(#g)" d="M5 28Q16 11 27 4L16 22l1-6Zm9 1 13-16-6 13 1-5Z"/>',
    wing: '<path fill="#303947" d="M5 27Q1 6 29 4l-8 7 5-1-9 7 4 1-9 5Z"/><path d="M3 30Q13 14 26 6"/>',
    shield: '<path fill="#39404a" d="M4 8 16 3l12 5q0 14-12 22Q4 22 4 8Z"/><path fill="url(#g)" d="M16 7v18q-7-4-8-14Z"/>',
    fang: '<path fill="url(#g)" d="M5 4h8l-2 10 2 8-6-6ZM17 5l10-1-2 13-9 12 4-15Z"/>',
    drain: '<path stroke="#ffaf90" fill="#954343" d="M16 2Q13 9 9 14a9 9 0 1 0 14 0Z"/><path d="M11 19q0 5 5 5" stroke-width="2"/>',
    frost: '<path stroke="#a6e8ff" stroke-width="2" d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m-8 22 4-4 4 4M5 14l5-1-1-5m14 16-1-5 5-1M5 18l5 1-1 5M23 8l-1 5 5 1"/>',
    mark: '<path stroke="#d7aeff" d="M16 2 5 16l11 14 11-14ZM16 2v28M4 8l24 16M4 24 28 8"/><circle cx="16" cy="16" r="5" fill="#7244a7"/>',
    flame: '<path fill="#cf5925" d="M15 2q9 7 6 13l5-5q6 17-10 20Q0 27 7 11l3 6q6-5 5-15Z"/><path fill="#fff2a4" d="M17 15q-12 11 0 13 6-3 0-13Z"/>',
    rage: '<path fill="#973b36" d="M2 5 13 14 16 4l3 10L30 5l-6 17-8 7-8-7Z"/><path d="M7 15l6 4M25 15l-6 4M16 17v8"/>',
    moon: '<path fill="url(#g)" d="M21 3A13 13 0 1 0 29 19 11 11 0 0 1 21 3Z"/><path d="M22 6v9m-4-5h8"/>',
    bell: '<path fill="#58422d" d="M4 24q4-4 4-10a8 8 0 0 1 16 0q0 6 4 10Z"/><path d="M15 5V2h2v3M7 20h18m-13-9 1-1M13 27q3 5 6 0" stroke-width="2"/>',
  };

  function icon(name) {
    if (!cache.has(name)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="#e2c184" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff0b7"/><stop offset="1" stop-color="#a86d38"/></linearGradient></defs>
        ${icons[name]}</svg>`;
      cache.set(name, `data:image/svg+xml,${encodeURIComponent(svg)}`);
    }
    return cache.get(name);
  }

  // 暗部、地色、反射光、輪郭光、魔力の色。
  const palettes = [
    ["#192533", "#354257", "#62768b", "#aabfc4", "#69f6e7"],
    ["#2c1920", "#623338", "#aa5140", "#ef9963", "#ff8031"],
    ["#192942", "#374f6f", "#7495b1", "#d5edf7", "#85ccff"],
    ["#271f3b", "#503862", "#8c649c", "#d6a7d7", "#e68bff"],
    ["#200e24", "#4d2447", "#93375c", "#ffd5a0", "#ff5645"],
    ["#121e36", "#204459", "#3a8c92", "#c7efe3", "#72ffe3"],
  ];
  const ink = "#090d17", ivory = "#fff1bf", bone = "#beac89", brass = "#c28749";

  function star(p, x, y, radius, color) {
    p.poly(color, x, y - radius, x + 1, y - 1, x + radius, y, x + 1, y + 1,
      x, y + radius + 1, x - 1, y + 1, x - radius, y, x - 1, y - 1);
    p.rect("#ffffff", x, y - 1, 1, 3);
  }

  function orbit(p, x, y, rx, ry, tilt, color, front = false) {
    for (let i = 0; i < (front ? 100 : 200); i++) {
      const angle = i * Math.PI / 100;
      p.rect(color, x + rx * Math.cos(angle), y + ry * Math.sin(angle) + tilt * Math.cos(angle));
    }
  }

  function feather(p, x, y, tx, ty, [shadow, light, edge]) {
    const dx = tx - x, dy = ty - y, length = Math.hypot(dx, dy);
    const at = (t, d) => [x + dx * t - dy * d / length, y + dy * t + dx * d / length];
    p.poly(ink, x, y, ...at(.38, -6), ...at(.7, -5), tx, ty, ...at(.48, 3), ...at(.2, 4));
    p.poly(shadow, x, y, ...at(.38, -4), ...at(.7, -4), ...at(.96, 0), ...at(.33, 2));
    p.poly(light, ...at(.18, 1), ...at(.6, -2), ...at(.74, -2), tx, ty, ...at(.52, 1));
    p.line(edge, ...at(.45, 1), tx, ty);
  }

  // 半径を補間し、細い先端まで同じ曲線に沿って輪郭・肉・照りを重ねる。
  function tendril(p, path, [dark, mid, light], t) {
    path = path.map(([x, y, r], i) => {
      const reach = i / (path.length - 1), wave = t - 3 * reach;
      return [x + Math.round(4 * reach * Math.sin(wave)), y + Math.round(2 * reach * Math.cos(wave)), r];
    });
    for (const [inset, color] of [ink, dark, mid].entries()) {
      for (let i = 1; i < path.length; i++) {
        const [x, y, r] = path[i - 1], [ex, ey, er] = path[i];
        const steps = Math.max(Math.abs(ex - x), Math.abs(ey - y), 1);
        for (let j = 0; j <= steps; j++) {
          const t = j / steps, radius = Math.round(r + (er - r) * t);
          if (radius < inset) continue;
          p.oval(color, x + (ex - x) * t, y + (ey - y) * t - (inset === 2 ? 1 : 0), radius - inset);
        }
      }
    }
    for (const [x, y, r] of path) p.rect(light, x, y - r + 1, Math.min(2, r));
  }

  function starDragon(p, phase, t = 0, charge = 0) {
    const red = ["#541934", "#b33555", "#ff9275"];
    const plumes = phase === 2 ? ["#914260", "#ffb58d", ivory] : ["#6d618c", "#dbd4eb", "#fff9da"];
    const sun = phase === 3 ? "#ff4447" : "#f6b852";
    const fold = (1 - Math.cos(t)) * .5 * (1 - charge);
    function wingTip(x, y) {
      const reach = (28 - x) / 28;
      return [x + Math.round(6 * fold * reach), y + Math.round((12 * fold - 4 * charge) * reach)];
    }
    orbit(p, 39.5, 35, 24, 24, 0, brass);
    if (phase >= 2) orbit(p, 39.5, 35, 26, 26, 0, sun);
    p.mirror(() => {
      p.poly(ink, 40, 38, ...wingTip(14, 21), ...wingTip(4, 12), ...wingTip(13, 35), 23, 45, 40, 54);
      if (phase === 3) {
        for (const [x, y] of [[10, 61], [5, 55], [2, 48]]) feather(p, 30, 40, ...wingTip(x, y), plumes);
      }
      if (phase >= 2) {
        for (const [x, y] of [[6, 47], [2, 41], [1, 34]]) feather(p, 28, 35, ...wingTip(x, y), plumes);
      }
      for (const [x, y] of [[6, 36], [3, 30], [2, 22], [4, 15], [9, 10], [16, 8]]) {
        feather(p, 28, 37, ...wingTip(x, y), plumes);
      }
      for (const [x, y] of [[12, 31], [14, 25], [20, 19]]) feather(p, 31, 39, ...wingTip(x, y), plumes);
      p.poly(ink, 37, 33, 23, 24, 21, 9, 26, 18, 32, 21);
      p.line(brass, 23, 15, 28, 25, 2);
      p.line(ivory, 22, 12, 26, 21);
      tendril(p, [[34, 41, 5], [25, 48, 4], [16, 49, 4], [10, 55, 3], [11, 62, 2], [16, 64, 2], [19, 60, 1], [16, 58, 1]], red, t);
      tendril(p, [[35, 42, 5], [30, 51, 5], [23, 57, 4], [23, 64, 3], [29, 69, 2], [33, 66, 1], [31, 62, 1]], red, t + 2);
      if (phase >= 2) tendril(p, [[35, 38, 4], [24, 40, 3], [15, 46, 3], [8, 43, 2], [7, 37, 1], [10, 36, 1]], red, t + 4);
    });
    tendril(p, [[40, 45, 6], [43, 54, 5], [37, 62, 3], [39, 68, 2], [44, 70, 1], [47, 67, 1]], red, t + 1);
    p.oval(ink, 40, 35, 17, 18);
    p.oval("#581734", 40, 35, 15, 16);
    p.mirror(() => {
      p.poly(ink, 40, 11, 30, 18, 30, 26, 17, 33, 24, 41, 38, 56, 40, 39);
      p.poly(brass, 40, 13, 32, 19, 31, 26, 21, 32, 39, 26);
      p.line(ivory, 33, 19, 39, 14);
      p.line(sun, 23, 39, 38, 53);
      p.poly("#bd3645", 27, 44, 35, 45, 40, 57, 34, 49);
      for (const [x, y] of [[21, 31], [17, 28], [14, 34]]) p.line(ink, x, y, 27, 36, 2);
    });
    const blink = Math.max(0, Math.sin(t * .5)) ** 48 * (1 - charge);
    const gaze = Math.round(3 * ((1 - charge) * Math.sin(t * .7) - charge));
    function eye(x, y, r) {
      const iris = Math.round(r * .65), h = Math.max(1, Math.round(iris * (1 - blink)));
      p.oval(ink, x, y, r + 2, h + 2);
      p.oval("#ff8771", x, y, r, h);
      p.oval("#fff5d3", x, y - 1, r - 1, h - 1);
      if (r > 5) x += gaze;
      p.oval("#b01c42", x, y, iris, h);
      p.oval(sun, x, y, iris - 1, h - 1);
      p.oval(ink, x, y, Math.round(iris * .45), h - 1);
      if (h > 1) p.rect("#fffafa", x - Math.round(iris * .4), y - Math.round(h * .6), r > 5 ? 3 : 1, 2);
    }
    eye(40, 35, phase === 1 ? 11 : 14);
    if (phase === 3 && blink < .5) star(p, 40 + gaze, 37, 4, "#ff5645");
    eye(40, 19, 4);
    star(p, 40, 12, 4, ivory);
    p.mirror(() => {
      eye(20, 33, 3);
      if (phase >= 2) eye(...wingTip(15, 21), 3);
      if (phase === 3) {
        eye(...wingTip(8, 42), 3);
        eye(31, 49, 3);
      }
    });
  }

  function outerGod(p, phase, rank, t = 0, charge = 0) {
    const split = phase >= 2, eclipse = phase === 3;
    const dark = "#211d40", fold = "#493870", rim = "#9580c7";
    const fire = eclipse ? "#ff5338" : split ? "#ff477b" : "#65ffe2";
    const gold = rank === 2 ? "#ffcc58" : rank === 1 ? "#cd98ff" : brass;
    const pulse = Math.round(Math.sin(t) + 2 * charge);
    if (phase) {
      orbit(p, 39.5, 32, 28, 10, -8 * Math.cos(t * .6), gold);
      p.mirror(() => {
        p.poly(ink, 37, 38, 24, 43, 16, 57, 4, 65, 17, 64, 10, 73, 27, 66, 35, 54);
        p.poly(dark, 31, 42, 18, 58, 9, 64, 21, 61, 15, 70, 28, 63);
        p.poly(fold, 28, 47, 19, 59, 12, 63, 22, 60);
        p.line(rim, 20, 58, 13, 62);
        p.line(gold, 17, 68, 24, 62);
        star(p, 18, 64, 2, fire);
        if (split) {
          p.poly(ink, 38, 16, 25, 10, 14, 5, 21, 17, 31, 22);
          p.poly(gold, 37, 17, 17, 8, 24, 17, 31, 20);
          p.line(ivory, 18, 9, 28, 14);
        }
      });
      star(p, 40, 8, 5, fire);
    }
    if (split) {
      if (eclipse) {
        p.oval(ink, 40, 28, 20);
        orbit(p, 40, 28, 19, 19, 0, fire);
      }
      orbit(p, 40, 28, 18, 18, 0, gold);
      orbit(p, 40, 28, 15, 15, 0, ivory);
    }

    function arm(x, y, end, offset) {
      if (phase) {
        const angle = t * .75 - offset;
        x += Math.round(Math.sin(angle) * Math.min(3, x - 7) * (1 - charge) + 3 * charge);
        y += Math.round(5 * Math.cos(angle) * (1 - charge) - 7 * charge);
      }
      p.poly(ink, 34, end - 6, x + 9, y + 5, x - 4, y, x, y + 13, 32, end + 6);
      p.poly(fold, 32, end - 4, x + 8, y + 7, x - 2, y + 3, x + 2, y + 12, 30, end + 3);
      p.line(rim, x + 6, y + 6, 29, end - 2);
      p.poly(ink, x, y + 6, x - 6, y - 3, x - 5, y - 9, x - 2, y - 4,
        x, y - 11, x + 3, y - 3, x + 7, y - 6, x + 4, y + 6);
      p.poly(bone, x + 1, y + 5, x - 4, y - 3, x - 4, y - 5, x - 1, y - 1,
        x, y - 8, x + 2, y, x + 5, y - 3, x + 3, y + 5);
      p.line(ivory, x, y - 6, x, y);
      p.rect(gold, x - 1, y + 4, 7, 3);
      p.rect(ivory, x, y + 4, 5);
    }

    p.mirror(() => {
      if (split) {
        star(p, 24, 16, 5, fire);
        arm(13, 20, 35, 0);
      }
      if (eclipse) arm(8, 37, 43, 1.5);
      arm(split ? 13 : 12, eclipse ? 54 : split ? 43 : 34, 48, 3);
      p.poly(ink, 40, 21, 25, 32, 20, 31, 26, 46, 14, 66, 28, 61, 25, 71, 36, 65, 40, 72);
      p.poly(dark, 40, 25, 24, 34, 29, 46, 19, 62, 32, 56, 29, 67, 40, 59);
      p.poly(fold, 36, 34, 25, 35, 30, 45, 22, 59, 33, 52);
      p.line(rim, 25, 35, 29, 41);
      p.line(gold, 35, 45, 31, 61);
      p.line(ivory, 31, 61, 28, 64);
      star(p, 27, 55, 2, fire);
      p.poly(ink, 40, 10, 31, 18, 25, 30, 35, 41, 40, 43);
      p.poly(gold, 40, 11, 36, 19, 27, 14, 30, 28, 40, 40);
      p.line(ivory, 28, 16, 31, 25);
      p.poly(ink, 40, 18, 29, 22, 31, 33, 40, 41);
      const edge = split ? 36 : 39;
      p.poly(bone, edge, 20, 30, 23, 32, 32, edge, 39, edge - 1, 30);
      p.poly(ivory, edge, 21, 31, 23, 34, 32, edge - 1, 34, edge - 2, 27);
      if (split) {
        p.oval(ink, 24, 38, 5, 4);
        p.oval(fire, 24, 38, 3, 2);
        p.rect(ink, 24, 36, 1, 5);
      }
    });
    p.oval(ink, 40, 28, split ? 4 : 3, 7);
    p.oval(fire, 40, 28, split ? 3 : 2, split ? 7 : 5);
    if (split) p.oval(ink, 40, 28, 1, 5);
    p.rect(ivory, 39, 25, 2, 2);
    if (eclipse) {
      p.oval(ink, 40, 50, 12 + pulse);
      p.oval(fire, 40, 50, 10 + pulse);
      p.oval(ivory, 40, 50, 8);
      p.oval(ink, 40, 50, 7);
      orbit(p, 40, 50, 18, 4, -5 * Math.cos(t), gold, true);
    } else {
      p.poly(gold, 40, 40, 48, 49, 40, 61, 32, 49);
      p.oval(ink, 40, 49, 5, 7);
      star(p, 40, 49, 5 + pulse, fire);
    }
  }

  function hatchling(p) {
    orbit(p, 40, 17, 14, 4, 0, brass);
    star(p, 40, 15, 4, ivory);
    p.oval(ink, 40, 49, 15, 16);
    p.oval("#424260", 40, 48, 13, 14);
    p.mirror(() => {
      for (const [x, y] of [[16, 57], [12, 52], [13, 45]]) feather(p, 32, 48, x, y, ["#8a6973", "#ffd382", ivory]);
      p.poly(ink, 25, 38, 23, 19, 36, 28);
      p.poly(ivory, 27, 34, 25, 23, 34, 29);
      p.rect(brass, 31, 61, 6, 3);
    });
    p.oval(ink, 40, 36, 17, 13);
    p.oval("#acafcc", 40, 36, 15, 11);
    p.mirror(() => {
      p.oval(ivory, 33, 37, 7, 7);
      p.oval(ink, 34, 36, 4, 5);
      p.rect("#95ffec", 33, 38, 3, 2);
      p.rect("#ffffff", 32, 33, 2, 2);
      p.line(brass, 28, 46, 38, 51, 2);
    });
    p.poly("#e37b36", 37, 39, 42, 39, 40, 44);
    p.oval("#ae4625", 40, 54, 6);
    p.oval("#ffac42", 40, 54, 4);
    star(p, 40, 54, 4, ivory);
  }

  function dawnWhale(p) {
    const fins = ["#456897", "#74d5d8", "#c2fff9"];
    orbit(p, 32, 32, 23, 23, 0, brass);
    p.poly(ink, 48, 42, 61, 34, 65, 27, 56, 18, 55, 10, 68, 19, 77, 12, 74, 26, 68, 31, 66, 45, 51, 55);
    feather(p, 67, 29, 56, 11, fins);
    feather(p, 67, 29, 76, 13, fins);
    for (let i = 0; i < 4; i++) feather(p, 32, 36, 36 + i * 7, 11 + i * 5, fins);
    p.poly(ink, 3, 47, 8, 34, 18, 27, 35, 24, 55, 35, 69, 26, 66, 45, 53, 56, 34, 63, 13, 58);
    p.poly("#274669", 5, 45, 9, 35, 19, 29, 35, 26, 54, 37, 67, 29, 64, 43, 48, 55, 17, 55);
    p.poly("#6dbac5", 7, 42, 12, 34, 32, 27, 48, 35, 27, 32);
    p.poly(ivory, 6, 48, 31, 48, 59, 42, 45, 56, 31, 61, 14, 56);
    for (let x = 12; x < 36; x += 4) p.line(brass, x, 49, x + 3, 53 + Math.round((x - 12) / 4));
    p.line(ink, 6, 46, 28, 46, 2);
    p.oval(ink, 27, 42, 5, 4);
    star(p, 27, 42, 3, "#ffca63");
    for (const [x, y] of [[36, 36], [44, 38], [52, 42], [61, 37]]) star(p, x, y, 2, "#81ffe7");
    for (const [x, y] of [[48, 71], [59, 66], [67, 58]]) feather(p, 37, 48, x, y, fins);
    p.poly(brass, 12, 33, 11, 18, 19, 24, 24, 12, 28, 23, 35, 18, 31, 28);
    p.line(ivory, 13, 31, 33, 26);
    star(p, 23, 24, 5, "#89ffe4");
  }

  const customMonster = (id, phase) => MOD.monsters[`${id}-${phase}`] || MOD.monsters[id];

  function monster(id, phase = 0, rank = 0) {
    const custom = customMonster(id, phase);
    if (custom) return custom;
    const code = `${id}-${phase}-${rank}`;
    if (!cache.has(code)) cache.set(code, drawMonster(id, phase, rank));
    return cache.get(code);
  }

  function bossMotion(canvas, id, phase) {
    const p = new PixelArt(80, 80, canvas);
    let tick;
    return (ms, charge) => {
      const frame = Math.floor(ms / 50);
      if (frame === tick) return;
      tick = frame;
      const t = frame * 50 / 1000 * (2 + phase * .5);
      p.ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (id === Game.regions.at(-1).boss) starDragon(p, phase, t, charge);
      else outerGod(p, phase, 0, t, charge);
    };
  }

  function drawMonster(id, phase, rank) {
    const p = new PixelArt(80, 80);
    if (phase && id === Game.regions.at(-1).boss) starDragon(p, phase);
    else if (id === Game.areas.at(-1).boss) outerGod(p, phase, rank);
    else if (id === Game.giftId) hatchling(p);
    else if (id === Game.ultimateId) dawnWhale(p);
    else return drawSpecies(p, id, phase, rank);
    return p.url();
  }

  function drawSpecies(p, id, phase, rank) {
    const { shape, area, exclusive } = Game.species(id);
    const [shade, base, mid, rim, glow] = palettes[area];
    const soul = exclusive ? "#87fff1" : rank === 2 ? "#ffcf54" : rank === 1 ? "#c69aff" : glow;

    function jewel(x, y, r) {
      p.poly(ink, x, y - r - 2, x + r, y, x, y + r + 2, x - r, y);
      p.poly(soul, x, y - r, x + r - 1, y, x, y + r, x - r + 1, y);
      p.rect("#ffffe5", x, y - r + 1, 1, r);
      p.glow(soul + "88", x, y, r * 3);
    }

    function eye(x, y) {
      p.rect(ink, x - 3, y - 2, 7, 5);
      p.rect(soul, x - 2, y, 5, 1);
      p.rect("#fffddd", x, y - 1, 1, 3);
      p.glow(soul + "99", x, y, 7);
    }

    function horn(x, y, dx, h) {
      p.poly(ink, x - 5, y, x + dx, y - h, x + 4, y - 3, x + 3, y + 2);
      p.poly(bone, x - 3, y, x + dx, y - h, x + 2, y - 2);
      p.line(ivory, x - 3, y - 1, x + dx, y - h);
      p.rect(brass, x - 3, y - 4, 6);
    }

    function mask(x, y, long) {
      p.poly(ink, x - 12, y - 5, x, y - 12, x + 12, y - 5, x + 9, y + 6,
        x, y + long + 2, x - 9, y + 6);
      for (const s of [-1, 1]) {
        p.poly(s < 0 ? bone : mid, x, y - 10, x + s * 10, y - 5, x + s * 8, y + 4, x, y + long);
        p.poly(ink, x + s * 2, y, x + s * 10, y - 3, x + s * 6, y + 5, x + s * 3, y + 4);
        p.line(soul, x + s * 3, y + 2, x + s * 7, y);
        p.line(ivory, x, y - 10, x + s * 10, y - 5);
        p.line(shade, x + s * 4, y + 6, x + s, y + long - 1);
      }
      p.line(ivory, x, y - 9, x, y + long - 4);
      p.glow(soul + "73", x, y + 1, 10);
    }

    function claw(x, y) {
      p.poly(ink, x - 3, y - 6, x + 4, y - 9, x + 6, y, x - 10, y);
      p.poly(mid, x - 2, y - 5, x + 2, y - 5, x + 4, y - 2, x - 6, y - 2);
      for (let i = 0; i < 3; i++) p.line(bone, x - 7 + 3 * i, y - 1, x - 5 + 3 * i, y - 3);
    }

    function plate(x, y, r) {
      p.poly(ink, x, y - r, x + r, y - 4, x + r - 2, y + 5, x, y + r, x - r + 1, y + 4, x - r, y - 5);
      p.poly(base, x, y - r + 2, x + r - 2, y - 3, x + r - 4, y + 4, x, y + r - 3, x - r + 2, y + 3, x - r + 2, y - 4);
      p.poly(mid, x, y - r + 2, x + r - 2, y - 3, x, y - 1, x - r + 2, y + 3, x - r + 2, y - 4);
      p.line(rim, x - r + 1, y - 5, x, y - r + 1);
      p.line(brass, x - r + 2, y + 3, x, y + r - 2);
    }

    function wings(top) {
      p.mirror(() => {
        p.poly(ink, 35, 43, 22, top + 4, 11, top, 1, 9 + top, 7, top + 9, 1, 58,
          11, 47, 15, 57, 20, 49, 29, 61, 35, 56);
        p.poly(base, 32, 46, 20, top + 7, 10, top + 4, 5, 48, 11, 43, 16, 51, 21, 44, 28, 53);
        for (const x of [5, 15, 26]) {
          p.poly(shade, 12, top + 6, x + 7, 44, x, 51);
          p.line(mid, 12, top + 6, x, 49);
        }
        p.line(rim, 3, top + 8, 11, top + 1);
        p.line(mid, 11, top + 1, 21, top + 6, 2);
        p.line(soul, 21, top + 7, 28, 36);
        p.poly(bone, 9, top + 6, 13, top - 3, 14, top + 5);
      });
    }

    function mantle() {
      p.poly(ink, 37, 11, 49, 18, 54, 32, 63, 38, 61, 47, 73, 68, 55, 61, 63, 76,
        38, 67, 31, 76, 27, 62, 8, 73, 17, 49, 14, 42, 25, 33, 26, 23);
      p.poly(base, 37, 12, 48, 19, 52, 32, 58, 39, 42, 32, 40, 36, 23, 39, 29, 23);
      p.poly(mid, 37, 14, 44, 18, 35, 18, 25, 34, 28, 24);
      p.poly(ink, 39, 19, 48, 31, 38, 40, 29, 32, 32, 24);
      p.mirror(() => {
        p.poly(shade, 20, 43, 34, 37, 23, 57, 13, 66);
        p.poly(base, 28, 39, 37, 43, 19, 53);
        p.poly(base, 34, 45, 39, 49, 30, 66);
        p.line(brass, 19, 40, 39, 47);
        p.line(bone, 21, 40, 27, 41);
      });
      jewel(40, 47, 4);
    }

    function beast() {
      // 横向きの獣。奥の脚と尾を先に描く。
      p.poly(ink, 41, 40, 63, 43, 54, 62, 53, 71, 46, 71, 46, 57, 33, 57, 30, 72, 24, 72, 26, 44);
      claw(50, 72);
      claw(27, 71);
      p.poly(ink, 48, 43, 59, 28, 69, 24, 76, 13, 77, 29, 70, 39, 75, 39, 62, 51);
      p.poly(mid, 52, 44, 62, 29, 72, 24, 75, 18, 74, 32, 63, 42);
      p.poly(rim, 59, 40, 71, 24, 76, 15, 74, 26, 68, 33, 70, 28);
      p.poly(base, 56, 37, 70, 31, 62, 39, 71, 37, 59, 45);
      p.poly(ink, 17, 33, 32, 24, 58, 36, 65, 46, 61, 55, 69, 61, 66, 73, 58, 74, 60, 65,
        48, 55, 33, 57, 23, 74, 14, 74, 21, 56, 14, 49);
      p.poly(base, 20, 35, 32, 26, 56, 37, 62, 46, 58, 56, 66, 62, 63, 71, 63, 64, 51, 56, 46, 49, 24, 53, 17, 68);
      p.poly(mid, 29, 28, 54, 36, 62, 46, 52, 40, 48, 45, 43, 39, 33, 41);
      p.poly(shade, 61, 48, 56, 57, 65, 63, 53, 54, 49, 46);
      p.line(rim, 44, 33, 57, 38);
      claw(20, 75);
      claw(63, 75);
      for (const x of [33, 38, 42]) {
        p.line(ink, x, 37, x - 4, 51);
        p.line(brass, x + 1, 37, x - 3, 51);
      }
    }

    if (phase || rank) {
      const metal = rank ? soul : "#e4ac57";
      p.glow(metal + "52", 40, 34, 38);
      for (let i = 0; i < 160; i++) {
        const theta = i * Math.PI / 80;
        const r = 27 + (i % 10 === 0 ? 3 : 0);
        p.rect(metal, 40 + Math.cos(theta) * r, 34 + Math.sin(theta) * r, 1, i % 10 ? 1 : 3);
      }
    }
    if (exclusive && shape !== 19) wings(7);
    switch (shape) {
      case 0: // 狼
      case 6: // 山猫
        beast();
        p.poly(ink, 9, 33, 15, 21, 34, 19, 47, 17, 40, 26, 53, 31, 39, 34, 48, 41,
          33, 42, 36, 51, 26, 47, 22, 62, 13, 51, 12, 40);
        p.poly(mid, 13, 32, 21, 23, 42, 20, 35, 27, 48, 30, 33, 33, 43, 39, 27, 38, 30, 46, 21, 43, 19, 54, 15, 45);
        p.poly(rim, 15, 32, 32, 21, 42, 20, 28, 26, 38, 25, 32, 29, 46, 30, 26, 34);
        p.poly(ink, 1, 39, 12, 31, 8, 12, 19, 23, 28, 23, 34, 34, 22, 44, 7, 49, 2, 46);
        p.poly(base, 3, 40, 14, 30, 11, 18, 19, 25, 26, 26, 32, 33, 18, 41, 7, 44);
        p.poly(rim, 5, 38, 12, 30, 22, 25, 26, 27, 14, 33, 12, 37);
        p.poly(shade, 10, 42, 27, 34, 21, 41, 7, 45);
        p.poly(ink, 17, 25, 30, shape === 6 ? 3 : 12, 29, 30);
        p.poly(mid, 18, 25, 28, shape === 6 ? 8 : 16, 26, 29);
        p.line(bone, 17, 25, 29, shape === 6 ? 6 : 13);
        if (shape === 0) horn(31, 29, 8, 17);
        else {
          p.line(rim, 10, 24, 6, 6);
          p.line(brass, 9, 40, 9, 50);
        }
        p.line(brass, 31, 36, 20, 49, 2);
        p.rect(ink, 2, 39, 5, 4);
        p.line(bone, 4, 44, 15, 41);
        p.rect(ivory, 8, 44, 2, 3);
        eye(16, 34);
        jewel(22, 50, 3);
        break;
      case 1: // 巡礼の影
        mantle();
        eye(35, 29);
        eye(43, 29);
        p.mirror(() => {
          p.line(bone, 25, 46, 18, 54, 2);
          for (let x = 12; x < 21; x += 3) p.line(ivory, x, 56, x + 5, 52);
          jewel(14, 46, 4);
        });
        break;
      case 2: // 甲蟲
      case 8: // 蜘蛛
        p.mirror(() => {
          for (let i = 0; i < (shape === 2 ? 3 : 4); i++) {
            const x = 6 + i * 4, y = 20 + i * 10;
            p.poly(ink, 31, 41 + i * 5, x + 5, y - 5, x, y, x - 5, 65 + i * 3, x + 4, y + 5, 27, 54 + i * 3);
            p.line(mid, x, y, 31, 43 + i * 4, 2);
            p.line(rim, x, y, x - 4, 54 + i * 5);
            p.rect(brass, x, y, 3, 3);
          }
        });
        p.oval(ink, 40, 39, 19, 24);
        plate(40, 31, 16);
        jewel(40, 30, 7);
        if (shape === 2) horn(39, 35, -3, 32);
        plate(40, 52, 16);
        p.mirror(() => {
          p.poly(bone, 27, 58, 30, 59, 35, 73, 28, 68);
          eye(33, 53);
          if (shape === 8) eye(37, 47);
        });
        break;
      case 3: // 鈴を吊るした枝角
        p.mirror(() => {
          p.poly(ink, 27, 40, 20, 45, 17, 74, 23, 74, 26, 57, 30, 51, 33, 75, 38, 75, 39, 41);
          p.line(rim, 23, 47, 18, 71);
          p.line(bone, 31, 52, 34, 70);
          p.poly(base, 40, 28, 22, 43, 19, 53, 29, 48, 36, 60, 40, 51);
          p.poly(mid, 40, 33, 24, 43, 34, 43, 30, 46, 40, 52);
          p.line(ink, 36, 31, 13, 18, 4);
          p.line(bone, 36, 31, 13, 18, 2);
          for (let i = 0; i < 3; i++) {
            const x = 14 + i * 8;
            p.line(bone, x, 19 + i * 4, x - 5, 7 + i, 2);
            p.line(ivory, x - 3, 12 + i, x + 1, 3 + i);
            p.line(bone, x - 2, 14 + i * 2, x - 9, 11 + i);
          }
          p.rect(brass, 17, 21, 1, 12);
          p.poly(brass, 14, 37, 17, 29, 20, 37);
          p.rect(ivory, 14, 36, 7);
        });
        mask(40, 32, 15);
        jewel(40, 52, 4);
        break;
      case 4: // 梟
      case 12: // 烏
        p.mirror(() => {
          for (let i = 0; i < 6; i++) {
            const x = 3 + i * 4, y = 22 + i * 4;
            p.poly(ink, 33, 42, x, y - 15, x + 2, y + 12, 36, 65);
            p.poly(base, 33, 44, x + 1, y - 10, x + 4, y + 8, 32, 60);
            p.line(mid, x + 1, y - 10, 32, 43 + i * 2);
            p.rect(rim, x + 2, y - 8, 2, 4);
          }
          p.poly(ink, 40, 31, 26, 40, 23, 70, 34, 61, 36, 75, 40, 68);
          p.poly(mid, 40, 36, 28, 46, 29, 62, 35, 54, 39, 68);
          if (shape === 4) horn(31, 28, -8, 15);
        });
        mask(40, 31, shape === 4 ? 10 : 19);
        jewel(40, 53, 3);
        break;
      case 5: // 岩の巨躯
      case 11: // 番人
      case 14: // 熊
        p.mirror(() => {
          p.rect(ink, 19, 42, 17, 31);
          plate(26, 58, 10);
          claw(27, 76);
          p.poly(ink, 39, 20, 14, 27, 3, 47, 3, 68, 17, 69, 21, 50, 39, 61);
          plate(11, 54, 10);
          plate(17, 35, 15);
          if (shape === 5) horn(16, 32, -3, 19);
          else if (shape === 14) claw(11, 71);
          else p.line(brass, 3, 48, 16, 42, 2);
        });
        plate(40, 41, 18);
        jewel(40, 44, 6);
        if (shape === 11) {
          p.poly(ink, 25, 28, 28, 12, 40, 6, 52, 12, 55, 28, 40, 35);
          plate(40, 19, 14);
          p.rect(ink, 28, 18, 24, 5);
          p.rect(soul, 30, 20, 20);
          p.line(ivory, 39, 10, 39, 30);
        } else {
          if (shape === 14) p.mirror(() => horn(32, 22, -9, 15));
          mask(40, 23, 11);
        }
        break;
      case 7: // 蛾
        p.mirror(() => {
          p.poly(ink, 35, 33, 22, 15, 3, 7, 1, 29, 7, 43, 18, 46, 7, 55, 14, 76, 31, 62, 38, 48);
          p.poly(mid, 35, 35, 21, 18, 5, 11, 3, 27, 10, 41, 32, 46, 11, 56, 15, 71, 29, 61, 37, 48);
          p.poly(base, 35, 36, 6, 13, 12, 36, 24, 42, 34, 46, 13, 57, 17, 66, 33, 56);
          for (let i = 0; i < 3; i++) p.line(rim, 5 + i * 3, 14 + i * 12, 35, 43);
          p.oval(ink, 18, 31, 8, 6);
          jewel(18, 31, 5);
          jewel(23, 55, 4);
          p.line(bone, 39, 29, 27, 9);
          p.line(brass, 26, 9, 27, 16);
        });
        p.oval(ink, 40, 42, 6, 20);
        for (let y = 28; y < 55; y += 7) jewel(40, y, 3);
        break;
      case 9: // 蓮
        for (let i = 0; i < 3; i++) {
          p.mirror(() => {
            const x = 2 + i * 8;
            p.poly(ink, 39, 47, x, 29 + i * 18, x + 12, 65, 37, 74);
            p.poly(mid, 35, 53, x + 3, 36 + i * 16, x + 12, 62, 36, 71);
            p.line(soul, x + 7, 45 + i * 11, 37, 66);
          });
        }
        p.mirror(() => {
          p.poly(base, 37, 57, 20, 40, 14, 10, 32, 25, 37, 7, 40, 54);
          p.line(rim, 14, 10, 21, 38, 2);
          p.poly(ink, 38, 58, 27, 40, 24, 26, 40, 31);
          for (let i = 0; i < 4; i++) p.poly(bone, 25 + i * 4, 26 + i, 31 + i * 4, 37 + i, 28 + i * 4, 27 + i);
        });
        jewel(40, 45, 7);
        break;
      case 10: // 炉蜥蜴
        beast();
        for (let x = 24; x < 62; x += 6) {
          p.poly(shade, x - 5, 37, x + 2, 10 + x % 13, x + 6, 38);
          p.poly(soul, x - 2, 36, x + 2, 13 + x % 13, x + 4, 32);
        }
        p.poly(ink, 3, 45, 18, 32, 31, 34, 43, 43, 16, 55, 3, 53);
        p.poly(mid, 3, 45, 19, 34, 32, 37, 23, 43);
        p.poly(base, 4, 51, 28, 45, 18, 52);
        eye(19, 40);
        for (let i = 0; i < 5; i++) p.rect(bone, 6 + i * 3, 46 - i, 1, 3);
        jewel(43, 43, 4);
        break;
      case 13: // 翼獣
      case 19: // 星竜
        wings(12);
        p.mirror(() => {
          p.poly(ink, 39, 29, 25, 44, 28, 61, 19, 73, 33, 71, 40, 57);
          p.line(mid, 28, 44, 33, 56, 2);
          if (shape === 19) {
            claw(27, 74);
            horn(31, 31, -9, 24);
          } else {
            p.poly(base, 27, 38, 20, 13, 36, 28);
            p.line(bone, 20, 13, 26, 36);
          }
        });
        for (let i = 0; i < 4; i++) plate(40, 61 - i * 6, 8 + i);
        jewel(40, 50, 5);
        mask(40, 31, shape === 19 ? 14 : 10);
        break;
      case 15: // 蛇
      case 18: // 鰭竜
        p.oval(ink, 40, 64, 33, 12);
        p.oval(base, 40, 64, 29, 8);
        p.oval(ink, 40, 64, 21, 4);
        for (let i = 0; i < 14; i++) {
          const x = 42 + Math.round(14 * Math.sin(i / 2));
          const y = 66 - i * 3;
          if (shape === 18) p.poly(mid, x, y, x + 19, y - 18, x + 12, y);
          plate(x, y, 10);
          p.rect(soul, x - 1, y, 3);
        }
        p.mirror(() => {
          p.poly(base, 39, 36, 13, 27, 16, 9, 40, 19);
          p.line(rim, 16, 9, 37, 19);
          horn(32, 20, -5, 17);
        });
        mask(40, 23, 13);
        jewel(40, 16, 3);
        break;
      case 16: // 灯霊
        for (let i = 0; i < 7; i++) {
          const x = 16 + 8 * i, y = 75 - (i * 8) % 17;
          p.line(base, x, 34, x - 4, 52, 2);
          p.line(brass, x - 4, 52, x, y);
          jewel(x, y, 3);
        }
        p.oval(ink, 40, 32, 24, 18);
        p.oval(mid, 40, 30, 21, 15);
        p.oval(shade, 40, 34, 19, 12);
        p.rect(brass, 16, 32, 48, 2);
        for (const x of [24, 30, 50, 56]) p.rect(bone, x, 29, 1, 10);
        horn(40, 20, 0, 16);
        jewel(40, 31, 9);
        break;
      case 17: // 石棺亀
        p.oval(ink, 47, 50, 29, 18);
        for (const x of [24, 39, 64]) {
          p.rect(shade, x - 5, 52, 12, 19);
          claw(x, 74);
        }
        for (const x of [30, 54]) horn(x, 38, 7, 20);
        for (let i = 0; i < 3; i++) plate(30 + i * 16, 42 + (i === 1 ? -9 : 0), 14);
        p.poly(shade, 3, 53, 13, 43, 27, 46, 34, 62, 9, 63);
        p.line(rim, 4, 53, 16, 44, 2);
        p.line(bone, 8, 58, 21, 60);
        eye(15, 52);
        jewel(46, 33, 5);
        break;
    }
    if (exclusive) {
      p.mirror(() => {
        horn(27, 24, -13, 20);
        jewel(15, 12, 4);
        if (shape === 19) mask(15, 42, 12);
      });
      jewel(40, 10, 6);
    }
    if (phase || rank) {
      p.mirror(() => {
        for (const [x, y] of [[5, 35], [16, 14], [8, 62]]) {
          p.rect(soul, x - 2, y, 5);
          p.rect(ivory, x, y - 3, 1, 7);
        }
      });
    }
    return p.url();
  }

  return { icon, monster, customMonster, bossMotion };
})();
