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

  stamp(lines, palette) {
    lines.forEach((line, y) => {
      [...line].forEach((code, x) => {
        if (palette[code]) this.rect(palette[code], x, y);
      });
    });
  }

  url() {
    return this.canvas.toDataURL();
  }
}

const Sprites = (() => {
  const ink = "#22213d";
  const pearl = "#fff8e5";
  const snow = "#ffffff";
  const shadow = "#c4c5e4";
  const pink = "#ff8890";
  const gold = "#ffcf42";
  const amber = "#ec8038";
  const iconPalette = {
    "#": ink, W: snow, w: pearl, s: shadow, S: "#858ab0", n: "#39466e", N: "#596d96",
    y: gold, Y: "#fff695", o: amber, b: "#a24a37", r: "#f04c4d", R: "#ac2945", p: pink,
    t: "#6b3638", T: "#ce7440", M: "#f9ae54", m: "#ffda96", g: "#4ec87a", G: "#198268",
    v: "#ad83fd", V: "#704ddb", h: "#a8efff", a: "#4ad6ff", B: "#3884e8", d: "#3849bb",
  };
  const icons = {
    coin: [
      "    ######", "  ##YYYYyy##", " #YWWyyyyooo#", " #YYyoooooyo#", "#YYyoYYYYoyoo#",
      "#Yyyooyyyoyoo#", "#Yyyooyyyoyoo#", "#yyyooyyyoyob#", "#yyyooyyyoyob#",
      "#yyyoYYYYoyob#", " #yoyoooooyb#", " #oyyyyyyyob#", "  ##ooooob##", "    ######",
    ],
    stone: [
      "      ##", "     #wh#", "    #whha#", "   #whhhha#", "  #whhaaaaB#", " #whhhaaaaBB#",
      "#whhhaaaaaBBB#", "#hhaaahhBBBBd#", " #aaahhaBBBd#", "  #aahaBBBd#", "   #aaBBBd#",
      "    #aBBd#", "     #Bd#", "      ##",
    ],
    potion: [
      "    ######", "    #MmmT#", "    #TTTb#", "   #wwwwss#", "   ##wssS##", "   #wWwwss#",
      "  #wWwppprs#", " #wWprrrrrrs#", " #wWrrrWrrRs#", " #wprrWWWRRs#", " #wrrrRWRRRs#",
      " #srrrRRRRRS#", "  #sRRRRRRS#", "   #ssssSS#", "    ######",
    ],
    compass: [
      "       ####", "      #yYYo#", "     ##o##o##", "   ##yyYYYYyo##", "  #yYYoonnoyyoo#",
      " #yYonnwSsnnnooo#", " #yonhhwnnrpnnoo#", "#yYnhhhnnrprnnnbo#", "#yonyynnrprnnnSbo#",
      "#yonwnn#y#nnnwnbo#", "#yonSnhh#Snnnynbo#", "#oynnhaSnnnhhhnbo#", " #onaSnnnnhhhnbo#",
      " #oonnnwShnnnboT#", "  #ooonnnnnboob#", "   ##oobbbobb##", "     ########",
    ],
    paw: [
      "      ###   ###", "     #mmy# #mmy#", "     #MMy# #MMy#", " ### #MTo# #MTo#",
      "#mmy# ###   ### ###", "#MMy#    ###   #mmy#", "#MTo#   #mmy#  #MMy#", " ###   #mmmMy# #MTo#",
      "      #mMMMyyo# ###", "    ##mMMMMMyyo#", "   #mMMMMMMMMyo##", "  #mMMMMMMMMMMyoT#",
      "  #MMMMMMMMMMMyoT#", "  #TMMMMMooMMMooT#", "   #oooT####TToT#", "    ####    ####",
    ],
    bag: [
      "      ######", "     #TmmmMT#", "    #Tb####bT#", "   ###TTTTTT###", "  #bTmmmmmmmmMb#",
      " #bTMmmMMMMMMMTb#", " #bTMMMMMMMMMMTb#", " #bTMMMTTTTMMMTb#", " #bbTTT#yy#TTTbb#",
      "##Tbbbt#yo#tbbbT##", "#MtTTT######TTTtM#", "#TtTMmmmMMMmmMTtT#", "#TtTMTbbbbbbTMTtT#",
      "#btTMmmmmmmmMMTtb#", "##tTMMMMMMMMMMTt##", "  #TbbbbbbbbbbT#", "   ############",
    ],
    book: [
      "         ######", "     ####rpprrr#", "  ###rrppprrrrR#", " #ppprrrrrrrrrR#", " #rRrrrYYrrrrrR#",
      " #rRrrYyyYrrrrR#", " #rRrYyyoyYrrrR#", " #rRrrYooYrrrrR#", " #rRrrryYrrrRRR#",
      " #rRrrrrrrrrR###", " #rRrrrrRR##wss#", " #rRRR##wwwws###", " #R##wwwws##yy#",
      " #rwwss###  y #", "  #####     # #",
    ],
    scroll: [
      "   ############", "  #mmwwwwwwwwmm#", "  #MmyyyyyyymMM#", "  #M#########TT#",
      "   #mwwwwwwm###", "   #mwnnnnwm#", "   #mwwwwwwm#", "   #mwnnnwwm#", "   #mwwwwwwm#",
      "   #mwnnwrpr#", "   #mwwwrYyrR#", "  ##mwwwwrrR#", " #MmwwwwwRrR#", " #MTmmmm#R R#",
      "  #######   #",
    ],
    gear: [
      "      ####", "     #wwws#", "  ## #wwws# ##", " #ww#wwwwws#ws#", " #swwwssswwwss#", "  #wws###swws#",
      "##wws#   #swws##", "#wwss#   #sswws#", "#wwss#   #sssss#", "##wws#   #swss##",
      "  #sws###swss#", " #wwwwssswwwss#", " #ss#wwwwss#ss#", "  ## #wwss# ##", "     #ssss#", "      ####",
    ],
    lock: [
      "    #####", "   #wssss#", "  #ws###Ss#", "  #ws# #Ss#", "  #ws# #Ss#", " ##ww###ww##",
      " #wwwwwwwws#", " #wssssssss#", " #wss###ssS#", " #sss###ssS#", " #ssss#sssS#", " #SSSSSSSSS#", "  #########",
    ],
    crown: [
      "       ##", "      #YY#", " ##   #yo#   ##", "#YY# #yYYo# #YY#", "#yy##yyYYyo##yo#", " #yyyyyYYyyyyo#",
      " #Yyyyyooyyyyo#", " #yyyyyrryyyyy#", "  #oyyyrryyyo#", "  #oyyyyyyyyo#", "  #obbbbbbboo#", "  #YYYYyyyyyo#", "   ##########",
    ],
    star: [
      "       #", "      #Y#", "     #Yyy#", "     #Yyy#", "#####Yyyyo#####", "#YYYYyyyyyyyyy#",
      " #Yyyyyyyyyyo#", "  #Yyyyyyyyo#", "   #yyyyyyo#", "   #yyyoyyo#", "  #Yyyoooyyo#",
      "  #yoo# #oyo#", "  #o##   ##o#", "  ##       ##",
    ],
    heart: [
      "  ####  ####", " #Wppr##pprr#", "#WpprrrrrrrrR#", "#WprrrrrrrrrR#", "#prrrrrrrrrRR#",
      "#rrrrrrrrrrRR#", " #rrrrrrrrRR#", "  #rrrrrrRR#", "   #rrrrRR#", "    #rrRR#", "     #RR#", "      ##",
    ],
    shield: [
      "      ##", "   ###YY###", " ##YYyaaayy##", "#YYaaaWhhaBBoo#", "#yaaaWWaaBBBo#", "#yaaWWaaaBBdo#",
      "#yaWaaaaBBBdo#", "#yaaaaBBBBddo#", " #yaaBBBBddo#", " #yaBBBdddoo#", "  #yBBdddoo#",
      "   #ydddoo#", "    #yooo#", "     #yo#", "      ##",
    ],
    spark: [
      "      ##", "      #Y#  ##", "  ##  #Y# #y#", "   #y#Ywy#y#",
      "    #YwwwY# ", " ###YwwwwwY###", "#YYYwwwwwwwyoo#", " ###ywwwwwy###",
      "    #ywwwy# ", "   #y#ywyo#y#", "  #o# #y# #o#", "  ##  #o#  ##", "      ##",
    ],
    wing: [
      "          ####", "        ##WWs#", "      ##WWws#", "    ##WWWws###", "   #WWWWwsWWs#",
      "  #WWWwwWWws#", " #WWwwWWwss#", " #WwwWWss##", " #wwwwwws#", " #wwwsss#", " #wss###", "#os##", "##",
    ],
    chat: [
      "   ##########", "  #WWWWWWWWww#", " #WWWWWWWWWWws#", " #WWWWWWWWWWws#", " #WnnWnnWnnWws#",
      " #WnnWnnWnnWws#", " #WWWWWWWWWWws#", " #wwwwwwwwwwss#", "  #ssssssssss#", "   ##sw######",
      "   #sw#", "   ###",
    ],
    flag: [
      "  ##", " #Yy#", " #oo######", "  #Wrrprrr###", "  #WrrrrRRrrr#", "  #WrrrrRRrrr#",
      "  #WRRRRrrrRR#", "  #W####RRRRR#", "  #s#   #####", "  #s#", "  #s#", "  #S#", "  #S#", "  ###",
    ],
    check: [
      "          ##", "         #gg#", "        #ggG#", "       #ggG#", " ##   #ggG#", "#gg# #ggG#",
      "#ggg#ggG#", " #ggggG#", "  #ggG#", "   ##",
    ],
    traveler: [
      "          ####", "        ##mmMM##", "       #mMMMToTT#", "      #mMMTTTTTT#   ##",
      "     #mMT######### #WW#", "     #MT#hha#hha#T#Ww#", "    #TTT#haB#aaB#T#s#",
      "    #####BBB#BBB####", "   #TMMmmmmMMMMMMTTT#", "   #TTbbbbbbbbbbbbb#", "    #tttmmmmmmmmtt#",
      "    #ttm##mmmm##mt#", "    #tmm##mmmm##mm#", "     #Mppmmmmmmpp#", "  ### #TMmmmMMMT#",
      " #prr##RrrrrrrrrR#", "  #rrrR#RRRRRRR#r#", "   ###t#aahBByB#R#", "    #Mt#aaaBByB#M#",
      "    #Tt#BBByyyB#T#", "     ##nBBdddddn#", "      #nnn###nnn#", "      #Tb#   #Tb#", "      ####   ####",
    ],
  };
  const cache = new Map();

  function icon(name) {
    if (!cache.has(name)) {
      const rows = icons[name];
      const art = new PixelArt(Math.max(...rows.map(row => row.length)), rows.length);
      art.stamp(rows, iconPalette);
      cache.set(name, art.url());
    }
    return cache.get(name);
  }

  const palettes = [
    ["#206457", "#40ad68", "#7edd65", "#cafa82"],
    ["#a4334d", "#e55342", "#ff9448", "#ffd272"],
    ["#2c5996", "#3d99d4", "#75e2f4", "#c6ffff"],
    ["#623f9f", "#9a69d9", "#c99aff", "#fac0ff"],
    ["#996235", "#e79832", "#ffd74c", "#fff69c"],
    ["#a44369", "#eb6590", "#ff94ab", "#ffd2c9"],
    ["#584c75", "#8981a6", "#b9b4db", "#f4eafa"],
    ["#205672", "#298d9d", "#45d9bc", "#9affdd"],
  ];
  const tones = [0, 4, 1, 7, 6, 4, 5, 3, 1, 5, 1, 6, 4, 3, 7, 2, 3, 0, 1, 2];

  function monster(id, phase = 0) {
    const key = `${id}-${phase}`;
    if (MOD.monsters[key] || MOD.monsters[id]) return MOD.monsters[key] || MOD.monsters[id];
    if (cache.has(key)) return cache.get(key);
    const shape = (id - 1) % 20;
    const area = Math.floor((id - 1) / 20);
    const color = id === 100 && phase ? [3, 6, 4][phase - 1] : (tones[shape] + area * 3) % 8;
    const [deep, dark, main, light] = palettes[color];
    const a = new PixelArt(36, 36);

    function ball(x, y, rx, ry, fill = main, shade = dark) {
      a.oval(ink, x, y, rx + 1, ry + 1);
      a.oval(shade, x, y, rx, ry);
      a.oval(fill, x, y - 1, rx, Math.max(1, ry - 1));
    }

    function face(y, gap = 5, mouth = true) {
      for (const side of [-1, 1]) {
        const x = 17 + gap * side;
        a.oval(pink, x + side, y + 2, 2, 1);
        a.rect(ink, x - 1, y - 2, 3, 4);
        a.rect(snow, x - 1, y - 2);
        a.rect(deep, x, y + 1);
      }
      if (mouth) {
        a.rect(ink, 16, y + 2, 3);
        a.rect(ink, 15, y + 1);
        a.rect(ink, 19, y + 1);
      }
    }

    function feet() {
      ball(12, 32, 3, 1);
      ball(22, 32, 3, 1);
    }

    function body() {
      feet();
      ball(17, 26, 8, 6);
      a.oval(pearl, 17, 28, 5, 3);
      ball(10, 27, 2, 2);
      ball(24, 27, 2, 2);
    }

    function head(y = 18) {
      ball(17, y, 10, 7);
      a.oval(light, 14, y - 5, 4, 1);
      a.oval(pearl, 17, y + 4, 8, 2);
      face(y + 1);
    }

    function ears() {
      for (const side of [-1, 1]) {
        const x = 17 + side * 10;
        a.poly(ink, x + side * 3, 3, x + side, 20, 17, 16);
        a.poly(dark, x + side * 2, 6, x, 17, 17, 16);
        a.poly(pink, x + side, 9, x - side, 16, 17, 16);
      }
    }

    function sprout() {
      a.poly(ink, 17, 14, 8, 8, 7, 3, 14, 4, 17, 7, 20, 3, 27, 2, 25, 8);
      a.poly("#489755", 17, 12, 9, 7, 9, 4, 14, 6, 17, 9, 20, 5, 25, 4, 24, 7);
      a.line("#c6fa6b", 18, 10, 23, 5);
      a.line("#9bdf52", 10, 5, 16, 9);
    }

    function wings(y) {
      for (const s of [-1, 1]) {
        a.poly(ink, 17, y + 9, 17 + s * 10, y - 5, 17 + s * 17, y - 8, 17 + s * 15, y + 9, 17 + s * 12, y + 7, 17 + s * 8, y + 12);
        a.poly(deep, 17, y + 7, 17 + s * 10, y - 3, 17 + s * 16, y - 6, 17 + s * 14, y + 6, 17 + s * 12, y + 5, 17 + s * 8, y + 10);
        a.line(main, 17 + s * 8, y + 2, 17 + s * 15, y - 5, 2);
      }
    }

    switch (shape) {
      case 0: // 葉耳のキツネ
        ball(29, 24, 4, 6);
        a.oval(pearl, 30, 20, 3, 3);
        body();
        ears();
        head();
        sprout();
        break;
      case 1:
        feet();
        ball(17, 22, 12, 10);
        a.oval(light, 13, 16, 5, 2);
        sprout();
        face(22);
        ball(7, 26, 3, 2);
        ball(27, 26, 3, 2);
        break;
      case 2:
        feet();
        ball(17, 24, 8, 8, pearl, shadow);
        ball(17, 15, 14, 9);
        a.oval(main, 17, 11, 10, 6);
        a.oval(pearl, 12, 10, 4, 3);
        a.oval(pearl, 23, 13, 3, 2);
        a.oval(pearl, 6, 16, 1, 2);
        face(26, 4);
        break;
      case 3:
        for (const x of [6, 26]) {
          a.rect(ink, x - 1, 2, 5, 12);
          a.rect(ink, x - 4, 5, 11, 4);
          a.rect(amber, x, 3, 3, 10);
          a.rect(gold, x - 3, 6, 9, 2);
          ball(x + 1, 15, 5, 2);
        }
        body();
        head(19);
        a.oval(gold, 17, 15, 2, 2);
        break;
      case 4:
        feet();
        ears();
        ball(17, 21, 12, 11);
        a.oval(pearl, 17, 26, 7, 5);
        for (const x of [12, 22]) ball(x, 18, 4, 4, pearl, shadow);
        face(18, 5, false);
        a.poly(amber, 14, 20, 20, 20, 17, 24);
        a.rect(gold, 15, 20, 5);
        break;
      case 5:
        feet();
        for (const [x, y] of [[17, 13], [10, 16], [24, 16], [8, 23], [26, 23], [11, 27], [23, 27], [17, 28]]) {
          ball(x, y, 5, 4, pearl, shadow);
        }
        a.oval(pearl, 17, 21, 10, 9);
        for (const x of [6, 28]) {
          ball(x, 16, 4, 4);
          a.rect(deep, x - 1, 15, 3, 3);
        }
        ball(17, 21, 8, 6);
        face(21, 4);
        break;
      case 6:
        for (const x of [11, 23]) {
          ball(x, 10, 3, 8);
          a.oval(pink, x, 10, 1, 6);
        }
        body();
        head(20);
        break;
      case 7:
        for (const x of [8, 26]) {
          ball(x, 15, 6, 8);
          ball(x, 26, 5, 5, dark, deep);
          a.oval(pearl, x, 14, 3, 3);
          a.oval(gold, x, 26, 2, 2);
          a.line(ink, x, 4, 17, 16);
          ball(x, 4, 1, 1, gold, amber);
        }
        ball(17, 23, 5, 8, pearl, shadow);
        face(21, 3);
        break;
      case 8:
        for (const x of [8, 26]) ball(x, 12, 6, 6, pink, dark);
        body();
        head(19);
        break;
      case 9:
        sprout();
        for (const [x, y] of [[10, 13], [23, 13], [7, 22], [27, 22], [12, 28], [22, 28]]) ball(x, y, 5, 4);
        ball(17, 20, 8, 7, gold, amber);
        face(20, 4);
        break;
      case 10:
        a.poly(ink, 21, 24, 28, 22, 31, 7, 35, 15, 34, 25, 27, 31, 20, 30);
        a.poly(amber, 23, 25, 29, 23, 31, 10, 34, 16, 32, 24, 26, 30, 22, 29);
        a.poly(gold, 26, 26, 32, 16, 32, 22);
        body();
        a.poly(ink, 10, 14, 10, 6, 15, 10, 19, 2, 24, 15);
        a.poly(gold, 11, 14, 12, 9, 15, 12, 19, 5, 22, 14);
        head();
        break;
      case 11:
        feet();
        for (const x of [5, 28]) ball(x, 24, 4, 6, dark, deep);
        a.poly(ink, 7, 15, 12, 7, 23, 7, 28, 15, 27, 30, 9, 30);
        a.poly(dark, 8, 15, 13, 8, 22, 8, 27, 15, 26, 29, 10, 29);
        a.poly(main, 8, 15, 14, 8, 21, 8, 19, 23, 10, 28);
        a.rect(ink, 9, 16, 17, 6);
        a.rect(gold, 12, 17, 3, 3);
        a.rect(gold, 20, 17, 3, 3);
        break;
      case 12:
        feet();
        for (const x of [7, 27]) ball(x, 19, 5, 4);
        ball(19, 9, 3, 4);
        ball(17, 21, 10, 11);
        a.oval(pearl, 17, 25, 8, 6);
        face(18, 5, false);
        ball(17, 21, 3, 1, gold, amber);
        break;
      case 13:
        wings(16);
        ears();
        ball(17, 22, 6, 8, dark, deep);
        head();
        a.rect(snow, 15, 21, 1, 2);
        a.rect(snow, 19, 21, 1, 2);
        break;
      case 14:
        for (const x of [9, 25]) ball(x, 11, 4, 4, dark, deep);
        body();
        head(19);
        a.rect(ink, 16, 20, 3, 2);
        break;
      case 15:
        for (const x of [5, 29]) ball(x, 28, 4, 2);
        ball(17, 22, 11, 11);
        a.oval(pearl, 17, 26, 9, 6);
        a.oval(light, 14, 14, 4, 1);
        face(21, 6);
        a.rect(ink, 16, 21, 3, 2);
        a.oval(main, 17, 7, 2, 3);
        a.oval(light, 23, 4, 1, 1);
        break;
      case 16:
        for (const x of [8, 14, 20, 26]) ball(x, x === 8 || x === 26 ? 24 : 26, 2, 5);
        ball(17, 17, 12, 10);
        a.oval(light, 13, 11, 5, 2);
        face(18);
        break;
      case 17:
        feet();
        ball(21, 23, 11, 9, "#7dbd62", "#407c57");
        a.line("#e9df71", 18, 15, 27, 26, 2);
        a.line("#e9df71", 27, 17, 17, 28);
        ball(12, 21, 9, 7);
        a.oval(pearl, 12, 25, 7, 2);
        a.rect(ink, 6, 19, 3, 4);
        a.rect(ink, 14, 19, 3, 4);
        a.rect(snow, 14, 19);
        a.rect(snow, 6, 19);
        a.rect(ink, 9, 23, 3);
        break;
      case 18:
        a.poly(ink, 19, 20, 33, 10, 31, 20, 34, 30);
        a.poly(dark, 22, 20, 31, 13, 29, 20, 32, 28);
        ball(17, 14, 4, 6, gold, amber);
        ball(14, 21, 11, 9);
        a.oval(pearl, 14, 25, 9, 4);
        ball(21, 23, 4, 2, gold, amber);
        a.oval(ink, 9, 20, 2, 3);
        a.rect(snow, 8, 18, 2, 2);
        a.rect(pink, 5, 23, 5, 2);
        break;
      case 19:
        wings(phase >= 2 ? 11 : 19);
        if (phase === 3) {
          a.oval(gold, 17, 5, 12, 3);
          a.oval(pearl, 17, 5, 9, 1);
          wings(20);
        }
        body();
        for (const s of [-1, 1]) {
          a.poly(ink, 17 + 7 * s, 20, 17 + 13 * s, 4, 17 + 2 * s, 12);
          a.poly(gold, 17 + 7 * s, 17, 17 + 11 * s, 7, 17 + 4 * s, 13);
        }
        head(17);
        a.poly(phase === 3 ? "#fc5f65" : gold, 17, 7, 20, 12, 17, 16, 14, 12);
        break;
    }
    cache.set(key, a.url());
    return cache.get(key);
  }

  return { icon, monster };
})();
