"use strict";

const Scenery = (() => {
  const themes = [
    {
      sky: ["#378eea", "#65c6fb", "#a4e5ff", "#fff4dd"],
      cloud: ["#8dcdfa", "#b6e7ff", "#e2f6ff", "#fffef4"],
      grass: ["#184961", "#167567", "#329d54", "#75cf45", "#abe855", "#e6fe86"],
    },
    {
      sky: ["#a567ae", "#f7988e", "#ffc78c", "#ffe7a2"],
      cloud: ["#df8f92", "#ffbba2", "#ffdaaa", "#fff2c7"],
      grass: ["#51304a", "#9f3939", "#ce5632", "#f29134", "#ffc84c", "#ffe981"],
    },
    {
      sky: ["#4172bf", "#79baf2", "#c6f6ff", "#fff6fc"],
      cloud: ["#a0d1ff", "#bce8ff", "#daf5ff", "#ffffff"],
      grass: ["#333f78", "#4d7eb5", "#66abce", "#97e3ff", "#d4fafa", "#ffffff"],
    },
    {
      sky: ["#544892", "#986fcf", "#f3a3cd", "#ffddbe"],
      cloud: ["#bd84cb", "#de9fda", "#ffc5d6", "#ffe7da"],
      grass: ["#39295c", "#66408e", "#ae55b5", "#e787ba", "#ffacd0", "#ffebc6"],
    },
    {
      sky: ["#15184e", "#383593", "#6375d8", "#f7afcf"],
      cloud: ["#535ab5", "#7573d9", "#a199eb", "#f0c1fc"],
      grass: ["#222354", "#3f4690", "#506eca", "#48aac7", "#81ebde", "#eaffe8"],
    },
  ];

  // 島ごとに種を固定し、再描画しても木や岩が移動しないようにする。
  function random(seed) {
    return max => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor(seed / 2147483647 * max);
    };
  }

  function cloud(p, x, y, size, colors, rand) {
    const clumps = [];
    for (let i = -4; i <= 4; i++) {
      const r = size * (6 - Math.abs(i) + rand(3)) / 16;
      clumps.push([x + size * i / 5, y - r * (0.55 + rand(5) / 12), Math.round(r * 1.2), Math.round(r)]);
    }
    colors.forEach((color, layer) => {
      for (const [cx, cy, rx, ry] of clumps) {
        p.oval(color, cx - layer, cy - size * layer / 27, rx, ry);
      }
      p.rect(color, x - size * 0.9 - layer, y - layer * size / 13, size * 1.8, Math.ceil(size / 14));
    });
    for (let i = 0; i < 9; i++) {
      p.rect(colors[rand(3)], x + rand(size * 2) - size * 1.2, y + rand(size / 6), 2 + rand(size / 2), 1 + rand(2));
    }
  }

  function distant(p, x, y, size, colors) {
    const [far, middle, near] = colors;
    p.poly(far, x - size, y, x + size, y, x + 5, y + size / 2, x - 2, y + size * 0.7);
    p.oval(middle, x, y, size, Math.round(size / 5));
    for (const side of [-1, 1]) {
      p.oval(far, x + side * size * 0.6, y - size * 0.2, Math.round(size / 4));
      p.rect(middle, x + side * size * 0.2, y - size * 0.58, size / 5, size / 2);
    }
    p.rect(near, x - size / 3, y + 1, 2, size * 1.2);
    p.rect(middle, x - size / 3 + 2, y + 1, 3, size * 1.6);
    p.rect(near, x - size / 3 + 5, y + 1, 1, size * 0.85);
  }

  function sky(canvas, area) {
    const { sky, cloud: colors } = themes[area];
    const scale = Math.max(1.8, Math.min(3.5, innerWidth / 480));
    const w = Math.ceil(innerWidth / scale), h = Math.ceil(innerHeight / scale);
    const p = new PixelArt(w, h, canvas);
    const rand = random(917 + area);
    const gradient = p.ctx.createLinearGradient(0, 0, 0, h);
    sky.forEach((color, i) => gradient.addColorStop(i / (sky.length - 1), color));
    p.rect(gradient, 0, 0, w, h);

    for (let i = 0; i < (area === 4 ? 170 : 26); i++) {
      const x = rand(w), y = rand(h * 0.7);
      p.rect("#ffffff99", x, y);
      if (i % 5 === 0) {
        p.rect("#fff9c866", x - 2, y, 5);
        p.rect("#ffffff99", x, y - 2, 1, 5);
      }
    }
    for (let i = 0; i < 15; i++) {
      p.rect("#ffffff33", rand(w), rand(h * 0.82), rand(27) + 3, 1 + rand(2));
    }
    p.ctx.globalAlpha = 0.55;
    for (let i = 0; i < 7; i++) cloud(p, rand(w), rand(h * 0.64) + h * 0.18, 12 + rand(18), colors, rand);
    for (const [x, y, r] of [[0.1, 0.31, 12], [0.44, 0.6, 8], [0.81, 0.23, 9], [0.95, 0.73, 20], [0.06, 0.8, 16]]) {
      distant(p, Math.round(w * x), Math.round(h * y), r, colors);
    }
    p.ctx.globalAlpha = 1;
    for (const [x, y, r] of [[0, 0.4, 44], [0.51, 0.18, 21], [1, 0.32, 36], [0.87, 0.7, 24], [0.15, 0.67, 26]]) {
      cloud(p, w * x, h * y, r, colors, rand);
    }
    for (let x = -24; x < w + 45; x += 49) cloud(p, x, h * 0.96 + rand(20), 35 + rand(22), colors, rand);
    for (let x = -12; x < w + 84; x += 69) cloud(p, x, h * 1.1 + rand(18), 57 + rand(34), colors, rand);
    for (const [x, y] of [[0.16, 0.23], [0.19, 0.24], [0.73, 0.47], [0.76, 0.45], [0.75, 0.5]]) {
      p.line("#366298", x * w - 3, y * h, x * w, y * h + 2);
      p.line("#366298", x * w, y * h + 2, x * w + 3, y * h - 1);
    }
  }

  const ink = "#2c2849", stone = "#726386", wood = "#834238";
  const tiles = ["#812f43", "#bd333b", "#f35b38", "#ff9651"];
  const slate = ["#31295b", "#463c8e", "#6960c6", "#9e96ff"];
  const river = ["#236898", "#309ce3", "#40d8f5", "#adffff", "#ffffff"];
  const wall = ["#84769b", "#beb3bd", "#ffe2ae", "#fffada"];

  function ground(p, g, rand) {
    const rocks = ["#423252", "#5b4060", "#89535b", "#b96e4f", "#e9a563"];
    let slab = 0, bottom = 0, span = 0;
    for (let x = 6; x <= 114; x++) {
      const dist = Math.abs(x - 60) / 54;
      const size = Math.sqrt(1 - dist ** 2);
      const rim = 59 + Math.round(15 * size + Math.sin(x * 0.48));
      const back = 59 - Math.round(15 * size + Math.sin(x * 0.32));
      if (span-- <= 0) {
        span = 2 + rand(5);
        slab = 1 + rand(3);
        bottom = rand(8);
      }
      const end = rim + 6 + Math.round((1 - dist) * 14 + bottom * size + rand(2));
      p.rect(ink, x, back, 1, end - back);
      p.rect(rocks[slab - 1], x, rim, 1, end - rim - 2);
      p.rect(rocks[slab], x, rim, 1, end - rim - 6 - rand(4));
      p.rect(rocks[slab + 1], x, rim, 1, rand(5) + 2);
      if (span === 0) p.rect(rocks[0], x, rim + 4, 1, rand(7));
      p.rect(g[0], x, back - 1, 1, rim - back + 6);
      p.rect(g[1], x, back, 1, rim - back + 4);
      p.rect(g[2], x, back + 1, 1, rim - back + rand(3));
      p.rect(g[3], x, back + 1, 1, rim - back - 1);
      p.rect(g[4], x, back + 2, 1, Math.max(1, rim - back - 5 - rand(3)));
      p.rect(g[5], x, rim - 2, 1, 1 + rand(2));
    }
    for (let i = 0; i < 18; i++) {
      const x = 9 + rand(100);
      const y = 59 + Math.round(15 * Math.sqrt(1 - ((x - 60) / 54) ** 2));
      const length = 4 + rand(9);
      p.rect(g[0], x - 1, y + 1, 4, length);
      p.rect(g[2], x, y, 2, length);
      p.rect(g[3], x - 1, y - 1, 3, length - 5);
      p.rect(g[1], x - 2, y + 3, 2, 3);
      p.rect(g[4], x, y - 1, 2, 3);
    }
    for (let i = 0; i < 76; i++) {
      const x = rand(90) + 15, y = rand(16) + 51;
      p.rect(g[3 + rand(3)], x, y, rand(4) + 1);
    }
    for (const [x, y] of [[15, 79], [30, 90], [95, 88], [104, 82]]) {
      p.oval(ink, x, y, 2, 2);
      p.rect(stone, x - 1, y - 1, 3, 2);
    }
  }

  function bush(p, x, y, size, g, rand) {
    const r = size;
    p.oval(g[0], x, y, r + 1, r);
    p.oval(g[1], x, y - 1, r, r);
    p.oval(g[2], x, y - 2, r, r - 1);
    p.oval(g[3], x - 1, y - 3, r - 1, r - 2);
    p.oval(g[4], x - 1, y - r + 1, r - 2, 1);
    for (let i = 0; i < r; i++) {
      p.rect(g[2 + rand(4)], x + rand(r * 2 - 2) - r + 1, y - rand(r), rand(2) + 1, 2);
    }
  }

  function tree(p, x, y, r, g, rand) {
    p.oval(g[2], x + 1, y, r, 2);
    p.rect(ink, x - 3, y - 15, 7, 16);
    p.rect(wood, x - 2, y - 14, 5, 14);
    p.rect("#da7b40", x - 2, y - 12, 2, 11);
    p.line(ink, x - 5, y - 7, x - 1, y - 4, 2);
    bush(p, x, y - r - 4, r, g, rand);
    bush(p, x - r + 3, y - r - 5, r - 2, g, rand);
    bush(p, x + r - 3, y - r - 4, r - 2, g, rand);
    bush(p, x, y - r * 2 - 2, r - 1, g, rand);
  }

  function pine(p, x, y, h, g) {
    p.rect(ink, x - 1, y - h, 3, h);
    for (let i = 0; i < 3; i++) {
      const bottom = y - 3 - i * Math.floor(h / 4), r = 7 - i;
      p.poly(g[0], x, bottom - h / 2, x - r, bottom, x, bottom + 2, x + r, bottom);
      p.poly(g[2], x, bottom - h / 2 + 2, x - r + 1, bottom, x + r - 1, bottom);
      p.poly(g[4], x, bottom - h / 2 + 2, x - r + 2, bottom - 2, x, bottom - 3);
    }
  }

  function flag(p, x, y) {
    p.rect(ink, x, y, 2, 13);
    p.rect("#f9ba42", x, y, 1, 12);
    p.poly(ink, x + 2, y, x + 16, y + 4, x + 2, y + 8);
    p.poly("#f33b4b", x + 2, y + 1, x + 12, y + 4, x + 2, y + 7);
    p.rect("#ff9860", x + 2, y + 1, 4);
    p.rect("#ffdf6d", x - 1, y - 1, 3, 2);
  }

  function roof(p, x, y, w, h, c) {
    p.poly(ink, x, y - h - 2, x - w - 1, y, x - w - 1, y + 2, x + w + 1, y + 2, x + w + 1, y);
    p.poly(c[1], x, y - h, x - w, y + 1, x + w, y + 1);
    p.poly(c[2], x, y - h, x - w, y + 1, x + 1, y + 1);
    for (let i = 3; i < h; i += 3) {
      const n = Math.round(w * i / h);
      p.rect(c[0], x - n + 1, y - h + i, n * 2 - 1);
      p.rect(c[3], x - n, y - h + i - 1, n);
    }
    p.rect(c[0], x - w, y, w * 2 + 1);
  }

  function tower(p, x, y, height, w, roofColor) {
    const top = y - height;
    p.rect(ink, x - w - 1, top, 2 * w + 3, height);
    p.rect(wall[1], x - w, top, 2 * w + 1, height - 1);
    p.rect(wall[3], x - w + 1, top, w + 1, height - 1);
    p.rect(wall[2], x, top, w - 2, height - 1);
    for (let i = top + 3; i < y - 5; i += 8) {
      p.rect(ink, x - 1, i, 3, 5);
      p.rect("#70ddff", x - 1, i + 1, 1, 2);
      p.rect(wall[0], x - w, i + 5, w * 2 + 1);
    }
    roof(p, x, top, w + 3, w * 2 + 3, roofColor);
    p.rect("#ffcf56", x - 1, top - w * 2 - 5, 3, 3);
  }

  function house(p, x, y, roofColor) {
    p.rect(ink, x - 12, y - 15, 25, 16);
    p.rect(wall[2], x - 11, y - 14, 22, 14);
    p.rect("#d19676", x + 6, y - 14, 6, 14);
    p.rect(ink, x + 5, y - 26, 5, 9);
    p.rect(wall[1], x + 6, y - 25, 3, 8);
    for (const dx of [-11, 5, 10]) p.rect(wood, x + dx, y - 14, 2, 14);
    p.rect(wood, x - 12, y - 2, 24, 2);
    p.rect(ink, x - 4, y - 8, 6, 8);
    p.rect(wood, x - 3, y - 7, 4, 7);
    p.rect("#ffcb50", x, y - 4);
    p.rect(ink, x - 8, y - 9, 4, 5);
    p.rect("#6cdeff", x - 7, y - 8, 2, 3);
    roof(p, x, y - 13, 15, 13, roofColor);
    p.poly(ink, x - 3, y - 22, x - 12, y - 10, x + 6, y - 10);
    p.poly(wall[3], x - 3, y - 20, x - 10, y - 11, x + 4, y - 11);
    p.rect(wood, x - 4, y - 17, 3, 5);
  }

  function castle(p) {
    flag(p, 60, 3);
    tower(p, 60, 53, 22, 7, slate);
    for (const x of [44, 76]) tower(p, x, 54, 15, 5, slate);
    p.rect(ink, 32, 46, 56, 15);
    p.rect(wall[1], 33, 47, 55, 13);
    p.rect(wall[3], 34, 48, 54, 4);
    for (let i = 34; i < 86; i += 6) {
      p.rect(ink, i, 42, 5, 6);
      p.rect(wall[3], i + 1, 43, 3, 6);
    }
    for (const x of [32, 88]) {
      tower(p, x, 62, 18, 6, slate);
      flag(p, x, 19);
    }
    for (const x of [45, 70]) {
      p.rect(ink, x, 48, 6, 10);
      p.rect("#c02c56", x + 1, 48, 4, 9);
      p.rect("#ffbf51", x + 2, 50, 2, 3);
    }
    p.rect(ink, 49, 41, 22, 22);
    p.rect(wall[2], 50, 42, 20, 20);
    p.rect(wall[3], 50, 42, 4, 19);
    roof(p, 60, 41, 13, 11, slate);
    p.oval(wood, 60, 54, 7, 6);
    p.oval(ink, 60, 55, 6, 6);
    p.rect(ink, 54, 55, 13, 8);
    for (let i = 0; i < 4; i++) {
      p.rect(stone, 53 - i * 2, 63 + i * 2, 15 + i * 4, 2);
      p.rect(wall[3], 53 - i * 2, 63 + i * 2, 15 + i * 4);
    }
  }

  function waterfall(p, x, y, rand) {
    p.oval(river[0], x - 5, y, 23, 7);
    p.oval(river[1], x - 5, y + 1, 22, 6);
    p.oval(river[2], x - 5, y + 2, 20, 5);
    for (let i = 0; i < 14; i++) {
      p.rect(river[3 + rand(2)], x - 21 + rand(29), y - 3 + rand(8), 1 + rand(5));
    }
    for (let i = -6; i <= 7; i++) {
      const end = 92 + rand(12);
      p.rect(river[1 + rand(3)], x + i, y + 3 + rand(3), 1, end - y - 5);
      p.rect(river[4], x + i, 72 + rand(2), 1, 1 + rand(3));
      p.rect(river[3], x + i, end, 1, 1 + rand(2));
    }
  }

  function peak(p, x, y, r) {
    p.poly(ink, x, y - r * 2, x - r - 2, y, x + r + 2, y);
    p.poly(stone, x, y - r * 2 + 2, x - r, y, x + r, y);
    p.poly("#ad9daa", x, y - r * 2 + 2, x - r, y, x - 2, y - 3);
    p.poly("#fff9e8", x, y - r * 2 + 2, x - r / 2, y - r + 2, x - 2, y - r - 3, x + 3, y - r + 2, x + r / 2, y - r);
  }

  function mill(p) {
    p.poly(ink, 77, 30, 84, 30, 90, 56, 71, 56);
    p.poly(wall[2], 78, 31, 83, 31, 88, 55, 73, 55);
    p.rect(wood, 78, 49, 5, 7);
    roof(p, 80, 34, 8, 7, tiles);
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        p.line(wood, 80, 36, 80 + x * 15, 36 + y * 15, 2);
        p.line(ink, 78 + x * 6, 34 + y * 6, 78 + x * 13, 34 + y * 13, 5);
        p.line(wall[3], 79 + x * 6, 35 + y * 6, 79 + x * 13, 35 + y * 13, 3);
      }
    }
    p.oval(ink, 80, 36, 2);
    p.oval("#ffb936", 80, 36, 1);
  }

  function fountain(p, rand) {
    waterfall(p, 65, 63, rand);
    for (const x of [37, 82]) {
      p.rect(ink, x, 38, 7, 23);
      p.rect(wall[3], x + 1, 39, 5, 21);
      p.rect(wall[1], x + 4, 39, 2, 21);
      p.rect(ink, x - 2, 35, 11, 5);
      p.rect(wall[2], x - 1, 36, 9, 3);
      p.rect("#ffce44", x + 1, 42, 5, 2);
    }
    for (const y of [62, 58, 54]) {
      const w = 12 - (62 - y) / 2;
      p.oval(stone, 60, y, w, 3);
      p.oval(wall[3], 60, y - 2, w, 2);
    }
    p.oval("#fff7af", 60, 39, 10, 9);
    p.poly(ink, 60, 24, 64, 34, 74, 38, 64, 42, 60, 52, 56, 42, 46, 38, 56, 34);
    p.poly("#ff9b22", 60, 27, 63, 35, 71, 38, 63, 41, 60, 49, 57, 41, 49, 38, 57, 35);
    p.poly("#fff35a", 60, 27, 63, 35, 71, 38, 60, 38, 60, 49, 57, 41, 49, 38, 57, 35);
    p.oval("#ffffee", 60, 37, 2, 3);
    for (const [x, y] of [[44, 26], [72, 27], [76, 45], [49, 47]]) {
      p.rect("#fffdd0", x - 2, y, 5);
      p.rect("#ffe53c", x, y - 3, 1, 7);
    }
  }

  const cache = new Map();
  function island(area, node, arena = false) {
    const key = `${area}-${node}-${arena}`;
    if (cache.has(key)) return cache.get(key);
    const p = new PixelArt(120, 104);
    const g = themes[area].grass;
    const rand = random(1447 + node * 27 + area);
    ground(p, g, rand);
    for (const x of [17, 27, 94, 103]) bush(p, x, 56 + rand(5), 4 + rand(3), g, rand);
    if (arena) {
      for (const x of [19, 91, 100]) pine(p, x, 56, 12 + rand(8), g);
      p.oval(g[3], 60, 61, 31, 8);
      p.oval(g[4], 60, 60, 31, 7);
    } else if (node === 0) {
      p.poly("#eab065", 45, 73, 55, 53, 66, 53, 76, 73);
      p.poly("#ffe09a", 48, 73, 57, 55, 65, 55, 74, 73);
      tree(p, 23, 54, 7, g, rand);
      tree(p, 96, 57, 8, g, rand);
      flag(p, 55, 8);
      tower(p, 55, 54, 19, 6, tiles);
      house(p, 78, 55, tiles);
      house(p, 37, 61, tiles);
      house(p, 87, 64, tiles);
    } else if (node === 1) {
      for (const [x, y, r] of [[58, 49, 10], [81, 49, 8], [36, 53, 10], [20, 58, 6], [94, 55, 8]]) {
        tree(p, x, y, r, g, rand);
      }
      for (const x of [34, 83]) {
        p.rect(ink, x - 1, 54, 5, 8);
        p.rect(wall[3], x, 55, 3, 6);
        p.oval(ink, x, 54, 6, 4);
        p.oval("#ff4d46", x, 53, 5, 3);
        p.rect("#fff1be", x - 2, 51, 2, 2);
      }
    } else if (node === 2) {
      tree(p, 30, 52, 7, g, rand);
      mill(p);
      for (const y of [54, 58]) p.rect(wood, 23, y, 22, 2);
      for (const x of [25, 33, 41]) {
        p.rect(ink, x, 51, 4, 11);
        p.rect("#da8b48", x + 1, 52, 2, 9);
      }
    } else if (node === 3) {
      pine(p, 26, 56, 26, g);
      pine(p, 94, 55, 23, g);
      fountain(p, rand);
    } else if (node === 4) {
      peak(p, 46, 54, 17);
      peak(p, 72, 54, 22);
      peak(p, 87, 54, 12);
      for (const x of [27, 35, 84, 97]) pine(p, x, 61, 17 + rand(10), g);
    } else if (node === 5) {
      tree(p, 33, 56, 8, g, rand);
      for (const x of [75, 84, 96]) pine(p, x, 54, 15 + rand(14), g);
      waterfall(p, 76, 61, rand);
    } else {
      pine(p, 18, 59, 21, g);
      pine(p, 101, 59, 22, g);
      castle(p);
    }
    for (const x of [16, 24, 98, 104]) bush(p, x, 61 + rand(4), 3 + rand(3), g, rand);
    for (let i = 0; i < (node === 2 ? 24 : 12); i++) {
      const x = (rand(2) ? 22 : 76) + rand(22);
      const y = 61 + rand(6);
      if ((node === 3 || node === 5) && x < 90 && x > 38) continue;
      p.rect(g[1], x, y + 1, 1, 2);
      p.rect(["#fff9e9", "#ff6b6b", "#fff85d"][rand(3)], x - 1, y, 3, 2);
      p.rect("#ffc037", x, y);
    }
    cache.set(key, p.url());
    return cache.get(key);
  }

  return { sky, island };
})();
