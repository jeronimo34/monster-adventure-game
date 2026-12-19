"use strict";

const Scenery = (() => {
  const themes = [
    { night: "#090f1c", sky: "#293e55", fog: "#829597", moon: "#ffdc9f", light: "#ffa451" },
    { night: "#170e1a", sky: "#592e39", fog: "#cb7855", moon: "#ffab65", light: "#ff6136" },
    { night: "#0a1425", sky: "#314866", fog: "#9ab9ce", moon: "#cfefff", light: "#7ad9ff" },
    { night: "#110c20", sky: "#402e59", fog: "#a084ac", moon: "#ecd2ff", light: "#e796ff" },
    { night: "#10091b", sky: "#671735", fog: "#d74b48", moon: "#ff9e63", light: "#fe446a" },
    { night: "#060c21", sky: "#123457", fog: "#35a9ab", moon: "#adfff7", light: "#5effdf" },
  ];
  const ink = "#070c14", shadow = "#101824", slate = "#263343", rock = "#425266", edge = "#82939e";
  const amber = "#c68845", brass = "#f0c781", cyan = "#75eeed";

  // 稜線や建物を再描画ごとに動かさないための固定シード。
  function random(seed) {
    return max => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor(seed / 2147483647 * max);
    };
  }

  function pine(p, x, y, height, color, rim) {
    p.rect(color, x, y - height, 1, height);
    for (let j = 0; j < 5; j++) {
      const dy = y - height + j * height * 0.145;
      const r = (j + 2) * 0.034 * height;
      p.poly(color, x, dy, x - r, dy + height * 0.33, x, dy + height * 0.27, x + r, dy + height * 0.32);
      if (rim) p.line(rim, x, dy + 1, x - r + 1, dy + height * 0.3);
    }
  }

  function branches(p, x, y, h, color, rand) {
    function limb(x, y, length, angle, depth) {
      const x2 = x + Math.sin(angle) * length, y2 = y - Math.cos(angle) * length;
      p.line(color, x, y, x2, y2, Math.max(1, Math.ceil(length / 9)));
      if (!depth) return;
      const bend = rand(5) / 10 - 0.2;
      limb(x2, y2, length * 0.73, angle - 0.5 + bend, depth - 1);
      limb(x2, y2, length * 0.81, angle + 0.43 + bend, depth - 1);
    }
    limb(x, y, h * 0.31, rand(6) / 10 - 0.3, 5);
  }

  function spire(p, x, y, width, height, color, rim, light) {
    const top = y - height;
    const roof = Math.round(height * 0.35);
    p.rect(color, x - width, top + roof, width * 2 + 1, height - roof);
    p.poly(color, x - width - 2, top + roof + 2, x - width / 3, top + roof * 0.51,
      x, top, x + width / 3, top + roof * 0.51, x + width + 2, top + roof + 2);
    p.rect(color, x, top - 4, 1, 8);
    p.rect(color, x - 1, top - 1, 3);
    p.line(rim, x, top, x - width - 1, top + roof + 1);
    p.rect(rim, x - width, top + roof + 1, width * 2, 1);
    for (const side of [-1, 1]) {
      const sx = x + side * width;
      p.poly(color, sx, top + roof - 7, sx - 2, top + roof + 3, sx + 2, top + roof + 3);
      p.rect(rim, sx, top + roof + 3, 1, height - roof - 3);
    }
    if (!light) return;
    for (let j = top + roof + 6; j < y - 4; j += 9) {
      for (let i = x - width + 2; i < x + width; i += 3) {
        p.rect(ink, i - 1, j, 3, 5);
        p.rect(light, i, j, 1, 3 + (x + j) % 2);
      }
      p.rect(rim, x - width - 1, j + 6, width * 2 + 3);
    }
  }

  function arch(p, x, y, w, h, color) {
    p.rect(color, x - w, y - h, w * 2 + 1, h);
    p.poly(color, x - w, y - h + 1, x - w * 0.7, y - h - w * 0.7, x, y - h - w * 1.35,
      x + w * 0.7, y - h - w * 0.7, x + w, y - h + 1);
  }

  function eclipse(p, x, y, radius, theme, rand) {
    const { moon, night } = theme;
    p.glow(moon + "6b", x, y, radius * 3.4);
    p.glow(moon + "ce", x, y, radius * 1.5);
    p.oval(moon, x, y, radius);
    p.oval("#fff3d3", x, y, radius - 1);
    p.oval(moon, x - 1, y, radius - 2);
    p.oval(night, x - 3, y - 3, radius - 3);
    p.glow(theme.sky + "ab", x - radius * 0.5, y - radius * 0.5, radius * 1.35);
    for (let i = 0; i < radius * 7; i++) {
      const angle = rand(628) / 100;
      const d = radius * (1 + rand(35) / 100);
      p.rect(moon + "55", x + Math.cos(angle) * d, y + Math.sin(angle) * d);
    }
    p.glow(moon + "cc", x + radius * 0.7, y + radius * 0.68, radius * 0.55);
  }

  function skyline(p, theme, rand, base, height, spacing, lit) {
    const { width: w } = p.canvas;
    for (let x = 0; x < w; x += spacing) {
      const tower = height * (.45 + .23 * Math.cos(x / 43)) + rand(height * .55);
      spire(p, x, base, Math.round(spacing * .5) + rand(4), tower, theme.night, theme.sky,
        lit && !rand(3) ? theme.moon + "ad" : "");
    }
  }

  function forge(p, theme, rand) {
    const { width: w, height: h } = p.canvas;
    const horizon = Math.round(h * .58);
    const vents = [];
    const river = depth => w * (.48 + Math.sin(depth * 9) * .18);
    p.glow("#ff5103bf", w * .5, horizon, w * .58);
    skyline(p, theme, rand, horizon, h * .32, 15, true);
    p.rect("#321624", 0, horizon, w, h);
    // 煙突の火口と火の粉。
    for (let i = 0; i < 11; i++) {
      const x = Math.round(w * (i + .5) / 11), y = rand(h * .28) + h * .16;
      const r = 4 + rand(9);
      vents.push({ x, y, r });
      p.glow("#ff4500a8", x, y, r * 5);
      p.poly(shadow, x - r, y, x + r, y, x + r * 2, horizon, x - r * 2, horizon);
      p.rect(ink, x - r - 2, y, 2 * r + 5, 6);
      p.rect("#ffac4b", x - r, y, 2 * r, 2);
      for (let j = 0; j < 20; j++) p.oval("#150d1e32", x + j * 2, y - 7 - j * 4, r + rand(16), r / 2 + rand(6));
      for (let j = y + 13; j < horizon; j += 18) p.rect("#cc452c", x - r + 2, j, 2, 9);
    }
    for (let x = 0; x < w; x += 52) {
      p.rect(ink, x, horizon - 9, 52, 12);
      p.rect(ink, x - 7, horizon, 14, h);
      for (const side of [-1, 1]) p.poly(ink, x, horizon, x + side * 26, horizon, x + side * 11, horizon + 14, x, horizon + 55);
      if (rand(3)) continue;
      p.glow("#ff4300b0", x + 8, horizon, 48);
      for (let j = 0; j < 11; j++) p.rect(["#ff5118", "#ffa020", "#ae3023"][rand(3)], x + j, horizon - 5, 1, h * .17 + rand(20));
    }
    for (let y = horizon + 5; y < h; y++) {
      const depth = (y - horizon) / (h - horizon);
      const center = river(depth);
      const r = Math.round(w * (.018 + .15 * depth ** 2)) + rand(8);
      p.rect("#971e18", center - r, y, r * 2);
      p.rect(rand(5) ? "#f24410" : "#ffbd4d", center - .7 * r, y, 1.4 * r);
      p.rect("#ffe279", center - r * .4 + rand(r * .8), y, 1 + rand(r * .33));
    }
    return (frame, t) => {
      for (const { x, y, r } of vents) {
        frame.glow("#ff730087", x, y, r * (2.5 + Math.sin(31 * t + x) + .5 * Math.sin(67 * t)));
        for (let i = 0; i < 6; i++) {
          const rise = (6 * t / Math.PI + i / 6 + x / w) % 1;
          frame.oval("#200e211e", x + 34 * rise + 3 * Math.sin(5 * t + i), y - 6 - 86 * rise, r * (1 + rise), 4 + rise * 5);
        }
      }
      for (let i = 0; i < 10; i++) {
        const d = .62 * ((4 * t / Math.PI + i / 10) % 1);
        frame.rect("#fff9a1cd", river(d) - 2 + Math.sin(i) * w * .04 * d, horizon + d * (h - horizon), 4 + d * 9);
      }
    };
  }

  function glacier(p, theme, rand) {
    const { width: w, height: h } = p.canvas;
    const curtain = x => h * (.22 + .09 * (Math.sin(x / 71) + .32 * Math.cos(x / 19)));
    for (let x = 0; x < w; x++) {
      const y = curtain(x);
      p.rect("#3efede24", x, y - h * .18 - rand(27), 1, h * .18);
      p.rect("#86ffda4c", x, y - rand(43), 1, 2 + rand(29));
      p.rect("#94ffe572", x, y, 1, 2 + rand(4));
    }
    eclipse(p, w * .68, h * .21, Math.round(Math.min(w, h) * .084), theme, rand);
    for (let i = 0; i < 9; i++) {
      const x = w * ((i * 5) % 9) / 8, y = h * (.18 + i * .036) + rand(40), r = w * .28;
      const tip = x + rand(54) - 27, foot = h * .84;
      p.poly("#1e3350", x - r, foot, tip, y, x + r, foot);
      p.poly("#496787", x - r, foot, tip, y, x - r * .16, y + 67, x - r * .1, y + 74, x - r * .62, foot);
      p.poly("#a8d8ee", tip, y, tip + r * .22, y + (foot - y) * .22, tip + 3, y + 27,
        tip - 4, y + 56, tip - 10, y + 35, tip - r * .32, y + (foot - y) * .32);
      p.line("#e3faff", tip, y, x - r, foot, 2);
    }
    p.glow("#cbe7ff77", w * .5, h * .76, w * .55);
    for (let i = 0; i < w; i += 8) pine(p, i, h * .92, 25 + rand(70), shadow, "#85a8c6");
    return (frame, t) => {
      for (let x = 0; x < w; x += 2) {
        const y = curtain(x) + 6 * Math.sin(x / 32 + 3 * t);
        const length = 25 + 18 * Math.sin(x / 48 - 5 * t);
        frame.rect("#66f9d728", x, y - length, 2, length);
        frame.rect("#bbffed69", x, y, 2, 2);
      }
    };
  }

  function watcher(p, theme, rand, moving) {
    const { width: w, height: h } = p.canvas;
    const x = Math.round(w * .51), y = Math.round(h * .269), r = Math.round(Math.min(w, h) * .165);
    p.ctx.save();
    p.ctx.translate(0, -6);
    p.ctx.scale(1, -1);
    skyline(p, theme, rand, 0, h * .23, 13, false);
    p.ctx.restore();
    p.glow("#eb1f36bc", x, y, r * 2.5);
    const arms = Array.from({ length: 14 }, (_, i) => {
      const angle = (i + .25) * Math.PI / 7;
      return { dx: Math.cos(angle), dy: Math.sin(angle), offset: i * 2.4, speed: 3 + i % 3 };
    });
    function tendrils(frame, t) {
      for (const { dx, dy, offset, speed } of arms) {
        let ox = x + r * dx, oy = y + r * .63 * dy;
        for (let i = 1; i <= 40; i++) {
          const u = i / 40, wave = 10 * u + offset - speed * t;
          const curl = u * (.56 * Math.sin(wave) + .16 * Math.sin(2 * wave));
          const nx = x + r * ((1 + 2.65 * u) * dx - curl * dy);
          const ny = y + r * ((.63 + 1.8 * u) * dy + curl * dx);
          const width = 1 + Math.floor(r * .19 * (1 - u) ** 1.5);
          const d = Math.floor(width / 2);
          frame.line("#260e27", ox - d, oy - d, nx - d, ny - d, width);
          frame.line("#b23149", ox, oy - d * .6, nx, ny - d * .6);
          ox = nx; oy = ny;
        }
      }
    }
    const iris = new PixelArt(2 * r + 1, 2 * r + 1);
    iris.oval("#ed5b3e", r, r, Math.round(r * .76));
    for (let i = 0; i < r * 6; i++) {
      const a = i / r * 1.047, size = (.48 + rand(26) / 100) * r;
      iris.line(rand(2) ? "#ffa744" : "#bf2e30", r, r, r + Math.sin(a) * size, r + Math.cos(a) * size);
    }
    iris.glow("#fff29cac", r, r, r * .75);
    function gaze(frame, t) {
      tendrils(frame, t);
      frame.oval(ink, x, y, r * 1.32, Math.round(.87 * r));
      frame.oval("#9f2639", x, y, r * 1.24, Math.round(.74 * r));
      const cx = x + Math.round(r * .24 * Math.sin(t * 3) ** 3);
      const cy = y + Math.round(r * .09 * Math.sin(t * 5));
      frame.ctx.save();
      frame.ctx.beginPath();
      frame.ctx.ellipse(x, y, r * 1.24, Math.round(.74 * r), 0, 0, 2 * Math.PI);
      frame.ctx.clip();
      frame.ctx.drawImage(iris.canvas, cx - r, cy - r);
      frame.ctx.restore();
      frame.oval(ink, cx, cy, r * (.265 + .035 * Math.sin(t * 7)), Math.round(.49 * r));
      frame.oval("#fff5db", cx - r * .14, cy - r * .32, 3);
      const blink = Math.max(0, Math.sin(4 * t)) ** 100;
      if (blink < .01) return;
      const span = Math.floor(r * 1.24);
      for (let i = -span; i <= span; i++) {
        const height = Math.round(r * .77 * Math.sqrt(1 - (i / span) ** 2));
        const upper = Math.round(height * (1 - 1.15 * blink));
        const lower = Math.round(height * (1 - .85 * blink));
        frame.rect("#350f26", x + i, y - height, 1, height - upper);
        frame.rect("#350f26", x + i, y + lower, 1, height - lower + 1);
        frame.rect("#bb3046", x + i, y - upper - 2, 1, 2);
        frame.rect(ink, x + i, y - upper);
      }
    }
    if (!moving) gaze(p, 0);
    skyline(p, theme, rand, h * .84, h * .45, 18, true);
    return gaze;
  }

  function seascape(p, theme, rand, abyss) {
    const { width: w, height: h } = p.canvas;
    const water = Math.round(h * .62);
    const r = Math.min(w, h) * .4;
    if (abyss) {
      p.glow("#3afad58c", w * .5, h * .3, r);
      for (let i = 0; i < 4100; i++) {
        const d = rand(1000) / 1000, a = d * 11 + (i % 3) * 2.094 + rand(400) / 1000;
        const x = w * .5 + Math.cos(a) * d * r, y = h * .29 + Math.sin(a) * d * r * .57;
        p.rect(rand(5) ? "#63e4ef8c" : "#e1fffb", x + rand(10), y + rand(6), 1 + rand(2));
      }
      for (let x = 0; x < w; x += 46) {
        const y = water - 26 - rand(h * .25);
        p.rect(shadow, x, y, 14, water - y);
        p.rect(theme.fog, x, y, 2, water - y);
        p.rect(ink, x - 3, y, 20, 7);
        p.glow(theme.light + "bb", x + 7, y - 5, 10);
      }
    } else {
      eclipse(p, w * .46, h * .2, Math.round(Math.min(w, h) * .142), theme, rand);
      skyline(p, theme, rand, water, h * .38, 19, true);
      for (let x = 0; x < w; x += 60) {
        const y = Math.round(h * .43) + 14 * Math.cos(x / 74);
        p.rect(ink, x - 4, y, 8, water - y);
        p.line("#100d20", x, y, x + 60, h * .43 + 14 * Math.cos((x + 60) / 74), 5);
        p.glow("#eb9effaa", x, y, 9);
      }
    }
    // 水面を境に空と街の走査線を逆順に映す。
    for (let y = water; y < h; y++) {
      const dx = rand(13) - 6;
      p.ctx.drawImage(p.canvas, 0, 2 * water - y - 1, w, 1, dx, y, w, 1);
      p.rect("#05091d80", 0, y, w);
      p.rect(theme.moon + "69", rand(w), y, 3 + rand(23));
    }
    return (frame, t) => {
      for (let y = water; y < h * .86; y += 2) {
        const dx = Math.round(3 * Math.sin(y / 4 - t * 9) + 2 * Math.cos(y + t * 5));
        frame.ctx.drawImage(p.canvas, 0, y, w, 2, dx, y, w, 2);
      }
      if (!abyss) return;
      for (let i = 0; i < 42; i++) {
        const angle = t + i * 2.4, distance = r * (i + 1) / 42;
        const sx = w * .5 + Math.cos(angle) * distance, sy = h * .29 + Math.sin(angle) * distance * .57;
        frame.glow("#6cfff8ab", sx, sy, 4);
        frame.rect(theme.moon, sx, sy, 2, 2);
      }
    };
  }

  function sky(canvas, area, moving = false) {
    const scale = Math.max(1.2, Math.min(innerWidth / 700, innerHeight / 420));
    const w = Math.ceil(innerWidth / scale), h = Math.ceil(innerHeight / scale);
    const p = new PixelArt(w, h, moving ? document.createElement("canvas") : canvas);
    const animate = landscape(p, area, moving);
    if (!moving) return;

    // 空や街並みは一度だけ描き、動く部分を同じドットの解像度で重ねる。
    const frame = new PixelArt(w, h, canvas);
    const rand = random(9381 + area);
    const motes = Array.from({ length: Math.min(180, Math.ceil(w * h / 2450)) }, () =>
      ({ x: rand(w), y: rand(h), size: rand(3) + 1 }));
    const mist = motes.slice(0, area === -1 ? 56 : 24);
    const color = area < 1 ? brass : themes[area].moon;
    return ms => {
      const cycle = ms % 32000 / 32000, t = cycle * 2 * Math.PI;
      frame.ctx.drawImage(p.canvas, 0, 0);
      animate?.(frame, t);
      if (area === 0 || area === -1) {
        for (const { x, y, size } of mist) {
          const r = size * (area === -1 ? 60 : 32);
          const cx = (x + cycle * (w + 2 * r)) % (w + 2 * r) - r;
          const cy = (area === -1 ? y : h * .18 + y * .53) + 6 * Math.sin(t * 2 + x);
          frame.oval(area === -1 ? "#d1e0f412" : "#c0dfff0f", cx, cy, r, size * (area === -1 ? 10 : 2));
        }
      }
      if (area === -1) return;
      for (const { x, y, size } of motes) {
        const snow = area === 2;
        const dx = x + size * 6 * Math.sin(3 * t + y) - (snow ? cycle * w : 0);
        const dy = y + (snow ? size + 1 : -size) * cycle * h;
        const px = (dx + w * 2) % w, py = (dy + h * 4) % h;
        frame.ctx.globalAlpha = .5 + .4 * Math.sin(9 * t + x);
        if (size === 3 && !snow) frame.glow(color + "9c", px, py, 5);
        frame.rect(color, px, py, size === 3 ? 2 : 1, area === 1 ? size + 1 : 1);
      }
      frame.ctx.globalAlpha = 1;
    };
  }

  function compose(canvas, west, east, blend) {
    const { width: w, height: h } = west;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!east) {
      ctx.drawImage(west, 0, 0);
      return;
    }
    // 遠景は地図の半分の速さで流し、両方の絵が重なる範囲だけをぼかす。
    const split = w * (1 - blend);
    const feather = Math.min(split, w - split) / 2;
    ctx.drawImage(east, Math.floor(split / 2), 0);
    const mask = ctx.createLinearGradient(split - feather, 0, split + feather, 0);
    mask.addColorStop(0, "transparent");
    mask.addColorStop(.25, "#0002");
    mask.addColorStop(.75, "#000d");
    mask.addColorStop(1, "#000");
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "destination-over";
    ctx.drawImage(west, -Math.floor((w - split) / 2), 0);
    ctx.restore();
  }

  function landscape(p, area, moving) {
    const { width: w, height: h } = p.canvas;
    const rand = random(42977 + area * 312);
    const theme = area === -1 ? themes[0] : themes[area];
    const { sky, fog, night, moon } = theme;
    const width = Math.min(w, h);
    const x = Math.round(w * (w > h ? 0.412 : 0.32)), y = Math.round(h * 0.209);
    const radius = Math.round(width * 0.114);
    const gradient = p.ctx.createLinearGradient(0, 0, 0, h);
    for (const [stop, color] of [[0, night], [0.29, sky], [0.55, fog], [0.77, sky], [1, ink]]) {
      gradient.addColorStop(stop, color);
    }
    p.rect(gradient, 0, 0, w, h);
    if (area === -1) {
      for (let i = 0; i < 240; i++) p.glow((rand(2) ? fog : ink) + "55", rand(w), rand(h), 30 + rand(120));
      return;
    }
    for (let i = 0; i < w * 0.6; i++) {
      p.rect(i % 4 ? "#fff8db4a" : "#fff3bc91", rand(w), rand(h * 0.4));
    }
    if (area !== 0) {
      let animate;
      if (area === 1) animate = forge(p, theme, rand);
      if (area === 2) animate = glacier(p, theme, rand);
      if (area === 3 || area === 5) animate = seascape(p, theme, rand, area === 5);
      if (area === 4) animate = watcher(p, theme, rand, moving);
      for (let i = 0; i < w; i++) {
        const x = rand(w), y = rand(h);
        p.rect(moon + (i % 4 ? "78" : "ce"), x, y, 1 + rand(2), area === 1 ? 2 + rand(4) : 1);
        if (i % 16 === 0) p.glow(theme.light + "8f", x, y, 6);
        const edge = Math.abs(2 * i / w - 1);
        p.rect(ink, i, h * (.88 - edge ** 3 * .23) + rand(8) + Math.sin(i / 18) * 6, 1, h * .4);
      }
      return animate;
    }
    eclipse(p, x, y, radius, theme, rand);

    // 風で横に引きちぎられた雲。
    for (let i = 0; i < 68; i++) {
      const cx = rand(w), cy = rand(h * 0.42), size = rand(54) + 12;
      const color = i % 3 ? night + "17" : fog + "12";
      for (let k = 0; k < 12; k++) {
        const dx = rand(size * 2) - size;
        p.oval(color, cx + dx, cy + rand(7) - dx / 10, 5 + rand(size), 1 + rand(4));
      }
    }
    for (let i = 0; i < 9; i++) {
      const bx = x + radius + rand(radius * 2), by = y - radius / 4 + rand(radius);
      p.line(shadow, bx - 2, by - 1, bx, by);
      p.line(shadow, bx, by, bx + 2 + rand(3), by - 2);
    }

    for (let j = 0; j < 3; j++) {
      const base = h * (0.5 + 0.11 * j);
      p.ctx.globalAlpha = 0.32 + j * 0.16;
      let noise = 0;
      for (let i = 0; i < w; i++) {
        noise = noise * 0.965 + rand(5) - 2;
        const ridge = base + noise + Math.sin(i / 29 + 2 * j) * 8 + Math.cos(i / 9 + j) * 5;
        p.rect(night, i, ridge, 1, h - ridge);
        if (!j && !rand(17)) spire(p, i, ridge + 3, 2 + rand(4), 14 + rand(width * 0.12), night, sky);
        if (j === 2 && !rand(4)) pine(p, i, ridge + 5, rand(35) + 13, night);
      }
      if (j === 0) {
        p.ctx.globalAlpha = 0.6;
        for (const [pos, high] of [[x, 0.31], [w * 0.85, 0.35], [w * 0.12, 0.39]]) {
          for (let i = -4; i <= 4; i++) {
            const height = (high - Math.abs(i) * 0.052) * h + rand(23);
            spire(p, pos + i * 10, h * 0.6, 5 + rand(5), height, night, sky, i % 2 ? "" : moon + "63");
          }
        }
      }
    }
    p.ctx.globalAlpha = 0.66;
    const bridge = Math.round(h * 0.56);
    for (let i = -15; i < w; i += 48) {
      if (i > w * 0.5 && i < w * 0.59) continue;
      p.rect(shadow, i, bridge - 5, 48, 7);
      p.rect(night, i - 3, bridge, 7, h - bridge);
      for (const side of [-1, 1]) {
        p.poly(shadow, i, bridge, i + side * 25, bridge, i + side * 12, bridge + 7,
          i + side * 5, bridge + 21, i, bridge + 40);
      }
      p.rect(night, i - 4, bridge - 12, 9, 12);
      for (let j = 0; j < 45; j += 5) p.rect(shadow, i + j, bridge - 8, 2, 4);
    }
    p.ctx.globalAlpha = 1;
    const mist = p.ctx.createLinearGradient(0, h * 0.36, 0, h * 0.88);
    mist.addColorStop(0, "transparent");
    mist.addColorStop(0.55, fog + "71");
    mist.addColorStop(0.8, sky + "70");
    mist.addColorStop(1, "transparent");
    p.rect(mist, 0, h * 0.36, w, h * 0.54);
    for (let i = 0; i < 85; i++) p.oval(fog + "0b", rand(w), h * 0.5 + rand(h * 0.29), 20 + rand(100), rand(4) + 1);
    for (let i = 0; i < w; i++) {
      const distance = Math.abs(2 * i / w - 1);
      const ridge = Math.round(h * (0.89 - 0.23 * distance ** 2) + 7 * Math.sin(i * 0.06) + rand(9));
      p.rect(ink, i, ridge, 1, h - ridge);
      if (!rand(6)) pine(p, i, ridge + 8, rand(32) + 5 + distance ** 2 * rand(h * 0.15), ink);
    }
    for (const side of [0, 1]) {
      const tx = side === 0 ? 0 : w - 3;
      branches(p, tx, h * 0.77, width * 0.5, ink, rand);
      branches(p, tx, h * 0.83, width * 0.32, ink, rand);
    }
    for (let i = 0; i < w * 0.4; i++) {
      const ax = rand(w), ay = h - rand(h * 0.56);
      if (i % 6 === 0) p.glow(amber + "88", ax, ay, 4);
      p.rect(i % 6 ? amber + "60" : brass, ax, ay, 1, 1 + rand(2));
    }
  }

  function crag(p, rand) {
    p.glow("#050912c9", 60, 69, 45);
    p.oval("#05071080", 60, 78, 56, 9);
    for (let x = 6; x <= 114; x++) {
      const center = Math.sqrt(1 - ((x - 60) / 54) ** 2);
      const y = 71 - Math.round(center * 12) + rand(3);
      p.rect(ink, x, y, 1, Math.round(center * 24) + rand(4));
      p.rect(shadow, x, y, 1, Math.round(center * 19));
      p.rect(slate, x, y + 1, 1, Math.round(center * 15));
      p.rect(rock, x, y, 1, rand(4));
    }
    for (let i = 0; i < 82; i++) {
      const x = rand(90) + 15, y = rand(11) + 68, size = rand(7) + 1;
      p.rect([ink, shadow, slate, rock][rand(4)], x, y, size, rand(5) + 1);
      p.rect(rand(4) ? rock : edge, x, y, size);
    }
    for (const x of [11, 17, 93, 106]) {
      p.poly(shadow, x - 4, 74, x, 60 + rand(8), x + 5, 67, x + 8, 74);
      p.rect(rock, x - 1, 67, 2, 4);
    }
  }

  function steps(p, y, count, width) {
    for (let i = 0; i < count; i++) {
      const w = width + i * 2;
      p.rect(ink, 60 - w, y + i * 3, 2 * w, 4);
      p.rect(rock, 60 - w, y + i * 3, 2 * w, 2);
      p.rect(edge, 60 - w + 1, y + i * 3, w);
    }
  }

  function lamp(p, x, y, color) {
    p.rect(ink, x - 1, y, 3, 11);
    p.rect(amber, x - 3, y, 7, 2);
    p.glow(color + "b8", x, y - 3, 12);
    p.poly(color, x - 2, y, x - 3, y - 4, x + 1, y - 11, x + 1, y - 5, x + 3, y - 3, x + 2, y);
    p.rect("#fff9d4", x - 1, y - 5, 2, 5);
  }

  function keep(p, light, boss, rand) {
    p.glow(light + "55", 60, 47, 46);
    spire(p, 60, 65, 10, boss ? 60 : 51, ink, rock, light);
    for (const x of [26, 39, 81, 94]) {
      const inner = x > 30 && x < 90;
      spire(p, x, 68, inner ? 8 : 6, (inner ? 38 : 28) + rand(9) + (boss ? 8 : 0), shadow, edge, light);
      if (inner) {
        p.rect(ink, x - 7, 27, 1, 20);
        p.poly(boss ? "#9c3843" : "#974827", x - 7, 28, x - 16, 26, x - 19, 31, x - 12, 32, x - 9, 37, x - 7, 36);
        p.rect(brass, x - 7, 26, 2, 2);
      }
    }
    p.rect(ink, 24, 54, 73, 16);
    p.rect(slate, 25, 55, 71, 12);
    for (let i = 26; i < 96; i += 5) {
      p.rect(ink, i, 51, 3, 17);
      p.rect(rock, i, 51, 1, 17);
      p.rect(light, i + 2, 59, 1, 3);
    }
    if (!boss) {
      for (const x of [22, 36, 85, 98]) {
        const y = x > 26 && x < 96 ? 63 : 68;
        p.rect(ink, x - 8, y - 10, 17, 12);
        p.rect(rock, x - 7, y - 9, 14, 10);
        p.poly(ink, x - 10, y - 8, x, y - 23, x + 10, y - 8);
        p.poly("#773936", x - 9, y - 9, x, y - 22, x + 2, y - 9);
        p.line(amber, x - 9, y - 9, x, y - 22);
        for (const dx of [-4, 2]) p.rect(light, x + dx, y - 6, 2, 4);
      }
    }
    arch(p, 60, 69, 17, 21, ink);
    arch(p, 60, 69, 15, 20, rock);
    arch(p, 60, 69, 13, 19, shadow);
    arch(p, 60, 69, 9, 12, boss ? "#954443" : amber);
    arch(p, 60, 69, 7, 11, ink);
    p.oval(brass, 60, 42, 5);
    p.oval(ink, 60, 42, 4);
    p.rect(light, 56, 42, 9);
    p.rect(light, 60, 38, 1, 9);
    p.glow(light + "ac", 60, 42, 11);
    if (!boss) {
      arch(p, 60, 69, 5, 9, "#e87d32");
      p.glow("#ffbc5bcc", 60, 64, 17);
    }
    steps(p, 68, 6, 10);
    for (const x of [42, 78]) lamp(p, x, 62, light);
  }

  function spring(p) {
    for (const x of [36, 84]) {
      spire(p, x, 67, 4, 37, shadow, edge, cyan);
      p.line(rock, x, 40, 60, 24, 2);
    }
    for (let j = 0; j < 3; j++) {
      const r = 36 - j * 9, y = 69 - j * 6;
      p.oval(ink, 60, y, r + 1, 9);
      p.oval(edge, 60, y - 3, r, 7);
      p.oval(slate, 60, y - 3, r - 2, 6);
      p.oval("#357a93", 60, y - 2, r - 4, 4);
      p.rect(cyan, 58 - j, y - 2, 5 + j, 10);
    }
    p.glow("#4fffdcaa", 60, 45, 26);
    p.poly(cyan, 60, 23, 66, 40, 60, 51, 54, 40);
    p.poly("#ddfff6", 60, 25, 60, 48, 55, 40);
    p.rect("#e3ffff", 36, 39, 47);
    p.glow("#e5fff6cc", 60, 39, 11);
  }

  function shrine(p, rune) {
    steps(p, 62, 7, 23);
    if (rune) {
      p.poly(ink, 43, 62, 43, 27, 60, 10, 77, 27, 77, 62);
      p.poly(rock, 46, 62, 46, 28, 60, 13, 74, 28, 74, 62);
      p.poly(shadow, 49, 62, 49, 29, 60, 18, 71, 29, 71, 62);
      p.poly(brass, 60, 25, 68, 39, 60, 53, 52, 39);
      p.poly(ink, 60, 28, 66, 39, 60, 50, 54, 39);
      p.rect(brass, 60, 21, 1, 36);
      p.rect(brass, 52, 39, 17);
      p.glow("#ffd26480", 60, 39, 18);
      for (const x of [35, 85]) lamp(p, x, 54, amber);
    } else {
      for (const x of [42, 60, 78]) {
        const h = x === 60 ? 29 : 19;
        p.rect(ink, x - 6, 62 - h, 13, h);
        p.rect(rock, x - 4, 62 - h, 9, h);
        p.rect(slate, x - 1, 62 - h, 5, h);
        p.rect(brass, x - 6, 64 - h, 13);
        p.rect(ink, x - 8, 60 - h, 17, 4);
        lamp(p, x, 59 - h, "#ff9b45");
      }
    }
  }

  function wilderness(p, node, rand, light) {
    if ([1, 7, 12, 5].includes(node)) {
      for (let x = 16; x < 105; x += 8) {
        const h = 16 + rand(23) + (node === 1 ? 13 : 0);
        pine(p, x, 69, h, x % 3 ? shadow : ink, x % 3 ? rock : edge);
      }
    }
    if ([2, 7, 12, 13].includes(node)) {
      branches(p, 29, 70, 52, ink, rand);
      branches(p, 87, 70, 47, ink, rand);
    }
    if (node === 2 || node === 12) {
      for (const x of [20, 39, 63, 77, 96]) {
        const h = 11 + rand(16);
        arch(p, x, 71, 5, h, ink);
        arch(p, x - 1, 71, 3, h - 1, rock);
        p.rect(edge, x - 3, 74 - h, 4);
        p.rect(ink, x - 1, 74 - h, 1, 6);
      }
    }
    if (node === 4 || node === 10 || node === 13) {
      for (const [x, h] of [[32, 31], [50, 51], [73, 42], [88, 24]]) {
        p.poly(ink, x - 27, 69, x, 69 - h, x + 18, 69);
        p.poly(slate, x - 24, 68, x, 70 - h, x + 8, 68);
        p.poly(rock, x - 21, 63, x, 72 - h, x - 8, 53);
        p.line(edge, x - 13, 96 - h, x, 70 - h);
      }
      if (node === 4) spire(p, 70, 64, 6, 46, ink, edge, light);
      else {
        arch(p, 60, 72, 22, 16, rock);
        arch(p, 60, 72, 18, 14, shadow);
        arch(p, 60, 72, 14, 13, ink);
        for (const x of [32, 88]) {
          p.poly("#4e4264", x - 6, 72, x - 2, 44, x + 6, 72);
          p.line("#b398c6", x - 2, 47, x + 5, 67);
        }
      }
    }
    if (node === 7) spire(p, 73, 68, 8, 54, shadow, edge, light);
    if (node === 5 || node === 11) {
      p.oval("#172738", 60, 71, 38, 8);
      for (let i = 0; i < 24; i++) p.rect("#4e879d", rand(49) + 31, 65 + rand(10), rand(9) + 2);
      if (node === 11) {
        for (const x of [33, 87]) spire(p, x, 68, 6, 38, shadow, edge, light);
        p.rect(ink, 34, 49, 52, 11);
        p.rect(edge, 34, 50, 52);
        p.mirror(() => p.poly(ink, 34, 59, 57, 59, 45, 63, 39, 72, 34, 72));
      } else {
        branches(p, 83, 67, 48, ink, rand);
      }
    }
    for (const x of [20, 92]) lamp(p, x, 63, light);
  }

  function arena(p, light, rand) {
    for (let j = 0; j < 5; j++) {
      const w = 55 - j * 3;
      p.oval(ink, 60, 76 - j * 2, w + 1, 10);
      p.oval(j === 4 ? slate : rock, 60, 75 - j * 2, w, 10);
    }
    p.oval(edge, 60, 65, 41, 9);
    p.oval(slate, 60, 65, 39, 8);
    p.oval(amber, 60, 65, 32, 6);
    p.oval(shadow, 60, 65, 30, 5);
    for (let i = 0; i < 14; i++) p.rect(ink, 18 + rand(80), 76 + rand(6), 1, 2);
    for (const x of [17, 103]) lamp(p, x, 56, light);
  }

  const cache = new Map();
  function island(area, node, stage = false) {
    const key = `${area}-${stage ? "arena" : node}`;
    if (cache.has(key)) return cache.get(key);
    const p = new PixelArt(120, 92), rand = random(1941 + area * 86 + node);
    const { light } = themes[area];
    crag(p, rand);
    if (stage) arena(p, light, rand);
    else if (node === 0 || node === 6) keep(p, node ? "#ff6143" : "#ffb254", node === 6, rand);
    else if (node === 3) spring(p);
    else if (Game.seals[node]) shrine(p, node === 9);
    else wilderness(p, node, rand, light);
    cache.set(key, p.url());
    return cache.get(key);
  }

  return { sky, compose, island, themes };
})();
