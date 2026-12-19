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
      candles: 0b010,
      species: [
        "灰牙狼 墓守の影 骨兜の蟲 弔鐘の鹿 瞑目の梟",
        "苔むす巨躯 棘耳の獣 葬羽の蛾 鎖蜘蛛 人喰い蓮",
        "炭尾の蜥蜴 朽ちた番人 夜告鳥 墓所の翼 角熊",
        "澱み蛇 吊り灯の霊 石棺亀 枯れ鱗 埋葬竜",
      ],
      boss: 4,
      villagers: [
        ["鐘守ロウ", "聖堂を守る鹿の角に、最初の鐘が絡んでいる。", "五つの鐘が戻り、霜の碑に星が映ったら、ここの三燭の祠にもう一度触れてくれ。地図にない道が開く。"],
        ["灰衣の薬師", "魔物の体力を半分まで削り、星の石を掲げるんだ。", "同じ魔物でも二つ名で力が違う。捕まえたら、どちらを連れていくかよく見比べるんだよ。"],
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
      candles: 0b0101,
      species: [
        "獄炎狼 煤の巡礼 赤錆甲 焼角の鹿 紅眼の梟",
        "熔鉱の巨躯 灰耳の獣 火葬蛾 緋糸蜘蛛 煤の花",
        "炉の主 熔鉄の番人 焦羽烏 硫黄の翼 炎角熊",
        "煮え湯蛇 燻る灯霊 炉甲亀 熔岩鰭 緋晶竜",
      ],
      boss: 31,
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
      candles: 0b01110,
      species: [
        "白葬狼 凍える影 霜降り甲 氷樹の鹿 蒼氷の梟",
        "雪原の巨躯 霜耳の獣 白銀蛾 氷糸蜘蛛 冬眠花",
        "氷尾の蜥蜴 雪の番人 霜羽烏 吹雪の翼 霊峰熊",
        "白磁の大蛇 迷い灯 霧氷亀 逆氷鰭 白嶺竜",
      ],
      boss: 56,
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
      inscription: "石は最後。鐘と石の間には二つの印。月の直後が鐘、直前が星。翼は火より先に刻め。",
      order: "星月鐘翼火石",
      candles: 0b011001,
      species: [
        "紫電狼 宵の亡霊 月蝕甲 夢喰い鹿 影縫い梟",
        "黒曜の巨躯 幻耳の獣 夢渡り蛾 宵糸蜘蛛 魔睡蓮",
        "影這い 幽都の番人 眠り烏 蝕月の翼 闇角熊",
        "悪夢の蛇 紫紺の灯霊 幽冥亀 幻影鰭 月蝕竜",
      ],
      boss: 74,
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
      inscription: "鏡の中では、鐘の直前に星、直後に剣。鐘は中央。月の直後は翼、石の直後は火。翼は石より先。鏡の並びを逆から刻め。",
      order: "火石剣鐘星翼月",
      candles: 0b0011100,
      species: [
        "星喰狼 星屑の影 星鉄甲 天冠の鹿 虚ろな梟",
        "隕石の巨躯 星耳の獣 銀灰蛾 天糸蜘蛛 星喰花",
        "流星蜥蜴 王墓の番人 星葬烏 虚空の翼 星骸熊",
        "天蓋の蛇 星守の灯霊 星環亀 銀河鰭 無明の星竜",
      ],
      boss: 100,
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
    name: "EX・瞼の裏海",
    places: ["漂着の港", "塩の森", "満ちる丘", "忘れ潮の泉", "白鯨の背", "波間の塔", "天球の産室",
      "沈んだ礼拝所", "潮の祠", "渦の碑", "空白の海溝", "鰓の橋", "硝子の礁", "淵の星座"],
    inscription: "石、翼、月はこの順で連なる。月と冠の間には星だけ。剣の直前は冠、直後は火。鐘は火より後。この並びの先頭を最後に送って刻め。",
    order: "翼月星冠剣火鐘石",
    candles: 0b101010011,
    species: [
      "潮騒狼 泡の巡礼 真珠甲 海鳴り鹿 潮目の梟", "硝子巨躯 鰭耳の獣 海蛾 螺旋蜘蛛 深海蓮",
      "青燐蜥蜴 波の番人 沈み鳥 遠潮の翼 渦角熊", "外海の蛇 夢見る天球 深淵亀 海溝鰭 裏星竜",
    ],
    boss: 122,
    villagers: [
      ["渡し守", "ここは空の裏側。星が海に還るところだ。", "潮の祠では、灯りの縦と横を見な。斜めは動かない。"],
      ["眠らぬ船医", "天球は二度目を開く。その瞳に映る前に、仲間を揃えることだ。"],
    ],
    event: "水に触れた指の先で、小さな星がひとつ生まれた。",
    greeting: "朝を知った子よ。おまえの見た世界を、今度はわたしに夢見せて。",
    farewell: "裏海が凪いだ。遠く、あなたの町で朝の鐘が鳴っている。",
  };
  const areas = [...regions, extra];
  const points = [], paths = [], monsters = [];
  function addRegion(region, area) {
    region.start = points.length;
    const size = region === extra ? 9 : region.order.length;
    const layout = size === 9 ? "grid" : size === 5 || size === 7 ? "ring" : "line";
    region.lamps = { size, layout, limit: area + 2, goal: (1 << size) - 1 };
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
  // 本編図鑑の番号（合成限定 101〜105 を含む）は変えない。
  addRegion(extra, regions.length);
  addHybrid({ name: "星潮の鯨王", shape: 18, arts: ["frost", "prayer"], pair: [106, 111], child: 118, mate: 124 }, regions.length);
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
    { name: "伝説の", rarity: "rainbow", weight: 2, hp: 15, attack: 20, defense: 15 },
  ];
  const prefixPool = prefixes.map(({ weight }, id) => ({ id, weight }));
  const reforgeCost = 80;
  const prefix = unit => prefixes[unit.prefix];
  const nameOf = unit => prefix(unit).name + species(unit.id).name;
  const arts = {
    attack: { name: "攻撃", icon: "spark", power: 1, kind: "tap", beats: [850], cooldown: 1500 },
    burst: { name: "星蝕", icon: "star", power: 2.7, kind: "tap", beats: [750, 1130, 1510, 1890], cooldown: 6000 },
    fang: { name: "連続噛みつき", hint: "３連撃", power: 2.1, kind: "tap", beats: [800, 1320, 1840], cooldown: 5200 },
    drain: { name: "吸命", hint: "与ダメ半分回復", power: 1, kind: "hold", beats: [1350], cooldown: 5200 },
    frost: { name: "霜縛", hint: "次の攻撃を封じる", power: 0.75, kind: "left", beats: [1050], cooldown: 8200 },
    mark: { name: "呪印", hint: "次の技２倍", power: 0.6, kind: "tap", beats: [820, 1500], cooldown: 4800 },
    flame: { name: "鬼火", hint: "３回燃焼", power: 0.7, kind: "right", beats: [1150], cooldown: 7000 },
    ward: { name: "霊壁", icon: "shield", hint: "次の被害半減", power: 1, kind: "hold", beats: [1200], cooldown: 5300 },
    rage: { name: "逆鱗", hint: "低HPで強化", power: 1.2, kind: "hold", beats: [1580], cooldown: 5300 },
    prayer: { name: "月祷", icon: "moon", hint: "HP半分回復", power: 0, kind: "hold", beats: [1480], cooldown: 9000 },
  };
  const affinities = [
    ["fang", "drain"], ["mark", "frost"], ["ward", "rage"], ["prayer", "fang"], ["frost", "mark"],
    ["ward", "fang"], ["rage", "frost"], ["mark", "prayer"], ["drain", "mark"], ["drain", "flame"],
    ["flame", "rage"], ["ward", "flame"], ["mark", "fang"], ["drain", "frost"], ["rage", "fang"],
    ["frost", "ward"], ["prayer", "flame"], ["ward", "prayer"], ["frost", "flame"], ["rage", "prayer"],
  ];
  const species = id => monsters[id - 1];
  const artsOf = id => species(id).arts || affinities[species(id).shape];
  const strength = (unit, phase = 0) => phase ? (species(unit.id).area + 1) * 3 + (phase === 3 ? 1 : 0) :
    species(unit.id).power + unit.rank;
  const baseHp = unit => 60 + 8 * strength(unit) + unit.id % 5 * 2;
  const maxHp = unit => Math.round(baseHp(unit) * (100 + prefix(unit).hp) / 100);
  const damageScale = (attacker, target) => (100 + prefix(attacker).attack) * (100 - prefix(target).defense) / 10000;
  const ratio = unit => unit.hp / maxHp(unit);
  const here = state => points[state.battle?.point ?? state.point];
  const progress = state => state.journey[here(state).area];
  const lead = state => state.friends[state.party[0]];
  const inTown = state => !state.battle && !state.candidate && here(state).node === 0;
  const allQuestsDone = state => state.journey.every(c => c.quest === "done");
  const bossHpScales = area => areas[area] === extra ? [1.8, 2.3] : area === regions.length - 1 ? [1.25, 1.55, 1.9] : [1.8];

  function friend(id, rank = 0, prefix = 0) {
    const unit = { id, rank, prefix };
    unit.hp = maxHp(unit);
    return unit;
  }

  function newGame() {
    return {
      point: 0, visited: [0], gold: 300, stone: 6, potion: 3,
      friends: { 1: friend(1) }, party: [1], seen: [1], fused: [], candidate: null, echo: 0, battle: null,
      journey: regions.map(() => ({ wins: 0, caught: 0, quest: "new" })),
    };
  }

  // 公開済みの保存枠では、合成した証拠が残るのは限定種だけ。
  function upgradeSave(s) {
    if (!s?.friends || !Array.isArray(s.seen) || Object.hasOwn(s, "fused")) return;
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

  function canResume(s) {
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const validUnit = u => u && count(u.id) && species(u.id) && count(u.rank) && u.rank < ranks.length &&
      count(u.prefix) && prefix(u) && count(u.hp);
    if (!s || ![s.point, s.gold, s.stone, s.potion].every(count) ||
        !Array.isArray(s.visited) || s.visited[0] !== 0 || !s.visited.includes(s.point)) return false;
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
    if (!Array.isArray(s.seen) || !s.seen.every(id => count(id) && species(id) && world(s)[species(id).area]) ||
        !Array.isArray(s.fused) || !s.fused.every(id => s.seen.includes(id) && recipes.some(r => r.child === id)) ||
        !s.friends || Array.isArray(s.friends) || !Object.entries(s.friends).every(([key, u]) =>
          validUnit(u) && String(u.id) === key && s.seen.includes(u.id) && u.hp <= maxHp(u)) ||
        !Array.isArray(s.party) || s.party.length > 3 || new Set(s.party).size !== s.party.length ||
        !s.party.every(id => s.friends[id]?.id === id) || !lead(s)?.hp) return false;
    const b = s.battle;
    if (s.candidate !== null && (b || !validUnit(s.candidate) || !s.friends[s.candidate.id] ||
        s.candidate.hp !== maxHp(s.candidate))) return false;
    if (b === null) return true;
    if (!b || !count(b.point) || !reachable(s, b.point) || !validUnit(b.foe) || !s.seen.includes(b.foe.id) ||
        !b.foe.hp || !count(b.total) || b.foe.hp > b.total || !count(b.phase) || !count(b.swings) ||
        !count(b.time) || !count(b.hitAt) || b.hitAt <= b.time || !count(b.recover) ||
        ![null, "ward", "frost"].includes(b.shield) || ![null, "miss", "guard", "parry", "dodge"].includes(b.defense) ||
        !count(b.charge) || b.charge > 2 || typeof b.marked !== "boolean" ||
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
        b.phase > 0 && b.phase <= bossHpScales(area).length && b.total === boss(area, b.phase).hp;
    }
    const table = areas[area].encounters[node];
    return b.phase === 0 && !!table && table.some(entry => entry.id === b.foe.id) && b.total === maxHp(b.foe);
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
    if (step !== -1) state.echo = step === state.echo ? step + 1 : step === 0 ? 1 : 0;
  }

  function candles(area, taps) {
    const { size, layout } = areas[area].lamps;
    let lights = areas[area].candles;
    for (const i of taps) {
      for (let j = 0; j < size; j++) {
        const distance = layout === "grid" ?
          Math.abs(i % 3 - j % 3) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) : Math.abs(i - j);
        if (distance <= 1 || (layout === "ring" && distance === size - 1)) lights ^= 1 << j;
      }
    }
    return lights;
  }

  function unseal(state, id, taps) {
    if (state.battle || state.candidate || !reachable(state, id) || state.visited.includes(id)) return false;
    const { area, node } = points[id];
    if (!seals[node] || !Array.isArray(taps)) return false;
    const { lamps, order } = areas[area];
    const size = node === 9 ? order.length : lamps.size;
    if (!taps.every(i => Number.isInteger(i) && i >= 0 && i < size)) return false;
    const solved = node === 9 ? taps.map(i => runes[i]).join("") === order :
      taps.length <= lamps.limit && candles(area, taps) === lamps.goal;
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
    unit.hp = Math.round((64 + strength(unit, phase) * 8) * bossHpScales(area)[phase - 1]);
    return unit;
  }

  function wild(area, node, roll, rankRoll, prefixRoll) {
    const id = encounter(areas[area].encounters[node], roll);
    const hunt = huntingGrounds.includes(node);
    const rare = rankRoll >= (hunt ? 0.8 : 0.97);
    const legendary = rankRoll >= (hunt ? 0.98 : 0.998);
    return friend(id, legendary ? 2 : rare ? 1 : 0, encounter(prefixPool, prefixRoll));
  }

  const interval = b => b.swings === 0 ? 5600 : b.phase ? 4500 - b.phase * 200 : 4800;

  function battle(foe, point, phase) {
    const b = {
      point, phase, foe, total: foe.hp, swings: 0, time: 0, recover: 0, action: null, defense: null, escapeAt: null,
      charge: 0, ready: {}, marked: false, shield: null, burn: 0,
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
      state.battle = battle(foe, id, phase);
    }
    return true;
  }

  function buy(state, item) {
    if (!inTown(state) || !Object.hasOwn(items, item) || state.gold < items[item].price) return false;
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
    } else {
      return false;
    }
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
    if (!inTown(state) || !recipe || !recipe.parents.every(parent => state.friends[parent])) return false;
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
    const gold = phase ? 200 : (40 + here(state).area * 10) * (1 + rank);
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
      join(state, friend(id, rank, foe.prefix));
      text = state.candidate ? `${label}を捕獲。残す仲間を選ぼう。` : `${label}が仲間になった。`;
    }
    return { event: caught ? "caught" : "win", text: `${text}　+${gold} G` };
  }

  function catchRate(battle) {
    const hp = battle.foe.hp / battle.total;
    if (battle.phase || hp > 0.5) return 0;
    return Math.min(100, Math.round(135 - hp * 150));
  }

  // 戦闘時計は表示中だけ進める。すべての予兆・入力・再使用判定は同じミリ秒基準。
  const timing = { perfect: 85, good: 155, late: 225, hold: 500, warning: 1450, guard: 450, parry: 140 };
  const utilityCooldowns = { catch: 3200, potion: 7200, swap: 3600 };
  const escapeDelay = 3000, escapeRate = 65;
  const grades = ["MISS", "かすり", "GOOD", "PERFECT"];
  const remaining = b => b.hitAt - b.time;
  const canDefend = b => remaining(b) <= timing.warning && !b.action && !b.defense && b.shield !== "frost";
  const charged = b => b.phase > 0 && b.swings % 3 === 2;
  const direction = b => (b.foe.id + b.phase + b.swings) % 2 ? "left" : "right";
  const cooldown = (b, move) => Math.max(0, (b.ready[move] || 0) - b.time);
  const gap = s => strength(s.battle.foe, s.battle.phase) - strength(lead(s));
  const blocked = text => ({ event: "blocked", text });

  function knownMove(state, move) {
    return move === "attack" || (move === "burst" && state.battle.phase > 0) || artsOf(lead(state).id).includes(move);
  }

  function unavailable(state, move) {
    const b = state.battle;
    if (!b) return "戦闘中ではない。";
    if (move === "guard") return canDefend(b) ? "" : "今は防御できない。";
    if (b.action) return "技の発動中。";
    if (move === "flee") return b.phase ? "領主戦では撤退できない。" : "";
    if (b.escapeAt !== null) return "撤退準備中。防御・回避か撤退取消ができる。";
    if (remaining(b) <= timing.warning) return "敵の攻撃に備えよう。";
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
    const outmatched = gap(state) >= 2;
    const base = (24 + strength(hero) * 2.7) * damageScale(hero, b.foe) * (outmatched ? 0.65 : 1);
    // 大きな戦力差があっても、捕獲までは狙える。
    const floor = outmatched ? 1 : 0;
    const damage = Math.min(b.foe.hp - floor, Math.round(base * power * (boosted ? 2 : 1) * quality / art.beats.length));
    b.foe.hp -= damage;
    const healing = move === "drain" ? Math.ceil(damage / 2) : move === "prayer" ? Math.ceil(maxHp(hero) * quality / 2) : 0;
    const healed = Math.min(healing, maxHp(hero) - hero.hp);
    hero.hp += healed;
    if (grade) {
      if (move === "mark") b.marked = true;
      if (move === "flame") b.burn = 3;
      if (move === "frost" || move === "ward") b.shield = move;
    }
    const hit = { move, grade, damage, healed };
    if (!b.foe.hp) {
      const { area } = here(state);
      if (b.phase && b.phase < bossHpScales(area).length) {
        const phase = b.phase + 1;
        state.battle = battle(boss(area, phase), b.point, phase);
        return { ...hit, event: "phase", text: `${species(b.foe.id).name}が第${phase}形態に姿を変えた。` };
      }
      return { ...hit, ...victory(state, false) };
    }
    if (hits.length === art.beats.length) {
      b.ready[move] = b.time + art.cooldown;
      if (b.phase && move !== "burst" && hits.some(Boolean)) b.charge = Math.min(2, b.charge + 1);
      b.action = null;
      b.recover = b.time + 400;
    }
    const amount = `${damage ? ` −${damage}` : ""}${healed ? ` HP＋${healed}` : ""}`;
    const detail = outmatched && grade && power && b.foe.hp === 1 ? "戦力差でとどめを刺せない！" : art.name + amount;
    return { ...hit, event: "beat", text: `${grades[grade]}　${detail}` };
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
    if (!canDefend(b) || !["left", "right", "guard"].includes(input)) return blocked("今は防御できない。");
    if (left > timing.guard || (input !== "guard" && input !== direction(b))) {
      b.defense = "miss";
      return { event: "defense", text: left > timing.guard ? "早すぎる！" : "逆方向！" };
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
    const damage = avoided ? 0 : Math.min(hero.hp, Math.ceil(direct * factor));
    hero.hp -= damage;
    let text = avoided ? (frozen ? "霜縛で攻撃を封じた。" : "攻撃をしのいだ！") : `被ダメージ ${damage}`;
    if (b.burn) {
      const burn = Math.min(b.foe.hp - 1, Math.ceil(b.total * 0.1));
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
        state.battle = null;
        arrive(state, town);
        rest(state);
        return { event: "lost", damage, text: "霧の中で意識が遠のいた……。町で目覚め、仲間の体力が戻った。" };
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
        if ((escapeRoll ?? Math.random()) * 100 < escapeRate) {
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
    regions, areas, world, extraOpen, finalCastle, points, paths, here, progress, reachable, visit, seals, runes, candles, unseal, encounter,
    monsters, species, ranks, strength, maxHp, ratio, lead, setLead, recipes, fuse, choose, prefixes, prefix, nameOf, reforge, reforgeCost,
    newGame, upgradeSave, canResume, items, buy, rest, quest, allQuestsDone, heal, escapeDelay, escapeRate,
    arts, artsOf, timing, grades, interval, remaining, canDefend, direction, cooldown, gap, unavailable,
    act, react, advance, catchRate, charged,
  };
})();

if (typeof module !== "undefined") module.exports = Game;
