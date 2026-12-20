"use strict";

const Game = (() => {
  const seals = { 9: 10, 8: 13 };
  const huntingGrounds = Object.values(seals);
  const localPaths = [
    [0, 1], [0, 2], [1, 3], [2, 3], [3, 11], [11, 4], [11, 5], [4, 6], [5, 6],
    [1, 7], [7, 9], [11, 9], [9, seals[9]], [2, 12], [12, 8], [11, 8], [8, seals[8]],
  ];
  const runes = ["月", "火", "鐘", "星", "翼", "石", "剣", "冠"];
  const regions = [
    {
      name: "灰鐘の辺境",
      places: ["灰守の町", "黒松の森", "葬列の丘", "祈りの泉", "断鐘の峠", "骨灰の岸", "朽ちた聖堂",
        "廃修道院", "三燭の祠", "封印の碑", "黙祷の庭", "霧の古橋", "亡者の沼", "埋葬窟"],
      inscription: "月が昇り、火が灯る。弔いの鐘は最後に鳴った。",
      order: "月火鐘",
      sudoku: { size: 4, boxRows: 2, boxCols: 2, clues: "0132200400200241" },
      species: [
        "灰牙狼 墓守の影 骨兜の蟲 弔鐘の鹿 瞑目の梟",
        "苔むす巨躯 棘耳の獣 葬羽の蛾 鎖蜘蛛 人喰い蓮",
        "炭尾の蜥蜴 朽ちた番人 夜告鳥 墓所の翼 角熊",
        "澱み蛇 吊り灯の霊 石棺亀 枯れ鱗 埋葬竜",
      ],
      boss: 4,
      phases: [{ power: 3, hp: 158 }],
      villagers: [
        ["鐘守ロウ", "聖堂を守る鹿の角に、最初の鐘が絡んでいる。", "五つの鐘が戻り、霜の碑に星が映ったら、ここの三燭の祠にもう一度触れてくれ。地図にない道が開く。"],
        ["灰衣の薬師", "魔物の体力を半分まで削り、星の石を掲げるんだ。",
          "同じ魔物でも、背後に紫の光をまとっていたり、金の輪を浮かべていたりすることがあるらしい。そうした魔物は、普通の個体より強い力を持つんだって。封印の先には、そんな魔物が現れるという噂があるよ。"],
      ],
      quest: { title: "墓守の道連れ", goal: "この領域で１体捕獲する", stat: "caught", count: 1 },
      event: "水底に沈む千の鈴が、音もなく揺れている。",
      greeting: "鐘を鳴らすな。ここに眠る者たちが、帰り道を忘れてしまう。",
      farewell: "ひとつめの鐘が鳴る。霧の向こうで、消えたはずの炉が赤く灯った。",
    },
    {
      name: "赤錆の炉都",
      places: ["鍛冶師の町", "焦げた樹海", "赤錆の丘", "硫黄の泉", "黒鉄の径", "熔滓の河", "大炉の塔",
        "廃工房", "炉心の祠", "鉄の碑", "灼熱の坑", "鎖の大橋", "燻る石庭", "炉の深淵"],
      inscription: "星は最後に落ちた。火のすぐ後で鐘が鳴り、その音を聞いてから月が昇った。",
      order: "火鐘月星",
      sudoku: { size: 4, boxRows: 2, boxCols: 2, clues: "1040300201300000" },
      species: [
        "獄炎狼 煤の巡礼 赤錆甲 焼角の鹿 紅眼の梟",
        "熔鉱の巨躯 灰耳の獣 火葬蛾 緋糸蜘蛛 煤の花",
        "炉の主 熔鉄の番人 焦羽烏 硫黄の翼 炎角熊",
        "煮え湯蛇 燻る灯霊 炉甲亀 熔岩鰭 緋晶竜",
      ],
      boss: 31,
      phases: [{ power: 8, hp: 600 }],
      villagers: [
        ["老いた鋳師", "この炉で鋳たのは鐘じゃない。鐘に代わって泣く獣だ。", "名を打ち直せば強くも弱くもなる。二つ名を鍛え直すなら覚悟を決めな。"],
        ["錆びた仮面", "ふたつの命から、新しい命を紡ぐ。親はどちらも戻らない。", "初めは何が生まれるか分からない。野にいない魔物も、町の合成なら生まれるんだ。"],
      ],
      quest: { title: "灰に消えた隊商", goal: "この領域で野生戦に２回勝つ", stat: "wins", count: 2 },
      event: "泉に手を浸すと、炉で働く人々の歌がかすかに聞こえた。",
      greeting: "我が火を奪うか。凍える夜に、何を燃やすつもりだ。",
      farewell: "ふたつめの鐘は低く響き、北の霊峰から雪が舞い落ちた。",
    },
    {
      name: "白葬の霊峰",
      places: ["雪守の町", "霧氷の森", "風葬の丘", "鏡の泉", "氷柱の峠", "凍てた湖", "白磁の城",
        "風哭の崖", "凍火の祠", "霜の碑", "氷晶洞", "白骨の橋", "吹雪の谷", "龍骨の谷"],
      inscription: "翼は中央に眠る。鐘と月、星と火はそれぞれこの順で隣り合う。月が星より先に現れた。",
      order: "鐘月翼星火",
      sudoku: { size: 6, boxRows: 2, boxCols: 3, clues: "400610060003201360006201503006614502" },
      species: [
        "白葬狼 凍える影 霜降り甲 氷樹の鹿 蒼氷の梟",
        "雪原の巨躯 霜耳の獣 白銀蛾 氷糸蜘蛛 冬眠花",
        "氷尾の蜥蜴 雪の番人 霜羽烏 吹雪の翼 霊峰熊",
        "白磁の大蛇 迷い灯 霧氷亀 逆氷鰭 白嶺竜",
      ],
      boss: 56,
      phases: [{ power: 11, hp: 610 }],
      villagers: [
        ["織り子ネム", "月の泉の残響を、ここの霜の碑に移して。解いた碑でも触れ直せるよ。", "三つ目の残響は一番古い町の鐘守が知っている。寄り道はいいけれど、三つの印の順は間違えないで。"],
        ["凍えた狩人", "碑や祠の封印を解いた先で、金色に光る獣を見た。", "等級と二つ名は別物だ。名を鍛えても、生まれ持った等級は変わらない。"],
      ],
      quest: { title: "雪に消えぬ痕跡", goal: "この領域で２体捕獲する", stat: "caught", count: 2 },
      event: "凍った鏡の奥で、知らない誰かがこちらに手を伸ばした。",
      greeting: "時を進める者よ。おまえは何を置き去りにした？",
      farewell: "みっつめの鐘が氷を割る。遥か下に、紫の月を抱く都が見えた。",
    },
    {
      name: "月蝕の幽都",
      places: ["夢売りの町", "紫煙の森", "夜泣きの丘", "月の泉", "薄明の峠", "鏡影の湖", "蝕の尖塔",
        "黙示の園", "宵火の祠", "月蝕の碑", "鏡の牢獄", "夢渡りの橋", "影の水路", "月下の霊廟"],
      inscription: "火は中央に眠る。月と鐘、星と翼はそれぞれこの順で隣り合う。鐘が星より先に現れた。",
      order: "月鐘火星翼",
      sudoku: { size: 6, boxRows: 2, boxCols: 3, clues: "500120010004302410001302604001125603" },
      species: [
        "紫電狼 宵の亡霊 月蝕甲 夢喰い鹿 影縫い梟",
        "黒曜の巨躯 幻耳の獣 夢渡り蛾 宵糸蜘蛛 魔睡蓮",
        "影這い 幽都の番人 眠り烏 蝕月の翼 闇角熊",
        "悪夢の蛇 紫紺の灯霊 幽冥亀 幻影鰭 月蝕竜",
      ],
      boss: 74,
      phases: [{ power: 14, hp: 1350 }],
      villagers: [
        ["目隠しの楽師", "最後の鐘が鳴ったら、まずこの街の月の泉へ。ひとり分、多く姿が映るはずだ。", "次は雪守の町の織り子を頼るといい。"],
        ["夢を売る女", "あんたの魔物には、それぞれ二つの戦技がある。", "戦いの最中でも交代できるよ。まだ立てる者がいればね。"],
      ],
      quest: { title: "影の弔い", goal: "この領域で野生戦に３回勝つ", stat: "wins", count: 3 },
      event: "足元で二つの影が重なった。片方だけが、深く礼をした。",
      greeting: "朝を待つ者よ。夢から覚める覚悟はあるか。",
      farewell: "よっつめの鐘に都は消えた。残ったのは、宙に浮かぶ王城の影だけだった。",
    },
    {
      name: "星骸の王国",
      places: ["名残の町", "無音の森", "眼窩の丘", "星骸の泉", "逆さの聖歌楼", "孵らぬ星墓", "無明の王城",
        "囁きの臍", "永夜の祠", "王の碑", "天蓋の裂目", "脈打つ橋", "瞳孔の淵", "深星の墓"],
      inscription: "鐘は中央に眠る。星と翼、月と火はそれぞれこの順で隣り合う。翼が月より先に現れた。",
      order: "星翼鐘月火",
      sudoku: { size: 6, boxRows: 2, boxCols: 3, clues: "600230020005403520002403105002236104" },
      species: [
        "星喰狼 星屑の影 星鉄甲 天冠の鹿 虚ろな梟",
        "隕石の巨躯 星耳の獣 銀灰蛾 天糸蜘蛛 星喰花",
        "流星蜥蜴 王墓の番人 星葬烏 虚空の翼 星骸熊",
        "天蓋の蛇 星守の灯霊 星環亀 銀河鰭 無明の星竜",
      ],
      boss: 100,
      phases: [{ power: 16, hp: 410 }, { power: 17, hp: 450 }, { power: 17, hp: 430 }],
      villagers: [
        ["最後の記録官", "王が星と呼んでいたのは、こちらを覗く瞳だ。あの夜空は、一枚の瞼にすぎない。", "五つ目の鐘が鳴った後だけ、三つの残響を辿れる。最初の印は夢売りの町の楽師が歌っている。"],
        ["名もなき従者", "星竜の仮面の下には、王国のすべての窓がある。覗き返してはいけない。", "三つの姿を越えるまで休めない。薬と、仲間の支度を。"],
      ],
      quest: { title: "夜明けの証人", goal: "この領域で３体捕獲する", stat: "caught", count: 3 },
      event: "水面の星が一斉に瞬きをした。次に瞼を開いたのは、水の中のあなたの方だった。",
      greeting: "王よ。まだ、この夜を守らねばなりませんか。",
      farewell: "最後の鐘が鳴り、朝が来た。空の裂け目で、何万もの瞳がこちらを覚えた。",
    },
  ];

  const extra = {
    name: "瞼の裏海",
    places: ["漂着の港", "塩の森", "満ちる丘", "忘れ潮の泉", "白鯨の背", "波間の塔", "天球の産室",
      "沈んだ礼拝所", "潮の祠", "渦の碑", "空白の海溝", "鰓の橋", "硝子の礁", "淵の星座"],
    inscription: "月は中央に眠る。火と星、鐘と翼はそれぞれこの順で隣り合う。星が鐘より先に現れた。",
    order: "火星月鐘翼",
    sudoku: { size: 6, boxRows: 2, boxCols: 3, clues: "100340030006504630003504206003341205" },
    species: [
      "潮騒狼 泡の巡礼 真珠甲 海鳴り鹿 潮目の梟", "硝子巨躯 鰭耳の獣 海蛾 螺旋蜘蛛 深海蓮",
      "青燐蜥蜴 波の番人 沈み鳥 遠潮の翼 渦角熊", "外海の蛇 千貌の外神 深淵亀 海溝鰭 裏星竜",
    ],
    boss: 122,
    phases: [{ power: 21, hp: 650 }, { power: 22, hp: 750 }, { power: 22, hp: 800 }],
    villagers: [
      ["渡し守", "ここは空の裏側。星が海に還るところだ。", "潮の祠では、縦と横、それに太枠の中に同じ数字を重ねてはならない。"],
      ["眠らぬ船医", "千貌の外神は、最初は人のふりをしている。白い仮面が割れて、腕が四本になったら三連撃だ。",
        "胸に黒い太陽が昇ったら四連撃だ。横に避け、上に跳び、防いでから、最初と逆に避けろ。"],
    ],
    event: "水に触れた指の先で、小さな星がひとつ生まれた。",
    greeting: "ようやく会えたね。……おかしいな。どの顔なら、わたしを思い出してくれる？",
    farewell: "割れた仮面が裏海に沈む。水面に映ったあなたの顔が、一拍遅れて笑った。",
  };
  const areas = [...regions, extra];
  const points = [], paths = [], monsters = [];
  function addRegion(region, area) {
    region.start = points.length;
    if (area) paths.push([areas[area - 1].start + 6, region.start]);
    for (const [node, name] of region.places.entries()) {
      points.push({ id: points.length, area, node, name });
    }
    for (const [a, b] of localPaths) paths.push([region.start + a, region.start + b]);
    const offset = monsters.length;
    for (const [shape, name] of region.species.join(" ").split(" ").entries()) {
      const power = area * 3 + (shape < 10 ? 1 : shape < 15 ? 2 : 3);
      monsters.push({ id: monsters.length + 1, name, area, shape, power });
    }
    const pool = (...ids) => ids.map((id, i) => ({ id: offset + id, weight: [40, 28, 19, 10, 3][i] }));
    region.encounters = {
      1: pool(1, 2, 3, 4, 5), 2: pool(6, 7, 8, 9, 10),
      4: pool(11, 12, 13, 14, 15), 5: pool(16, 17, 18, 19, 20),
      7: pool(3, 8, 4, 13, 14), 12: pool(7, 9, 16, 17, 18), 11: pool(2, 11, 12, 6, 19),
      10: pool(4, 5, 9, 10, 15), 13: pool(14, 19, 15, 18, 20),
    };
  }

  regions.forEach(addRegion);

  const recipes = [];
  const hybrids = [
    { name: "灯翼の狼", shape: 0, arts: ["fang", "ward"], pair: [1, 6], child: 12, mate: 2 },
    { name: "熔角の獅子", shape: 14, arts: ["rage", "flame"], pair: [22, 26], child: 31, mate: 27 },
    { name: "霜翼の大蛇", shape: 15, arts: ["frost", "drain"], pair: [41, 47], child: 53, mate: 56 },
    { name: "月蛾の騎士", shape: 11, arts: ["mark", "fang"], pair: [62, 66], child: 72, mate: 68 },
    { name: "暁の双星竜", shape: 19, arts: ["fang", "prayer"], pair: [81, 86], child: 91, mate: 94 },
  ];
  function addHybrid({ name, shape, arts, pair, child, mate }, area) {
    const id = monsters.length + 1;
    monsters.push({ id, name, area, shape, arts, power: area * 3 + 4, exclusive: true });
    recipes.push({ parents: pair, child }, { parents: [child, mate], child: id });
  }

  hybrids.forEach(addHybrid);
  // 既存の野生種と合成限定種の内部IDは変えない。
  addRegion(extra, regions.length);
  extra.encounters[5] = extra.encounters[5].map(entry => entry.id === extra.boss ? { ...entry, id: 116 } : entry);
  extra.encounters[12] = extra.encounters[12].map(entry => entry.id === extra.boss ? { ...entry, id: 125 } : entry);
  addHybrid({ name: "星潮の鯨王", shape: 18, arts: ["frost", "prayer"], pair: [106, 111], child: 118, mate: 124 }, regions.length);
  const sinkingBirdId = 118, tideWhaleId = 126;
  monsters[tideWhaleId - 1].power = 21;
  const giftId = monsters.length + 1;
  monsters.push({ id: giftId, name: "灯紡ぎの雛", area: 4, shape: 1, arts: ["ward", "prayer"], power: 16, gift: true });
  const ultimateId = monsters.length + 1;
  monsters.push({ id: ultimateId, name: "暁天の星鯨", area: 5, shape: 18, arts: ["fang", "prayer"], power: 22, exclusive: true });
  recipes.push({ parents: [126, giftId], child: ultimateId });
  const wildDragonId = regions.at(-1).boss;
  const finalBossId = monsters.length + 1;
  monsters.push({ id: finalBossId, name: "星蝕の覇眼王", area: regions.length - 1, shape: 19, power: 22, bossOnly: true });
  regions.at(-1).boss = finalBossId;
  monsters[extra.boss - 1].bossOnly = true;
  const finalCastle = regions.at(-1).start + 6;
  const echoes = [regions[3].start + 3, regions[2].start + 9, regions[0].start + 8];
  const extraOpen = s => s.visited.includes(finalCastle) && s.echo === echoes.length;
  const world = s => extraOpen(s) ? areas : regions;

  const items = {
    stone: { name: "星の石", price: 40, info: "弱った魔物を捕獲する" },
    potion: { name: "霊薬", price: 30, info: "仲間１体の体力を全回復" },
  };
  const ranks = ["通常種", "希少種", "伝説種"];
  const prefixes = [
    { name: "素直な", rarity: "common", weight: 25, hp: 0, attack: 0, defense: 0 },
    { name: "粗悪な", rarity: "common", weight: 12, hp: -10, attack: -15, defense: -10 },
    { name: "獰猛な", rarity: "bronze", weight: 18, hp: 0, attack: 20, defense: -10 },
    { name: "堅牢な", rarity: "bronze", weight: 17, hp: 0, attack: 0, defense: 22 },
    { name: "屈強な", rarity: "silver", weight: 16, hp: 20, attack: 0, defense: 0 },
    { name: "鋭利な", rarity: "gold", weight: 10, hp: 0, attack: 15, defense: 0 },
    { name: "神威の", rarity: "rainbow", weight: 2, hp: 15, attack: 20, defense: 15 },
  ];
  const prefixPool = prefixes.map(({ weight }, id) => ({ id, weight }));
  const reforgeCost = 80;
  const prefix = unit => prefixes[unit.prefix];
  const nameOf = unit => prefix(unit).name + species(unit.id).name;
  const arts = {
    attack: { name: "攻撃", icon: "spark", power: 1, kind: "tap", beats: [850], cooldown: 7000 },
    burst: { name: "星蝕", icon: "star", power: 2.7, kind: "tap", beats: [750, 1130, 1510, 1890], cooldown: 12000 },
    fang: { name: "連続噛みつき", hint: "３連撃", power: 2.1, kind: "tap", beats: [800, 1320, 1840], cooldown: 11000 },
    drain: { name: "吸命", hint: "与ダメ半分回復", power: 1, kind: "hold", beats: [1350], cooldown: 11000 },
    frost: { name: "霜縛", hint: "次の攻撃を封じる", power: 0.75, kind: "left", beats: [1050], cooldown: 15000 },
    mark: { name: "呪印", hint: "次の技２倍", power: 0.6, kind: "tap", beats: [820, 1500], cooldown: 10000 },
    flame: { name: "鬼火", hint: "３回燃焼", power: 0.7, kind: "right", beats: [1150], cooldown: 13000 },
    ward: { name: "霊壁", icon: "shield", hint: "次の被害半減", power: 1, kind: "hold", beats: [1200], cooldown: 11000 },
    rage: { name: "逆鱗", hint: "低HPで強化", power: 1.2, kind: "hold", beats: [1580], cooldown: 11000 },
    prayer: { name: "月祷", icon: "moon", hint: "HP半分回復", power: 0, kind: "hold", beats: [1480], cooldown: 16000 },
  };
  const affinities = [
    ["fang", "drain"], ["mark", "frost"], ["ward", "rage"], ["prayer", "fang"], ["frost", "mark"],
    ["ward", "fang"], ["rage", "frost"], ["mark", "prayer"], ["drain", "mark"], ["drain", "flame"],
    ["flame", "rage"], ["ward", "flame"], ["mark", "fang"], ["drain", "frost"], ["rage", "fang"],
    ["frost", "ward"], ["prayer", "flame"], ["ward", "prayer"], ["frost", "flame"], ["rage", "prayer"],
  ];
  const species = id => monsters[id - 1];
  const artsOf = id => species(id).arts || affinities[species(id).shape];
  const strength = (unit, phase = 0) => phase ? areas[species(unit.id).area].phases[phase - 1].power :
    species(unit.id).power + unit.rank;
  const baseHp = unit => 60 + 8 * strength(unit) + unit.id % 5 * 2;
  const maxHp = unit => Math.round(baseHp(unit) * (100 + prefix(unit).hp) / 100);
  const damageScale = (attacker, target) => (100 + prefix(attacker).attack) * (100 - prefix(target).defense) / 10000;
  const ratio = unit => unit.hp / maxHp(unit);
  const here = state => points[state.battle?.point ?? state.point];
  function musicScene(state, town = false) {
    if (!state.battle) return town ? "town" : "map";
    if (!state.battle.phase) return "battle";
    const area = here(state).area;
    if (area === regions.length) return state.battle.phase === 3 ? "ex3" : "ex";
    if (area === regions.length - 1) return state.battle.phase === 3 ? "final3" : "final";
    return "boss";
  }
  const progress = state => state.journey[here(state).area];
  const potionLimit = state => 3 + areas.filter(area => state.visited.includes(area.start + 6)).length;
  const lead = state => state.friends[state.party[0]];
  const inTown = state => !state.battle && !state.candidate && here(state).node === 0;
  const allQuestsDone = state => state.journey.every(c => c.quest === "done");
  const wildSpecies = id => species(id) && !species(id).exclusive && !species(id).gift && !species(id).bossOnly;
  const fullCatalog = monsters.filter(m => !m.bossOnly);
  const registered = (state, m) =>
    state.caught.includes(m.id) || state.fused.includes(m.id) || !!state.friends[m.id] ||
    (m.gift && state.giftReceived);
  const catalog = state => fullCatalog.filter(m => world(state)[m.area]);
  const catalogCount = state => catalog(state).filter(m => registered(state, m)).length;
  const fullCatalogCount = state => fullCatalog.filter(m => registered(state, m)).length;
  function uncaughtAt(state, id) {
    const point = points[id];
    if (!point || !reachable(state, id)) return [];
    return (areas[point.area].encounters[point.node] || []).filter(entry => !state.caught.includes(entry.id));
  }

  function achievements(s) {
    const wins = s.journey.reduce((sum, chapter) => sum + chapter.wins, 0);
    const captures = s.journey.reduce((sum, chapter) => sum + chapter.caught, 0);
    const quests = s.journey.filter(chapter => chapter.quest === "done").length;
    const bells = regions.filter(r => s.visited.includes(r.start + 6)).length;
    const solved = s.visited.filter(id => seals[points[id].node]).length;
    const hybrids = s.fused.filter(id => species(id).exclusive).length;
    const badge = (icon, name, goal, value, target = 1, secret = false) => ({
      icon, name, goal, progress: Math.min(value, target), target, secret, earned: value >= target,
    });
    return [
      badge("spark", "初陣の勝利", "野生戦に勝利する", wins),
      badge("stone", "星の石の導き", "初めて捕獲に成功する", captures),
      badge("spark", "新しい命", "魔物を合成する", s.fused.length),
      badge("scroll", "灯織りの頼み", "イオの依頼を1件報告する", quests),
      badge("lock", "封印破り", "祠か碑の謎を解く", solved),
      badge("compass", "旅の足跡", "10地点を踏破する", s.visited.length, 10),
      badge("paw", "小さな群れ", "捕獲済みの魔物を10種にする", s.caught.length, 10),
      badge("spark", "未知の血統", "合成限定の魔物を生み出す", hybrids),
      badge("bell", "最初の鐘", "領主を初めて倒す", bells),
      badge("bell", "三つの鐘", "領主を3体倒す", bells, 3),
      badge("compass", "霧を越えて", "40地点を踏破する", s.visited.length, 40),
      badge("book", "謎解きの達人", "封印を10か所解く", solved, 10),
      badge("crown", "灰鐘の夜明け", "領主をすべて倒す", bells, regions.length),
      badge("book", "魔物研究家", "捕獲済みの魔物を50種にする", s.caught.length, 50),
      badge("shield", "百戦錬磨", "野生戦に100回勝利する", wins, 100),
      badge("scroll", "眼鏡を割る者", "イオの依頼をすべて報告する", quests, regions.length, true),
      badge("star", "残響の導き", "残響の印をすべて集める", s.echo, echoes.length, true),
      badge("crown", "外神を退けし者", "千貌の外神を倒す", s.visited.includes(extra.start + 6), 1, true),
      badge("star", "暁天の産声", "暁天の星鯨を合成する", s.fused.includes(ultimateId), 1, true),
      badge("compass", "星わたりの旅人", "すべての地点を踏破する", s.visited.length, points.length, true),
      badge("book", "大図鑑完成", "図鑑の全127種を登録する", fullCatalogCount(s), fullCatalog.length, true),
    ];
  }

  function friend(id, rank = 0, prefix = 0) {
    const unit = { id, rank, prefix };
    unit.hp = maxHp(unit);
    return unit;
  }

  function newGame() {
    return {
      point: 0, visited: [0], gold: 300, stone: 6, potion: 3,
      friends: { 1: friend(1) }, party: [1], seen: [1], caught: [1], giftReceived: false, fused: [], candidate: null, echo: 0, battle: null,
      journey: regions.map(() => ({ wins: 0, caught: 0, quest: "new" })),
    };
  }

  // 公開済みの保存枠では、合成した証拠が残るのは限定種だけ。
  function upgradeSave(s) {
    if (!s?.friends || !Array.isArray(s.seen)) return;
    if (!Object.hasOwn(s, "fused")) {
      s.fused = s.seen.filter(id => species(id)?.exclusive);
      s.candidate = null;
      s.echo = 0;
      for (const unit of Object.values(s.friends)) {
        if (unit && typeof unit === "object") unit.prefix = 0;
      }
      if (s.battle?.foe && typeof s.battle.foe === "object") {
        s.battle.foe.prefix = 0;
        s.battle.escapeAt = null;
        if (s.battle.action?.move === "soft") s.battle.action = null;
      }
    }
    if (!Array.isArray(s.fused)) return;
    const oldMaxHp = unit => {
      const increase = unit?.id === sinkingBirdId ? -3 : unit?.id === tideWhaleId ? 2 : 0;
      if (!increase || !Number.isSafeInteger(unit.rank) || unit.rank < 0 ||
          unit.rank >= ranks.length || !prefix(unit)) return null;
      return Math.round((baseHp(unit) - 8 * increase) * (100 + prefix(unit).hp) / 100);
    };
    const oldCandidateMax = oldMaxHp(s.candidate);
    if (oldCandidateMax !== null && s.candidate.hp === oldCandidateMax) {
      s.candidate.hp = maxHp(s.candidate);
    }
    const bird = s.friends[sinkingBirdId];
    if (bird && Number.isSafeInteger(bird.hp) && oldMaxHp(bird) !== null && bird.hp > maxHp(bird)) {
      bird.hp = maxHp(bird);
    }
    const beforeCatchHistory = !Object.hasOwn(s, "caught");
    if (beforeCatchHistory) {
      const parents = recipes.filter(r => s.fused.includes(r.child)).flatMap(r => r.parents);
      const owned = new Set([1, ...Object.keys(s.friends).map(Number), ...parents]);
      s.caught = [...owned].filter(id => s.seen.includes(id) && wildSpecies(id) && !s.fused.includes(id));
    }
    if (Array.isArray(s.caught)) s.caught = s.caught.filter(id => wildSpecies(id));
    if (!Object.hasOwn(s, "giftReceived")) s.giftReceived = s.seen.includes(giftId);
    const b = s.battle;
    if (b && typeof b === "object") {
      if (b.phase && b.foe?.id === wildDragonId && points[b.point]?.area === regions.length - 1 &&
          points[b.point]?.node === 6) {
        b.foe.id = finalBossId;
        if (!s.seen.includes(finalBossId)) s.seen.push(finalBossId);
      }
      // 旧版の領主戦と、２形態だった裏海の領主戦は残りHPの割合を引き継ぐ。
      const twoPhaseSquid = b.foe?.id === extra.boss && b.total === [1300, 1500][b.phase - 1];
      const phase = b.phase && areas[points[b.point]?.area]?.phases[b.phase - 1];
      if (b.phase === 0 && b.foe?.id === sinkingBirdId && b.total === oldMaxHp(b.foe) &&
          Number.isSafeInteger(b.foe.hp) && b.foe.hp > 0 && b.foe.hp <= b.total) {
        const total = maxHp(b.foe);
        b.foe.hp = Math.max(1, Math.round(total * b.foe.hp / b.total));
        b.total = total;
      }
      if ((beforeCatchHistory || twoPhaseSquid) && phase && Number.isSafeInteger(b.total) &&
          Number.isSafeInteger(b.foe?.hp) && b.foe.hp > 0 && b.foe.hp <= b.total) {
        b.foe.hp = Math.max(1, Math.round(phase.hp * b.foe.hp / b.total));
        if (Number.isSafeInteger(b.burnDamage) && b.burnDamage <= Math.ceil(b.total * .1)) {
          b.burnDamage = Math.min(b.burnDamage, Math.ceil(phase.hp * .1));
        }
        b.total = phase.hp;
      }
      if (!Object.hasOwn(b, "chargingArt")) b.chargingArt = null;
      if (!Object.hasOwn(b, "burnDamage")) b.burnDamage = b.burn ? Math.ceil(b.total * .1) : 0;
      if (!Object.hasOwn(b, "partyOrder") && Array.isArray(s.party)) b.partyOrder = [...s.party];
      if (!Object.hasOwn(b, "catchFailures")) b.catchFailures = 0;
    }
  }

  function canResume(s, debug = false) {
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const validUnit = u => u && count(u.id) && species(u.id) && count(u.rank) && u.rank < ranks.length &&
      count(u.prefix) && prefix(u) && count(u.hp);
    if (!s || ![s.point, s.gold, s.stone, s.potion].every(count) ||
        !Array.isArray(s.visited) || s.visited[0] !== 0 || !s.visited.includes(s.point)) return false;
    if (Object.hasOwn(s, "debugInvincible") && (!debug || typeof s.debugInvincible !== "boolean")) return false;
    if (!count(s.echo) || s.echo > echoes.length || (s.echo && !s.visited.includes(finalCastle)) ||
        !echoes.slice(0, s.echo).every(id => s.visited.includes(id))) return false;
    const reached = new Set();
    for (const id of s.visited) {
      if (!count(id) || !points[id] || !world(s)[points[id].area] || reached.has(id) ||
          (id !== 0 && !adjacent(id, n => reached.has(n)))) return false;
      reached.add(id);
    }
    if (!Array.isArray(s.journey) || s.journey.length !== regions.length ||
        !s.journey.every((c, i) => c && count(c.wins) && count(c.caught) && c.caught <= c.wins &&
          ["new", "active", "done"].includes(c.quest) &&
          (c.quest !== "done" || c[regions[i].quest.stat] >= regions[i].quest.count))) return false;
    // デバッグの個別追加では、合成限定種のために領域や依頼を進めない。
    if (!Array.isArray(s.seen) || !s.seen.every(id => count(id) && species(id) &&
        (world(s)[species(id).area] || (debug && species(id).exclusive))) ||
        !Array.isArray(s.caught) || new Set(s.caught).size !== s.caught.length || !s.caught.every(id => s.seen.includes(id) && wildSpecies(id)) ||
        !Array.isArray(s.fused) || !s.fused.every(id => s.seen.includes(id) && recipes.some(r => r.child === id)) ||
        !s.friends || Array.isArray(s.friends) || !Object.entries(s.friends).every(([key, u]) =>
          validUnit(u) && String(u.id) === key && s.seen.includes(u.id) && u.hp <= maxHp(u)) ||
        !Array.isArray(s.party) || s.party.length > 3 || new Set(s.party).size !== s.party.length ||
        !s.party.every(id => s.friends[id]?.id === id) || !lead(s)?.hp) return false;
    const ultimate = s.fused.includes(ultimateId);
    if (s.giftReceived !== s.seen.includes(giftId) || (s.giftReceived && !allQuestsDone(s)) ||
        (!ultimate && !!s.friends[giftId] !== s.giftReceived) ||
        (ultimate && !debug && (!s.giftReceived || s.friends[giftId])) ||
        ultimate !== s.seen.includes(ultimateId) || ultimate !== !!s.friends[ultimateId]) return false;
    const b = s.battle;
    if (s.candidate !== null && (b || !validUnit(s.candidate) || !s.friends[s.candidate.id] ||
        [giftId, ultimateId].includes(s.candidate.id) ||
        s.candidate.hp !== maxHp(s.candidate))) return false;
    if (b === null) return true;
    if (!b || !Array.isArray(b.partyOrder) || b.partyOrder.length !== s.party.length ||
        new Set(b.partyOrder).size !== s.party.length || !b.partyOrder.every(id => s.party.includes(id)) ||
        !count(b.point) || !reachable(s, b.point) || !validUnit(b.foe) || !s.seen.includes(b.foe.id) ||
        !b.foe.hp || !count(b.total) || b.foe.hp > b.total || !count(b.phase) || !count(b.swings) ||
        !count(b.catchFailures) || b.catchFailures > 10 ||
        !count(b.time) || !count(b.hitAt) || b.hitAt <= b.time || !count(b.recover) ||
        ![null, "ward", "frost"].includes(b.shield) || ![null, "miss", "guard", "parry", "dodge"].includes(b.defense) ||
        !count(b.charge) || b.charge > 2 || (b.chargingArt !== null && (b.charge !== 1 || !Object.hasOwn(arts, b.chargingArt))) ||
        typeof b.marked !== "boolean" || !count(b.burnDamage) || b.burnDamage > Math.ceil(b.total * .1) ||
        !count(b.burn) || b.burn > 3 || !b.ready || typeof b.ready !== "object" || Array.isArray(b.ready) ||
        !Object.entries(b.ready).every(([key, end]) => (Object.hasOwn(arts, key) || Object.hasOwn(utilityCooldowns, key)) && count(end)) ||
        (b.escapeAt !== null && (b.phase || b.action || !count(b.escapeAt) || b.escapeAt <= b.time ||
          b.escapeAt > b.time + escapeDelay))) return false;
    const a = b.action;
    if (a !== null && (!a || !knownMove(s, a.move) || !count(a.start) || a.start > b.time ||
        !Array.isArray(a.grades) || a.grades.length >= arts[a.move].beats.length ||
        !a.grades.every(grade => count(grade) && grade <= 3) || typeof a.boosted !== "boolean" ||
        !(a.heldAt === null || (count(a.heldAt) && a.heldAt >= a.start && a.heldAt <= b.time)))) return false;
    const { area, node } = here(s);
    if (node === 6) {
      return !reached.has(b.point) && b.foe.id === areas[area].boss && b.foe.rank === 0 && b.foe.prefix === 0 &&
        b.phase > 0 && b.phase <= areas[area].phases.length && b.total === areas[area].phases[b.phase - 1].hp;
    }
    const table = areas[area].encounters[node];
    return b.phase === 0 && !!table && (table.some(entry => entry.id === b.foe.id) ||
      (area === regions.length && [5, 12].includes(node) && b.foe.id === extra.boss)) && b.total === maxHp(b.foe);
  }

  function adjacent(id, test) {
    return paths.some(([a, b]) => (a === id && test(b)) || (b === id && test(a)));
  }

  // 領域をまたぐ唯一の道は、領主のいる地点から次の町へ続く。
  function reachable(state, id) {
    return !!points[id] && !!world(state)[points[id].area] &&
      (state.visited.includes(id) || adjacent(id, n => state.visited.includes(n)));
  }

  function arrive(state, id) {
    state.point = id;
    if (!state.visited.includes(id)) state.visited.push(id);
    if (!state.visited.includes(finalCastle) || extraOpen(state)) return;
    const step = echoes.indexOf(id);
    if (step !== -1 && step !== state.echo - 1) state.echo = step === state.echo ? step + 1 : step === 0 ? 1 : 0;
  }

  function solvedSudoku(area, cells) {
    const { size, boxRows, boxCols, clues } = areas[area].sudoku;
    if (!Array.isArray(cells) || cells.length !== size * size) return false;
    for (let r = 0; r < size; r++) {
      const row = new Set(), column = new Set(), box = new Set();
      for (let c = 0; c < size; c++) {
        const i = r * size + c, n = cells[i];
        if (!Number.isInteger(n) || n < 1 || n > size || (clues[i] !== "0" && n !== Number(clues[i]))) return false;
        row.add(n);
        column.add(cells[c * size + r]);
        const top = Math.floor(r / boxRows) * boxRows, left = (r % boxRows) * boxCols;
        box.add(cells[(top + Math.floor(c / boxCols)) * size + left + c % boxCols]);
      }
      if (row.size !== size || column.size !== size || box.size !== size) return false;
    }
    return true;
  }

  function unseal(state, id, taps) {
    if (state.battle || state.candidate || !reachable(state, id) || state.visited.includes(id)) return false;
    const { area, node } = points[id];
    if (!seals[node] || !Array.isArray(taps)) return false;
    const { order } = areas[area];
    const solved = node === 9 ? taps.every(i => Number.isInteger(i) && i >= 0 && i < order.length) &&
      taps.map(i => runes[i]).join("") === order : solvedSudoku(area, taps);
    if (!solved) return false;
    arrive(state, id);
    state.stone += 2;
    return true;
  }

  function encounter(table, roll) {
    if (roll < 0 || roll >= 1) throw new RangeError("遭遇抽選値は 0 以上 1 未満です");
    let pick = roll * table.reduce((sum, entry) => sum + entry.weight, 0);
    for (const entry of table) {
      if (pick < entry.weight) return entry.id;
      pick -= entry.weight;
    }
    throw new Error("出現テーブルに有効な重みがありません");
  }

  function rest(state) {
    for (const unit of Object.values(state.friends)) unit.hp = maxHp(unit);
  }

  function boss(area, phase) {
    const unit = friend(areas[area].boss);
    unit.hp = areas[area].phases[phase - 1].hp;
    return unit;
  }

  function wild(area, node, roll, rankRoll, prefixRoll) {
    const id = encounter(areas[area].encounters[node], roll);
    const hunt = huntingGrounds.includes(node);
    const rare = rankRoll >= (hunt ? 0.8 : 0.97);
    const legendary = rankRoll >= (hunt ? 0.95 : 0.998);
    return friend(id, legendary ? 2 : rare ? 1 : 0, encounter(prefixPool, prefixRoll));
  }

  // 予兆と判定は同じ攻撃表を見る。再開時も形態と着弾済みの回数で次の一撃が決まる。
  const slash = { mode: "dodge" }, sweep = { mode: "dodge" }, tracking = { mode: "guard" };
  const heavySlash = { ...slash, heavy: true };
  const rising = { ...sweep, up: true };
  const combo = (...attacks) => attacks.map((attack, i) => ({ ...attack, step: i + 1, hits: attacks.length }));
  const pair = combo(sweep, sweep);
  const flurry = combo(sweep, tracking, rising);
  const patterns = [
    [slash],
    [slash, sweep, heavySlash],
    [...pair, heavySlash, tracking],
    [tracking, ...pair, { ...rising, heavy: true }, slash],
    [...flurry, { ...tracking, heavy: true }, sweep],
    [...pair, { ...rising, heavy: true }, ...flurry, tracking],
    [...flurry, { ...tracking, heavy: true }, ...pair, { ...sweep, heavy: true }],
    [...combo(sweep, rising, tracking, sweep), { ...tracking, heavy: true }, ...pair],
  ];
  function incoming(b) {
    const index = points[b.point].area + Math.max(0, b.phase - 1);
    const pattern = patterns[index];
    return pattern[b.swings % pattern.length];
  }

  function interval(b) {
    if (!b.swings) return 5600;
    const attack = incoming(b);
    const area = points[b.point].area;
    if (attack.step > 1) return 1450 - area * 100 - Math.max(0, b.phase - 1) * 60;
    return b.phase ? 4500 - b.phase * 200 : 4800;
  }

  function battle(foe, point, phase, partyOrder) {
    const b = {
      point, phase, foe, total: foe.hp, swings: 0, catchFailures: 0, time: 0, recover: 0, action: null, defense: null, escapeAt: null,
      charge: 0, chargingArt: null, ready: {}, marked: false, shield: null, burn: 0, burnDamage: 0, partyOrder: [...partyOrder],
    };
    b.hitAt = interval(b);
    return b;
  }

  function visit(state, id, roll = Math.random(), rankRoll = Math.random(), prefixRoll = Math.random()) {
    if (state.battle || state.candidate || !reachable(state, id)) return false;
    const { area, node } = points[id];
    const first = !state.visited.includes(id);
    if (seals[node] && first) return false;
    if (node === 0 || node === 3 || seals[node] || (node === 6 && !first)) {
      arrive(state, id);
      if (node === 3) {
        rest(state);
        if (first) state.stone += 2;
      }
    } else {
      const phase = node === 6 ? 1 : 0;
      const foe = phase ? boss(area, phase) : wild(area, node, roll, rankRoll, prefixRoll);
      if (!state.seen.includes(foe.id)) state.seen.push(foe.id);
      state.battle = battle(foe, id, phase, state.party);
    }
    return true;
  }

  function buy(state, item) {
    if (!inTown(state) || !Object.hasOwn(items, item) || state.gold < items[item].price ||
        (item === "potion" && state.potion >= potionLimit(state))) return false;
    state.gold -= items[item].price;
    state[item]++;
    return true;
  }

  function quest(state) {
    if (!inTown(state) || !progress(state)) return false;
    const chapter = progress(state);
    const { count, stat } = regions[here(state).area].quest;
    if (chapter.quest === "new") {
      chapter.quest = "active";
    } else if (chapter.quest === "active" && chapter[stat] >= count) {
      chapter.quest = "done";
      state.gold += 150;
      state.stone += 3;
      if (allQuestsDone(state)) claimGift(state);
    } else {
      return false;
    }

    return true;
  }

  function claimGift(state) {
    if (!inTown(state) || !allQuestsDone(state) || state.giftReceived || state.seen.includes(giftId)) return false;
    state.giftReceived = true;
    join(state, friend(giftId));
    return true;
  }

  function setLead(state, id) {
    const { party, friends, battle } = state;
    if (state.candidate || !friends[id]?.hp || id === party[0] || (battle && (battle.action || !party.includes(id)))) return false;
    const index = party.indexOf(id);
    if (index !== -1) party[index] = party[0];
    party[0] = id;
    return true;
  }

  function swapParty(state, first, second) {
    const { party, friends } = state;
    if (state.battle || state.candidate || first === second || !friends[first] || !friends[second]) return false;
    const a = party.indexOf(first), b = party.indexOf(second);
    if (a < 0 && b < 0) return false;
    if ((a === 0 && !friends[second].hp) || (b === 0 && !friends[first].hp)) return false;
    if (a >= 0) party[a] = second;
    if (b >= 0) party[b] = first;
    return true;
  }

  function addParty(state, id) {
    if (state.battle || state.candidate || !state.friends[id] || state.party.includes(id) || state.party.length >= 3) return false;
    state.party.push(id);
    return true;
  }

  function heal(state, id) {
    const unit = state.friends[id];
    if (!unit || !state.potion || unit.hp === maxHp(unit)) return false;
    state.potion--;
    unit.hp = maxHp(unit);
    return true;
  }

  function join(state, unit) {
    const { id } = unit;
    if (!state.seen.includes(id)) state.seen.push(id);
    if (state.friends[id]) {
      state.candidate = unit;
    } else {
      if (!state.party.includes(id) && state.party.length < 3) state.party.push(id);
      state.friends[id] = unit;
    }
  }

  function choose(state, choice) {
    if (!state.candidate || !["old", "new"].includes(choice)) return false;
    if (choice === "new") state.friends[state.candidate.id] = state.candidate;
    state.candidate = null;
    return true;
  }

  function reforge(state, id, roll = Math.random()) {
    const unit = state.friends[id];
    if (!inTown(state) || !unit || state.gold < reforgeCost) return false;
    const health = ratio(unit);
    unit.prefix = encounter(prefixPool, roll);
    unit.hp = health ? Math.max(1, Math.round(health * maxHp(unit))) : 0;
    state.gold -= reforgeCost;
    return true;
  }

  function fuse(state, id, roll = Math.random()) {
    const recipe = recipes.find(r => r.child === id);
    if (!inTown(state) || !recipe || (id === ultimateId && state.friends[id]) ||
        !recipe.parents.every(parent => state.friends[parent])) return false;
    const child = friend(id, 0, encounter(prefixPool, roll));
    // 先頭を素材にしても、子がその枠を継ぐ。親が２体とも出撃中なら１枠にまとめる。
    state.party = [...new Set(state.party.map(p => recipe.parents.includes(p) ? id : p))];
    for (const parent of recipe.parents) delete state.friends[parent];
    if (!state.fused.includes(id)) state.fused.push(id);
    join(state, child);
    if (!lead(state).hp) lead(state).hp = maxHp(lead(state));
    // 親の枠が一つにまとまったら、空き枠に控えを入れる。
    for (const unit of Object.values(state.friends)) {
      if (state.party.length === 3) break;
      if (!state.party.includes(unit.id)) state.party.push(unit.id);
    }
    return true;
  }

  function victory(state, caught) {
    const { phase, point, foe } = state.battle;
    const { id, rank } = foe;
    const gold = Math.round((phase ? 200 : (40 + here(state).area * 10) * (1 + rank)) * 1.5);
    const name = phase ? species(id).name : nameOf(foe);
    const chapter = progress(state);
    state.battle = null;
    arrive(state, point);
    state.gold += gold;
    if (phase) {
      rest(state);
      return { event: "clear", text: `${name}を退けた。　+${gold} G` };
    }

    if (chapter) chapter.wins++;
    const label = rank ? `${ranks[rank]}・${name}` : name;
    let text = `${label}を討伐。`;
    if (caught) {
      if (chapter) chapter.caught++;
      if (!state.caught.includes(id)) state.caught.push(id);
      join(state, friend(id, rank, foe.prefix));
      text = state.candidate ? `${label}を捕獲。残す仲間を選ぼう。` : `${label}が仲間になった。`;
    }
    return { event: caught ? "caught" : "win", text: `${text}　+${gold} G` };
  }

  function catchRate(battle) {
    const hp = battle.foe.hp / battle.total;
    if (battle.phase || hp > 0.5) return 0;
    const chance = 75 - strength(battle.foe) * 2.2 - battle.foe.rank * 8;
    return Math.min(100, Math.max(3, Math.round(chance * (1 - hp * 1.35))) + (battle.catchFailures ?? 0) * 10);
  }

  // 戦闘時計は表示中だけ進める。すべての予兆・入力・再使用判定は同じミリ秒基準。
  const timing = { perfect: 85, good: 155, late: 225, hold: 500, warning: 1450, guard: 450, parry: 140 };
  const utilityCooldowns = { catch: 3200, potion: 7200, swap: 3600 };
  const escapeDelay = 3000;
  const grades = ["MISS", "かすり", "GOOD", "PERFECT"];
  const remaining = b => b.hitAt - b.time;
  const guardWindow = b => Math.max(240, timing.guard - points[b.point].area * 35 - Math.max(0, b.phase - 1) * 20);
  const windingUp = b => remaining(b) <= timing.warning;
  const canDefend = b => windingUp(b) && !b.action && !b.defense && b.shield !== "frost";
  const charged = b => b.phase > 0 && (incoming(b).heavy || b.swings % 3 === 2);
  const direction = b => incoming(b).up ? "up" : (b.foe.id + b.phase + b.swings) % 2 ? "left" : "right";
  const cooldown = (b, move) => Math.max(0, (b.ready[move] || 0) - b.time);
  const gap = s => strength(s.battle.foe, s.battle.phase) - strength(lead(s));
  const escapeRate = s => Math.min(100, 65 + Math.max(0, -gap(s)) * 18);
  const blocked = text => ({ event: "blocked", text });

  function knownMove(state, move) {
    return move === "attack" || (move === "burst" && state.battle.phase > 0) || artsOf(lead(state).id).includes(move);
  }

  function unavailable(state, move) {
    const b = state.battle;
    if (!b) return "戦闘中ではない。";
    if (move === "guard") return canDefend(b) && incoming(b).mode !== "dodge" ? "" : "今は防御できない。";
    if (b.action) return "技の発動中。";
    if (move === "flee") return b.phase ? "領主戦では撤退できない。" : "";
    if (b.escapeAt !== null) return "撤退準備中。防御・回避か撤退取消ができる。";
    if (windingUp(b)) return "敵の攻撃に備えよう。";
    if (b.recover > b.time) return "次の行動を準備中。";
    if (cooldown(b, move)) return "まだ再使用できない。";
    const hero = lead(state);
    if (move === "catch") {
      if (b.phase) return "領主は捕獲できない。";
      if (!state.stone) return "星の石がない。町のショップで買おう。";
      return catchRate(b) ? "" : "相手の体力を半分以下にしよう。";
    }
    if (move === "swap") return state.party.slice(1).some(id => state.friends[id].hp) ? "" : "交代できる仲間がいない。";
    if (move === "potion" && !state.potion) return "霊薬がない。";
    if ((move === "potion" || move === "prayer") && hero.hp === maxHp(hero)) return "体力は満タンだ。";
    if (move === "potion") return "";
    if (!knownMove(state, move)) return "今はその技を使えない。";
    if (move === "burst" && b.charge < 2) return "星の力が足りない。";
    // 敵の時計を巻き戻さず、最後の拍の後にも回避の準備時間を確保する。
    if (remaining(b) < arts[move].beats.at(-1) + timing.late + 750) return "次の隙を待とう。";
    return "";
  }

  function act(state, move, target, roll = Math.random()) {
    const reason = unavailable(state, move);
    if (reason) return blocked(reason);
    const b = state.battle;
    if (move === "guard") return react(state, "guard");
    if (move === "flee") {
      if (b.escapeAt !== null) {
        b.escapeAt = null;
        return { event: "cancel", text: "撤退を取り消した。" };
      }
      b.escapeAt = b.time + escapeDelay;
      return { event: "escape", text: "撤退準備中。攻撃に備えよう！" };
    }
    let text;
    if (move === "catch") {
      state.stone--;
      if (roll * 100 < catchRate(b)) return victory(state, true);
      b.catchFailures = Math.min(10, b.catchFailures + 1);
      text = "星の石から抜け出した！";
    } else if (move === "potion") {
      heal(state, lead(state).id);
      text = "霊薬で回復";
    } else if (move === "swap") {
      if (!setLead(state, target)) return blocked("その仲間には交代できない。");
      text = `${nameOf(lead(state))}に交代`;
    } else {
      b.action = { move, start: b.time, grades: [], heldAt: null, boosted: b.marked && !!arts[move].power };
      if (b.action.boosted) b.marked = false;
      if (move === "burst") b.charge = 0;
      return { event: "start", move, text: arts[move].name };
    }
    b.ready[move] = b.time + utilityCooldowns[move];
    b.recover = b.time + 650;
    return { event: "command", move, text };
  }

  function beat(state, grade) {
    const b = state.battle, hero = lead(state);
    const { move, boosted, grades: hits } = b.action;
    const art = arts[move];
    hits.push(grade);
    const quality = [0, 0.45, 1, 1.2][grade];
    const power = art.power + (move === "rage" ? 1 - ratio(hero) : 0);
    const disadvantage = Math.max(0, gap(state));
    const base = (20 + strength(hero) * 2.2) * damageScale(hero, b.foe) * 0.62 ** disadvantage;
    const damage = Math.min(b.foe.hp, grade && power ? Math.max(1, Math.round(base * power * (boosted ? 2 : 1) * quality / art.beats.length)) : 0);
    b.foe.hp -= damage;
    const healing = move === "drain" ? Math.ceil(damage / 2) : move === "prayer" ? Math.ceil(maxHp(hero) * quality / 2) : 0;
    const healed = Math.min(healing, maxHp(hero) - hero.hp);
    hero.hp += healed;
    if (grade) {
      if (move === "mark") b.marked = true;
      if (move === "flame") {
        b.burn = 3;
        b.burnDamage = Math.ceil(Math.min(b.total * .1, base * quality * .4));
      }
      if (move === "frost" || move === "ward") b.shield = move;
    }
    const hit = { move, grade, damage, healed };
    if (!b.foe.hp) {
      const { area } = here(state);
      if (b.phase && b.phase < areas[area].phases.length) {
        const phase = b.phase + 1;
        state.battle = battle(boss(area, phase), b.point, phase, b.partyOrder);
        state.battle.time = b.time;
        state.battle.hitAt += b.time;
        state.battle.ready = { ...b.ready, [move]: b.time + art.cooldown };
        return { ...hit, event: "phase", text: `${species(b.foe.id).name}が第${phase}形態に姿を変えた。` };
      }
      return { ...hit, ...victory(state, false) };
    }
    if (hits.length === art.beats.length) {
      b.ready[move] = b.time + art.cooldown;
      if (b.phase && move !== "burst" && hits.some(Boolean) && b.charge < 2 && b.chargingArt !== move) {
        b.charge++;
        b.chargingArt = b.charge === 1 ? move : null;
      }
      b.action = null;
      b.recover = b.time + 400;
    }
    const amount = `${damage ? ` −${damage}` : ""}${healed ? ` HP＋${healed}` : ""}`;
    return { ...hit, event: "beat", text: `${grades[grade]}　${art.name}${amount}` };
  }

  function react(state, input) {
    const b = state.battle;
    if (!b) return blocked("戦闘中ではない。");
    const a = b.action;
    if (a) {
      const { kind, beats } = arts[a.move];
      if (kind === "hold" && input === "hold" && a.heldAt === null) {
        a.heldAt = b.time;
        return { event: "hold", text: "金の輪で離す！" };
      }
      const correct = kind === "hold" ? input === "release" && a.heldAt !== null && b.time - a.heldAt >= timing.hold :
        input === kind;
      const error = Math.abs(b.time - a.start - beats[a.grades.length]);
      return beat(state, !correct || error > timing.late ? 0 : error <= timing.perfect ? 3 : error <= timing.good ? 2 : 1);
    }
    const left = remaining(b);
    if (!canDefend(b) || !["left", "right", "up", "guard"].includes(input)) return blocked("今は防御できない。");
    const mode = incoming(b).mode;
    let error;
    if (left > guardWindow(b)) error = "早すぎる！";
    else if (input === "guard" && mode === "dodge") error = "防御不能！";
    else if (input !== "guard" && mode === "guard") error = "回避不能！";
    else if (input !== "guard" && input !== direction(b)) error = "方向が違う！";
    if (error) {
      b.defense = "miss";
      return { event: "defense", text: error };
    }
    b.defense = input !== "guard" ? "dodge" : left <= timing.parry ? "parry" : "guard";
    const text = { dodge: "回避！", guard: "防御！", parry: "ジャスト防御！" }[b.defense];
    return { event: "defense", text, defense: b.defense };
  }

  function enemyHit(state) {
    const b = state.battle, hero = lead(state);
    const diff = gap(state);
    const fraction = diff >= 2 ? 1 : diff === 1 ? 0.5 : diff === 0 ? 0.35 : diff === -1 ? 0.28 : 0.2;
    const frozen = b.shield === "frost";
    const avoided = frozen || b.defense === "dodge" || b.defense === "parry";
    const factor = (charged(b) ? 1.7 : 1) * (b.shield === "ward" ? 0.5 : 1) * (b.defense === "guard" ? 0.25 : 1);
    const direct = diff >= 2 ? maxHp(hero) : baseHp(hero) * fraction * damageScale(b.foe, hero);
    const damage = avoided || state.debugInvincible ? 0 : Math.min(hero.hp, Math.ceil(direct * factor));
    hero.hp -= damage;
    let text = avoided ? (frozen ? "霜縛で攻撃を封じた。" : "攻撃をしのいだ！") :
      state.debugInvincible ? "無敵！" : `被ダメージ ${damage}`;
    if (b.burn) {
      const burn = Math.min(b.foe.hp - 1, b.burnDamage);
      b.foe.hp -= burn;
      b.burn--;
      if (burn) text += `　燃焼 ${burn}`;
    }
    b.swings++;
    b.hitAt = b.time + interval(b);
    b.shield = b.defense = null;
    if (!hero.hp) {
      const next = state.party.find(id => state.friends[id].hp);
      if (!next) {
        const town = areas[here(state).area].start;
        state.party = [...b.partyOrder];
        state.battle = null;
        arrive(state, town);
        rest(state);
        return { event: "lost", damage, defeated: hero.id, text: "霧の中で意識が遠のいた……。町で目覚め、仲間の体力が戻った。" };
      }
      setLead(state, next);
      text = `${species(hero.id).name}が倒れた！　${species(next).name}に交代。`;
    }
    return { event: "enemy", frozen, damage, text };
  }

  // 入力のない拍と敵の着弾も、描画フレームをまたいで時刻順に解決する。
  function advance(state, ms, escapeRoll) {
    if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError("経過時間は非負の整数ミリ秒です");
    const b = state.battle;
    if (!b) return [];
    const end = b.time + ms;
    const events = [];
    while (state.battle === b) {
      const a = b.action;
      const missAt = a ? a.start + arts[a.move].beats[a.grades.length] + timing.late + 1 : Infinity;
      const next = Math.min(missAt, b.hitAt, b.escapeAt ?? Infinity);
      if (next > end) {
        b.time = end;
        break;
      }
      b.time = next;
      // 同時なら敵の着弾を先に解決し、全滅したら撤退判定は行わない。
      if (next === b.hitAt) events.push(enemyHit(state));
      else if (next === missAt) events.push(beat(state, 0));
      else {
        b.escapeAt = null;
        if ((escapeRoll ?? Math.random()) * 100 < escapeRate(state)) {
          if (state.visited.includes(b.point)) arrive(state, b.point);
          state.battle = null;
          events.push({ event: "flee", text: "霧に紛れて退いた。" });
        } else {
          events.push({ event: "trapped", text: "回り込まれた！ 撤退失敗。" });
        }
      }
    }
    return events;
  }

  return {
    regions, areas, world, extraOpen, finalCastle, echoes, points, paths, here, musicScene, progress, reachable, visit, seals, runes, solvedSudoku, unseal, encounter,
    monsters, species, catalog, catalogCount, ranks, strength, maxHp, ratio, lead, setLead, swapParty, addParty, recipes, fuse, choose, prefixes, prefix, nameOf, reforge, reforgeCost,
    newGame, upgradeSave, canResume, achievements, items, buy, potionLimit, rest, quest, allQuestsDone, claimGift, giftId, ultimateId, heal, escapeDelay, escapeRate,
    arts, artsOf, timing, grades, interval, remaining, incoming, windingUp, guardWindow, canDefend, direction, cooldown, gap, unavailable,
    act, react, advance, catchRate, charged, uncaughtAt,
  };
})();

if (typeof module !== "undefined") module.exports = Game;
