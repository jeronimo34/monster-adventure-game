"use strict";

const Game = (() => {
  const seals = { 9: 10, 8: 13 };
  const huntingGrounds = Object.values(seals);
  const paths = [
    [0, 1], [0, 2], [1, 3], [2, 3], [3, 11], [11, 4], [11, 5], [4, 6], [5, 6],
    [1, 7], [7, 9], [11, 9], [9, seals[9]], [2, 12], [12, 8], [11, 8], [8, seals[8]],
  ];
  const runes = ["月", "火", "鐘"];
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
        ["鐘守ロウ", "五つの鐘が黙ってから、朝が来ない。", "聖堂を守る鹿の角に、最初の鐘が絡んでいる。"],
        ["灰衣の薬師", "魔物の体力を半分まで削り、星の石を掲げるんだ。", "とどめを刺したくなければ「手加減」を。"],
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
      inscription: "火が最初に目覚めた。鐘の音が消える頃、空に月が現れた。",
      order: "火鐘月",
      candles: 0b100,
      species: [
        "獄炎狼 煤の巡礼 赤錆甲 焼角の鹿 紅眼の梟",
        "熔鉱の巨躯 灰耳の獣 火葬蛾 緋糸蜘蛛 煤の花",
        "炉の主 熔鉄の番人 焦羽烏 硫黄の翼 炎角熊",
        "煮え湯蛇 燻る灯霊 炉甲亀 熔岩鰭 緋晶竜",
      ],
      boss: 31,
      villagers: [
        ["老いた鋳師", "この炉で鋳たのは鐘じゃない。鐘に代わって泣く獣だ。", "大技の気配がしたら「防御」だ。灰になりたくなければな。"],
        ["錆びた仮面", "同じ遺物を拾うと、上物なら強化され、そうでなければ金に換わる。", "だが身に宿せる力はひとつだけだ。"],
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
      inscription: "鐘がすべての始まり。月の光を頼りに、最後の火を灯せ。",
      order: "鐘月火",
      candles: 0b001,
      species: [
        "白葬狼 凍える影 霜降り甲 氷樹の鹿 蒼氷の梟",
        "雪原の巨躯 霜耳の獣 白銀蛾 氷糸蜘蛛 冬眠花",
        "氷尾の蜥蜴 雪の番人 霜羽烏 吹雪の翼 霊峰熊",
        "白磁の大蛇 迷い灯 霧氷亀 逆氷鰭 白嶺竜",
      ],
      boss: 56,
      villagers: [
        ["織り子ネム", "あの白い蛇はね、春を眠らせているの。", "春が来れば、氷の中の街が沈んでしまうから。"],
        ["凍えた狩人", "碑や祠の封印を解いた先で、金色に光る獣を見た。", "同じ種を迎えても、強いほうの血が残るんだ。"],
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
      inscription: "月は鐘より先。火の灯らぬうちに、鐘を鳴らせ。",
      order: "月鐘火",
      candles: 0b101,
      species: [
        "紫電狼 宵の亡霊 月蝕甲 夢喰い鹿 影縫い梟",
        "黒曜の巨躯 幻耳の獣 夢渡り蛾 宵糸蜘蛛 魔睡蓮",
        "影這い 幽都の番人 眠り烏 蝕月の翼 闇角熊",
        "悪夢の蛇 紫紺の灯霊 幽冥亀 幻影鰭 月蝕竜",
      ],
      boss: 74,
      villagers: [
        ["目隠しの楽師", "この街に人影が多いのは、ひとりに影が二つあるからさ。", "鐘が鳴れば、どちらが夢だったか分かるだろう。"],
        ["夢を売る女", "あんたの魔物には、それぞれ二つの戦技がある。", "戦いの最中でも交代できるよ。まだ立てる者がいればね。"],
      ],
      quest: { title: "影の弔い", goal: "この領域で野生戦に３回勝つ", stat: "wins", count: 3 },
      event: "足元で二つの影が重なった。片方だけが、深く礼をした。",
      greeting: "朝を待つ者よ。夢から覚める覚悟はあるか。",
      farewell: "よっつめの鐘に都は消えた。残ったのは、宙に浮かぶ王城の影だけだった。",
    },
    {
      name: "星骸の王国",
      places: ["名残の町", "無音の森", "巡礼の丘", "星骸の泉", "虚空の峠", "星の墓場", "無明の王城",
        "星砂の園", "永夜の祠", "王の碑", "天蓋の裂目", "落星の橋", "忘却の谷", "深星の墓"],
      inscription: "月は最後に沈んだ。火を捧げたのは、鐘の音を聞いた後だ。",
      order: "鐘火月",
      candles: 0b110,
      species: [
        "星喰狼 星屑の影 星鉄甲 天冠の鹿 虚ろな梟",
        "隕石の巨躯 星耳の獣 銀灰蛾 天糸蜘蛛 星喰花",
        "流星蜥蜴 王墓の番人 星葬烏 虚空の翼 星骸熊",
        "天蓋の蛇 星守の灯霊 星環亀 銀河鰭 無明の星竜",
      ],
      boss: 100,
      villagers: [
        ["最後の記録官", "王は死を恐れ、星竜に朝を呑ませた。", "それでも王は死んだ。竜だけが今も、命じられた夜を守っている。"],
        ["名もなき従者", "竜の仮面を割ると、もう一つ顔がある。", "三つの姿を越えるまで休めない。薬と、仲間の支度を。"],
      ],
      quest: { title: "夜明けの証人", goal: "この領域で３体捕獲する", stat: "caught", count: 3 },
      event: "水面に一筋、見たことのない色が走る。夜明けの色だ。",
      greeting: "王よ。まだ、この夜を守らねばなりませんか。",
      farewell: "最後の鐘は竜の胸で鳴った。永い夜がほどけ、墓標の影が初めて西へと伸びた。",
    },
  ];

  const monsters = [];
  for (const region of regions) {
    const offset = monsters.length;
    for (const name of region.species.join(" ").split(" ")) {
      monsters.push({ id: monsters.length + 1, name });
    }
    const pool = (...ids) => ids.map((id, i) => ({ id: offset + id, weight: [35, 25, 20, 13, 7][i] }));
    region.encounters = {
      1: pool(1, 2, 3, 4, 5), 2: pool(6, 7, 8, 9, 10),
      4: pool(11, 12, 13, 14, 15), 5: pool(16, 17, 18, 19, 20),
      7: pool(3, 8, 4, 13, 14), 12: pool(7, 9, 16, 17, 18), 11: pool(2, 11, 12, 6, 19),
      10: pool(4, 5, 9, 10, 15), 13: pool(14, 19, 15, 18, 20),
    };
  }

  const items = {
    stone: { name: "星の石", price: 40, info: "弱った魔物を捕獲する" },
    potion: { name: "霊薬", price: 30, info: "仲間１体の体力を全回復" },
  };
  const ranks = ["通常種", "希少種", "伝説種"];
  const relics = {
    fang: { name: "黒狼の牙", icon: "fang", effect: "攻撃力 ＋", step: 10 },
    armor: { name: "鉄の聖印", icon: "shield", effect: "受けるダメージ －", step: 10 },
    chalice: { name: "血晶の杯", icon: "drain", effect: "野生戦の勝利時に先頭のHP回復 ＋", step: 15 },
    coin: { name: "王の古銭", icon: "coin", effect: "戦闘の獲得金 ＋", step: 25 },
    eye: { name: "魔眼の環", icon: "eye", effect: "希少種以上の出現率 ＋", step: 5 },
  };
  const arts = {
    fang: { name: "双牙", hint: "威力1.6倍", power: 1.6, cooldown: 2 },
    drain: { name: "吸命", hint: "与ダメ半分回復", power: 1, cooldown: 2 },
    frost: { name: "霜縛", hint: "反撃を封じる", power: 0.75, cooldown: 3 },
    mark: { name: "呪印", hint: "次の一撃２倍", power: 0.6, cooldown: 2 },
    flame: { name: "鬼火", hint: "３ターン燃焼", power: 0.7, cooldown: 3 },
    ward: { name: "霊壁", hint: "反撃を半減", power: 1, cooldown: 2 },
    rage: { name: "逆鱗", hint: "低HPで強化", power: 1.1, cooldown: 2 },
    prayer: { name: "月祷", hint: "HP半分回復", power: 0, cooldown: 4 },
  };
  const affinities = [
    ["fang", "drain"], ["mark", "frost"], ["ward", "rage"], ["prayer", "fang"], ["frost", "mark"],
    ["ward", "fang"], ["rage", "frost"], ["mark", "prayer"], ["drain", "mark"], ["drain", "flame"],
    ["flame", "rage"], ["ward", "flame"], ["mark", "fang"], ["drain", "frost"], ["rage", "fang"],
    ["frost", "ward"], ["prayer", "flame"], ["ward", "prayer"], ["frost", "flame"], ["rage", "prayer"],
  ];
  const artsOf = id => affinities[(id - 1) % affinities.length];
  const cooldown = (battle, move) => Math.max(0, (battle.ready[move] || 0) - battle.turn);
  const bonus = (state, key) => state.equipped === key ? state.relics[key] * relics[key].step : 0;
  const maxLevel = 40;
  const species = id => monsters[id - 1];
  const maxHp = unit => Math.round((18 + 4 * unit.level + (unit.id * 5) % 9) * (1 + 0.15 * unit.rank));
  const ratio = unit => unit.hp / maxHp(unit);
  const progress = state => state.journey[state.area];
  const lead = state => state.friends[state.party[0]];
  const bossLevel = area => 7 + area * 4;
  const bossHpScales = area => area === regions.length - 1 ? [1, 1.2, 1.5] : [1.5];

  function friend(id, level, rank = 0) {
    const unit = { id, level, rank, xp: 0 };
    unit.hp = maxHp(unit);
    return unit;
  }

  function newGame() {
    return {
      area: 0, node: 0, gold: 300, stone: 6, potion: 3,
      relics: {}, equipped: null,
      friends: { 1: friend(1, 5) }, party: [1], seen: [1], battle: null,
      journey: regions.map(() => ({ visited: [0], wins: 0, caught: 0, quest: "new" })),
    };
  }

  function canResume(s) {
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const validUnit = u => u && count(u.id) && species(u.id) && count(u.rank) && u.rank < ranks.length && count(u.level) &&
      u.level > 0 && u.level <= maxLevel && count(u.hp) && count(u.xp) && u.xp < 10;
    if (!s || ![s.area, s.node, s.gold, s.stone, s.potion].every(count) || !regions[s.area]?.places[s.node]) return false;
    if (!s.relics || typeof s.relics !== "object" || Array.isArray(s.relics) ||
        !Object.entries(s.relics).every(([key, tier]) => Object.hasOwn(relics, key) && [1, 2, 3].includes(tier)) ||
        (s.equipped !== null && !Object.hasOwn(s.relics, s.equipped))) return false;
    if (!Array.isArray(s.journey) || s.journey.length !== regions.length ||
        !s.journey.every((c, i) => c && Array.isArray(c.visited) && c.visited.includes(0) &&
          c.visited.every(n => count(n) && regions[i].places[n]) &&
          Object.entries(seals).every(([seal, den]) => !c.visited.includes(den) || c.visited.includes(Number(seal))) &&
          count(c.wins) && count(c.caught) && ["new", "active", "done"].includes(c.quest))) return false;
    if (!available(s, s.area) || !progress(s).visited.includes(s.node) || !Array.isArray(s.seen) ||
        !s.friends || !Object.entries(s.friends).every(([key, u]) => validUnit(u) && u.id === Number(key) && u.hp <= maxHp(u)) ||
        !Array.isArray(s.party) || !s.party.every(id => s.friends[id]?.id === id) || !lead(s)?.hp) return false;
    const b = s.battle;
    if (b === null) return true;
    if (!b || !validUnit(b.foe) || !b.foe.hp || !count(b.total) || b.foe.hp > b.total || !reachable(s, b.node) ||
        !count(b.turn) || !b.turn || !count(b.charge) || b.charge > 2 || typeof b.marked !== "boolean" ||
        !count(b.burn) || b.burn > 3 || !b.ready || typeof b.ready !== "object" || Array.isArray(b.ready) ||
        !Object.entries(b.ready).every(([key, turn]) => Object.hasOwn(arts, key) && count(turn))) return false;
    if (b.node === 6) {
      return b.foe.id === regions[s.area].boss && b.foe.rank === 0 &&
        count(b.phase) && b.phase > 0 && b.phase <= bossHpScales(s.area).length;
    }
    const table = regions[s.area].encounters[b.node];
    return b.phase === 0 && !!table && table.some(entry => entry.id === b.foe.id);
  }

  function available(state, area) {
    return area >= 0 && area < regions.length && (!area || state.journey[area - 1].visited.includes(6));
  }

  function changeArea(state, area) {
    if (state.battle || !available(state, area)) return false;
    state.area = area;
    state.node = 0;
    return true;
  }

  // 通った場所を経由して、道が続く隣の地点まで移動できる。
  function reachable(state, node) {
    const { visited } = progress(state);
    return visited.includes(node) || paths.some(([a, b]) =>
      (a === node && visited.includes(b)) || (b === node && visited.includes(a)));
  }

  function arrive(state, node) {
    state.node = node;
    const { visited } = progress(state);
    if (!visited.includes(node)) visited.push(node);
  }

  function candles(area, taps) {
    // 左・中央・右の３ビット。押した燭台とその隣だけを反転する。
    return taps.reduce((lights, i) => lights ^ [0b011, 0b111, 0b110][i], regions[area].candles);
  }

  function unseal(state, node, taps) {
    if (state.battle || !seals[node] || !reachable(state, node) || progress(state).visited.includes(node)) return false;
    if (!taps.every(i => Number.isInteger(i) && i >= 0 && i < 3)) return false;
    const solved = node === 9 ? taps.map(i => runes[i]).join("") === regions[state.area].order :
      candles(state.area, taps) === 0b111;
    if (!solved) return false;
    arrive(state, node);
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

  function enemy(state, node, phase, roll, rankRoll) {
    const region = regions[state.area];
    if (phase) {
      const unit = friend(region.boss, bossLevel(state.area) + phase - 1);
      unit.hp = Math.round(unit.hp * bossHpScales(state.area)[phase - 1]);
      return unit;
    }
    const id = encounter(region.encounters[node], roll);
    const hunt = huntingGrounds.includes(node);
    const depth = hunt ? 3 : [4, 5].includes(node) ? 2 : node > 6 ? 1 : 0;
    const luck = bonus(state, "eye") / 100;
    const legendary = rankRoll >= (hunt ? 0.85 - luck : 0.99 - luck / 5);
    const rank = legendary ? 2 : hunt || rankRoll >= 0.9 - luck ? 1 : 0;
    return friend(id, 4 + 4 * state.area + depth + (id % 5 === 0 ? 1 : 0), rank);
  }

  function battle(foe, node, phase) {
    return { node, phase, foe, total: foe.hp, turn: 1, charge: 0, ready: {}, marked: false, burn: 0 };
  }

  function visit(state, node, roll = Math.random(), rankRoll = Math.random()) {
    if (state.battle || !reachable(state, node)) return false;
    const first = !progress(state).visited.includes(node);
    if (seals[node] && first) return false;
    if (node === 0 || node === 3 || seals[node] || (node === 6 && !first)) {
      arrive(state, node);
      if (node === 3) {
        rest(state);
        if (first) state.stone += 2;
      }
    } else {
      const phase = node === 6 ? 1 : 0;
      const foe = enemy(state, node, phase, roll, rankRoll);
      if (!state.seen.includes(foe.id)) state.seen.push(foe.id);
      state.battle = battle(foe, node, phase);
    }
    return true;
  }

  function buy(state, item) {
    if (state.node !== 0 || state.battle || state.gold < items[item].price) return false;
    state.gold -= items[item].price;
    state[item]++;
    return true;
  }

  function quest(state) {
    const chapter = progress(state);
    const { count, stat } = regions[state.area].quest;
    if (state.node !== 0 || state.battle) return false;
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
    if (!friends[id]?.hp || id === party[0] || (battle && !party.includes(id))) return false;
    const index = party.indexOf(id);
    if (index !== -1) party[index] = party[0];
    party[0] = id;
    return true;
  }

  function heal(state, id) {
    const unit = state.friends[id];
    if (!state.potion || unit.hp === maxHp(unit)) return false;
    state.potion--;
    unit.hp = maxHp(unit);
    return true;
  }

  function grow(unit, xp) {
    unit.xp += xp;
    while (unit.xp >= 10 && unit.level < maxLevel) {
      unit.level++;
      unit.xp -= 10;
      if (unit.hp) unit.hp = maxHp(unit);
    }
    if (unit.level === maxLevel) unit.xp = 0;
  }

  function equip(state, key) {
    if (state.battle || !Object.hasOwn(state.relics, key)) return false;
    state.equipped = state.equipped === key ? null : key;
    return true;
  }

  function loot(state, foe, boss, roll) {
    const keys = Object.keys(relics);
    const first = !Object.keys(state.relics).length;
    const chance = first || boss || foe.rank ? 1 : 0.3;
    if (roll >= chance) return "";
    // 当選区間を種類ごとに等分し、区間内の位置で等級を抽選。
    const pick = roll / chance * keys.length;
    const key = keys[Math.floor(pick)];
    const grade = pick % 1;
    const tier = Math.max(boss ? 2 : foe.rank + 1, grade >= 0.96 ? 3 : grade >= 0.72 ? 2 : 1);
    const label = `${relics[key].name} ${"★".repeat(tier)}`;
    if (state.relics[key] >= tier) {
      const coins = 25 * tier;
      state.gold += coins;
      return `${label}　重複分を ${coins} G に換金`;
    }
    const upgrade = !!state.relics[key];
    state.relics[key] = tier;
    if (first) state.equipped = key;
    return `${label}　${first ? "自動装備" : upgrade ? "強化" : "獲得"}`;
  }

  function victory(state, caught, dropRoll) {
    const { phase, node, foe } = state.battle;
    const { id, rank } = foe;
    const base = phase ? 200 : (40 + state.area * 10) * (1 + rank);
    const gold = Math.round(base * (1 + bonus(state, "coin") / 100));
    const name = species(id).name;
    const chapter = progress(state);
    const oldLevel = lead(state).level;
    const recovery = bonus(state, "chalice");
    const drop = loot(state, foe, phase, dropRoll);
    state.battle = null;
    arrive(state, node);
    state.gold += gold;
    for (const member of state.party) grow(state.friends[member], phase ? 18 : 6 + rank * 3);
    if (phase) {
      rest(state);
      return { event: "clear", text: `${name}を退けた。　+${gold} G`, drop };
    }

    chapter.wins++;
    const label = rank ? `${ranks[rank]}・${name}` : name;
    let text = `${label}を討伐。`;
    if (caught) {
      chapter.caught++;
      const owned = state.friends[id];
      if (owned) {
        grow(owned, 10);
        if (rank > owned.rank) {
          owned.rank = rank;
          owned.hp = maxHp(owned);
          text = `${name}が${ranks[rank]}に覚醒。`;
        } else {
          text = `${name}の経験値が増えた。`;
        }
      } else {
        state.friends[id] = friend(id, foe.level, rank);
        if (state.party.length < 3) state.party.push(id);
        text = `${label}が仲間になった。`;
      }
    }
    const unit = lead(state);
    unit.hp = Math.min(maxHp(unit), unit.hp + Math.round(maxHp(unit) * recovery / 100));
    const levelUp = oldLevel < lead(state).level ? `　先頭が Lv.${lead(state).level} に！` : "";
    return { event: caught ? "caught" : "win", text: `${text}　+${gold} G${levelUp}`, drop };
  }

  function catchRate(battle) {
    const hp = battle.foe.hp / battle.total;
    if (battle.phase || hp > 0.5) return 0;
    return Math.min(100, Math.round(135 - hp * 150));
  }

  const charged = battle => battle.phase > 0 && battle.turn % 3 === 0;
  const blocked = text => ({ event: "blocked", text });

  function strike(state, move) {
    const b = state.battle;
    const hero = lead(state);
    const base = 6 + Math.floor(hero.level * 1.5) + (hero.id * 7) % 4;
    const power = base * (1 + hero.rank * 0.15) * (1 + bonus(state, "fang") / 100);
    let factor = arts[move]?.power ?? { attack: 1, soft: 0.8, burst: 2 }[move];
    if (move === "rage") factor += 1 - ratio(hero);
    if (b.marked) factor *= 2;
    const floor = move === "soft" ? 1 : 0;
    const damage = Math.min(b.foe.hp - floor, Math.floor(power * factor));
    b.foe.hp -= damage;
    b.marked = move === "mark";
    if (move === "flame") b.burn = 3;
    if (move === "drain") hero.hp = Math.min(maxHp(hero), hero.hp + Math.ceil(damage / 2));
    const name = arts[move]?.name || { attack: "攻撃", soft: "手加減", burst: "星蝕" }[move];
    return `${name} ${damage}`;
  }

  function act(state, move, target, roll = Math.random(), dropRoll = Math.random()) {
    const b = state.battle;
    if (!b) return blocked("戦闘中ではない。");
    const { foe, phase } = b;
    const hero = lead(state);
    const art = arts[move];
    if (art && !artsOf(hero.id).includes(move)) return blocked("この魔物はその戦技を持たない。");
    if (art && cooldown(b, move)) return blocked("戦技はまだ使えない。");
    let text;
    switch (move) {
      case "flee":
        state.battle = null;
        return { event: "flee", text: "霧に紛れて退いた。" };
      case "catch": {
        if (phase) return blocked("領主は捕獲できない。");
        if (!state.stone) return blocked("星の石がない。町のショップで買おう。");
        const rate = catchRate(b);
        if (!rate) return blocked("相手の体力を半分以下にしよう。");
        state.stone--;
        if (roll * 100 < rate) return victory(state, true, dropRoll);
        text = "星の石から抜け出した！";
        break;
      }
      case "potion":
        if (!heal(state, hero.id)) return blocked(state.potion ? "体力は満タンだ。" : "霊薬がない。");
        text = "霊薬で回復";
        break;
      case "prayer":
        if (hero.hp === maxHp(hero)) return blocked("体力は満タンだ。");
        hero.hp = Math.min(maxHp(hero), hero.hp + Math.ceil(maxHp(hero) / 2));
        text = "月祷で回復";
        break;
      case "swap":
        if (!setLead(state, target)) return blocked("その仲間には交代できない。");
        text = `${species(target).name}に交代`;
        break;
      case "guard":
        if (!phase) return blocked("防御は領主戦のみ。");
        text = "攻撃を防いだ。";
        break;
      default:
        if (!art && !["attack", "soft", "burst"].includes(move)) throw new Error(`不明な行動: ${move}`);
        if (move === "burst" && (!phase || b.charge < 2)) return blocked("星の力が足りない。");
        if (move === "soft" && phase) return blocked("領主には手加減できない。");
        text = strike(state, move);
        if (!foe.hp) {
          if (phase && phase < bossHpScales(state.area).length) {
            state.battle = battle(enemy(state, b.node, phase + 1), b.node, phase + 1);
            return { event: "phase", text: `${species(foe.id).name}が第${phase + 1}形態に姿を変えた。` };
          }
          return victory(state, false, dropRoll);
        }
    }

    if (art) b.ready[move] = b.turn + art.cooldown + 1;
    if (b.burn) {
      // 捕獲の機会を奪わないように、燃焼だけでは倒れない。
      const damage = Math.min(foe.hp - 1, Math.ceil(b.total * 0.1));
      foe.hp -= damage;
      b.burn--;
      if (damage) text += `　燃焼 ${damage}`;
    }
    if (!["guard", "frost", "prayer"].includes(move)) {
      const base = (foe.level + (phase ? 5 : 3) + foe.id % 2) * (1 + 0.15 * foe.rank);
      const hit = Math.round(base * (charged(b) ? 2 : 1) * (move === "ward" ? 0.5 : 1) * (1 - bonus(state, "armor") / 100));
      const active = lead(state);
      active.hp = Math.max(0, active.hp - hit);
      text += `　被ダメージ ${hit}`;
      if (!active.hp) {
        const next = state.party.find(id => state.friends[id].hp);
        if (!next) {
          state.battle = null;
          arrive(state, 0);
          rest(state);
          return { event: "lost", text: "霧の中で意識が遠のいた……。町で目覚め、仲間の体力が戻った。" };
        }
        setLead(state, next);
        text = `${species(active.id).name}が倒れた！　${species(next).name}に交代。`;
      }
    }
    b.turn++;
    if (phase) b.charge = move === "burst" ? 0 : Math.min(2, b.charge + 1);
    return { event: "turn", text };
  }

  return {
    regions, monsters, paths, items, seals, runes, candles, unseal, maxLevel, species, maxHp, ratio, progress, lead, bossLevel,
    ranks, relics, equip, arts, artsOf, cooldown,
    newGame, canResume, available, changeArea, reachable, encounter, rest, visit, buy, quest, setLead, heal,
    act, catchRate, charged,
  };
})();

if (typeof module !== "undefined") module.exports = Game;
