"use strict";

const Game = (() => {
  // 0: 町、1・2: 手前の野生地、3: 泉、4・5: 奥の野生地、6: 町の城
  const paths = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]];
  const regions = [
    {
      name: "そよかぜ群島",
      places: ["ハルネの町", "こもれびの森", "花咲く丘", "星の泉", "雲の峠", "しずく湖", "風見の城"],
      species: [
        "コノル マメルン キノネル コルネア フワロウ",
        "モコロン ミミトビ ヒラリカ ホッペル ハナマリ",
        "ヒノスケ イシゴロ ソラチカ ヨルパタ クモグマ",
        "ミズモル プカリン コケガメ アワヒレ アマリュウ",
      ],
      boss: 4,
      villagers: [
        ["風車番のニノ", "今朝、空から星が五つ落ちたんだ。", "森か丘を抜けてごらん、星の泉まで道が続いているよ。"],
        ["花屋のリリ", "野生の子は、体力が半分になると星の石に応えてくれるよ。", "「手かげん」なら、どんなに強い仲間でも相手の体力を１だけ残せるの。"],
      ],
      quest: { title: "はじめての友だち", goal: "この群島で１匹捕まえる", stat: "caught", count: 1 },
      event: "泉の底から小さな星が浮かび、見えなかった空の道を照らした。",
      greeting: "風を取り戻すために、きみと仲間の絆を見せてくれ！",
      farewell: "風車が回り始めた！　夕焼けの向こうに、次の群島が見える。",
    },
    {
      name: "あかね群島",
      places: ["トバリの町", "紅葉の森", "琥珀の丘", "夕映えの泉", "ほむら峠", "夕凪の浜", "紅蓮の城"],
      species: [
        "ヒノハ ポポタン マツカサ アキツノ ススロウ",
        "モエコロ ヒミミ アカハネ コガネズ ユウバナ",
        "エンバル ガンオウ ホムラピ バサル カエデマ",
        "アカプク ホタリカ ヨウガンメ ニシキオ カゲロウガ",
      ],
      boss: 31,
      villagers: [
        ["鍛冶屋のトト", "あの赤い空、ずっと夕方のままなんだ。", "城の主の大技が来るときは「まもる」を忘れるなよ。"],
        ["旅人のスイ", "一度通った道は、ひとっ飛びで戻れるよ。", "前に行った群島にも、左上の地図から戻れるんだ。"],
      ],
      quest: { title: "火の粉をはらって", goal: "この群島の野生戦を２回クリア", stat: "wins", count: 2 },
      event: "水面を流れる火の粉が、消えかけた灯台に明かりをともした。",
      greeting: "暮れない夕日を沈めたくば、この炎を越えてみせろ！",
      farewell: "町に初めての夜が来た。北の空に青い星がまたたく。",
    },
    {
      name: "しらゆき群島",
      places: ["ユキネの町", "霧氷の森", "綿雪の丘", "鏡の泉", "氷柱の峠", "青氷湖", "白銀の城"],
      species: [
        "ユキノル シモメ ワタタケ ヒョウカ ツラロウ",
        "ユキモコ マフミミ コナユラ シロチル スズシロ",
        "ユキゲコ アイスゴロ フブキネ シモバネ コオリマ",
        "ユキシオ クララン ツララメ オーロフィ ヒサメルガ",
      ],
      boss: 56,
      villagers: [
        ["織り子のネム", "雪の下に眠ってる花がね、夢の中で歌うの。", "町の主なら、春の歌を知ってるかも。"],
        ["漁師のロン", "星の石は、相手の体力が残り少ないほどよく効くぞ。", "湖の奥には、たまにしか顔を出さない大物もいるんだ。"],
      ],
      quest: { title: "雪原の足あと", goal: "この群島で２匹捕まえる", stat: "caught", count: 2 },
      event: "氷の鏡に仲間たちの顔が映ると、雪の下から鈴の音が響いた。",
      greeting: "氷に閉ざされた歌を、もう一度聞かせておくれ。",
      farewell: "氷がほどけ、花たちの歌に乗って紫の雲がやってきた。",
    },
    {
      name: "よいまち群島",
      places: ["カスミの町", "藤色の森", "夢見の丘", "月の泉", "薄明の峠", "月影の湖", "宵闇の城"],
      species: [
        "ツキノル ユメマメ カサヨイ フジツノ ホシロウ",
        "ネムコロ ツキミミ ヤコウチョ ミカヅキ ヨルマリ",
        "カゲヤモ クロガネ ホシドリ オボロア ムラサグマ",
        "ユラモル ルミイカ ゲンブク ツキヒレ ヨイヤミア",
      ],
      boss: 74,
      villagers: [
        ["楽師のベル", "月が雲に隠れるたび、黒い翼が空を横切るんだ。", "あの子はきっと、星を守ろうとしてるんだよ。"],
        ["郵便屋のカイ", "仲間を先頭にすれば、控えの子も旅に連れ出せるよ。", "戦いに出なくても、連れている３匹は一緒に育つんだ。"],
      ],
      quest: { title: "夜道の見回り", goal: "この群島の野生戦を３回クリア", stat: "wins", count: 3 },
      event: "霧の中から迷子の星が飛び出した。仲間の頭に乗って、うれしそうに光っている。",
      greeting: "星を追ってきたのか。ならば、闇の中でも道を見失うな！",
      farewell: "雲が割れ、空のてっぺんに最後の城が姿を現した。",
    },
    {
      name: "星天群島",
      places: ["アステルの町", "星屑の森", "彗星の丘", "天の泉", "銀河の峠", "天の川", "星冠の城"],
      species: [
        "ホシノル キラマメ ニジタケ テンロク ギンロウ",
        "キラモコ ハネミミ アマツバ ルーチル ホシマリ",
        "リュウビ メテオス ヒカリネ ソラバネ アマグマ",
        "テンモル ネビュラ ホシガメ ニジヒレ アストラ",
      ],
      boss: 100,
      villagers: [
        ["星読みのユラ", "あの竜は、願いを抱えきれずに星を落としてしまったの。", "三つの姿を越えたら、どうかあの子を迎えに行って。"],
        ["薬師のセト", "最後の城では、姿が変わっても続けて戦うことになる。", "３匹の体力と、きずぐすりの数を確かめておくんだよ。"],
      ],
      quest: { title: "星をつなぐ絆", goal: "この群島で３匹捕まえる", stat: "caught", count: 3 },
      event: "旅のはじまりに落ちた五つの星が、空へと続く階段になった。",
      greeting: "みんなの願いが、重すぎる……。私を、止めてくれ！",
      farewell: "五つの星が夜空に帰った。竜は軽くなった翼を広げ、仲間たちのもとへ舞い降りた。",
    },
  ];

  const monsters = [];
  for (const region of regions) {
    region.encounters = {};
    region.species.forEach((group, i) => {
      const node = [1, 2, 4, 5][i];
      region.encounters[node] = group.split(" ").map((name, slot) => {
        const id = monsters.length + 1;
        monsters.push({ id, name, node });
        return { id, weight: [35, 25, 20, 13, 7][slot] };
      });
    });
  }

  const items = {
    stone: { name: "星の石", price: 40, info: "弱った野生の子を仲間にする" },
    potion: { name: "きずぐすり", price: 30, info: "仲間１匹の体力を全回復" },
  };
  const maxLevel = 40;
  const species = id => monsters[id - 1];
  const maxHp = unit => 18 + 4 * unit.level + (unit.id * 5) % 9;
  const ratio = unit => unit.hp / maxHp(unit);
  const progress = state => state.journey[state.area];
  const lead = state => state.friends[state.party[0]];
  const bossLevel = area => 7 + area * 3;

  function friend(id, level) {
    const unit = { id, level, xp: 0 };
    unit.hp = maxHp(unit);
    return unit;
  }

  function newGame() {
    return {
      area: 0, node: 0, gold: 300, stone: 6, potion: 3,
      friends: { 1: friend(1, 5) }, party: [1], seen: [1], battle: null,
      journey: regions.map(() => ({ visited: [0], wins: 0, caught: 0, quest: "new" })),
    };
  }

  function canResume(s) {
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const validUnit = u => u && count(u.id) && species(u.id) && count(u.level) &&
      u.level > 0 && u.level <= maxLevel && count(u.hp) && count(u.xp) && u.xp < 10;
    if (!s || ![s.area, s.node, s.gold, s.stone, s.potion].every(count) || !regions[s.area]?.places[s.node]) return false;
    if (!Array.isArray(s.journey) || s.journey.length !== regions.length ||
        !s.journey.every(c => c && Array.isArray(c.visited) && c.visited.includes(0) &&
          count(c.wins) && count(c.caught) && ["new", "active", "done"].includes(c.quest))) return false;
    if (!available(s, s.area) || !progress(s).visited.includes(s.node) || !Array.isArray(s.seen) ||
        !s.friends || !Object.entries(s.friends).every(([key, u]) => validUnit(u) && u.id === Number(key) && u.hp <= maxHp(u)) ||
        !Array.isArray(s.party) || !s.party.every(id => s.friends[id]?.id === id) || !lead(s)?.hp) return false;
    const b = s.battle;
    return b === null || Boolean(b && validUnit(b.foe) && b.foe.hp > 0 && count(b.total) && b.foe.hp <= b.total &&
      count(b.turn) && count(b.charge) && reachable(s, b.node) &&
      (b.node === 6 ? [1, 2, 3].includes(b.phase) : b.phase === 0 && regions[s.area].encounters[b.node]));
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

  // 訪問済みの島を経由して、隣接する未踏の島まで移動できる。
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

  function enemy(state, node, phase, roll) {
    const region = regions[state.area];
    if (phase) {
      const unit = friend(region.boss, bossLevel(state.area) + phase - 1);
      const scale = state.area === regions.length - 1 ? [1, 1.2, 1.5][phase - 1] : 1.5;
      unit.hp = Math.round(unit.hp * scale);
      return unit;
    }
    const id = encounter(region.encounters[node], roll);
    return friend(id, 4 + 3 * state.area + (node > 3 ? 2 : 0) + (id % 5 === 0 ? 1 : 0));
  }

  function visit(state, node, roll = Math.random()) {
    if (state.battle || !reachable(state, node)) return false;
    const first = !progress(state).visited.includes(node);
    if (node === 0 || node === 3 || (node === 6 && !first)) {
      arrive(state, node);
      if (node === 3) {
        rest(state);
        if (first) state.stone += 2;
      }
    } else {
      const phase = node === 6 ? 1 : 0;
      const foe = enemy(state, node, phase, roll);
      if (!state.seen.includes(foe.id)) state.seen.push(foe.id);
      state.battle = { node, phase, foe, total: foe.hp, turn: 1, charge: 0 };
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

  function victory(state, caught) {
    const { phase, node, foe } = state.battle;
    const { id } = foe;
    const gold = phase ? 200 : 40 + state.area * 10;
    const name = species(id).name;
    const chapter = progress(state);
    const oldLevel = lead(state).level;
    state.battle = null;
    arrive(state, node);
    state.gold += gold;
    for (const member of state.party) grow(state.friends[member], phase ? 18 : 6);
    if (phase) {
      rest(state);
      return { event: "clear", text: `${name}に勝利！　${gold} G を手に入れた。` };
    }

    chapter.wins++;
    let text = `${name}に勝った！`;
    if (caught) {
      chapter.caught++;
      if (state.friends[id]) {
        grow(state.friends[id], 10);
        text = `${name}と再会！　仲間の経験値が増えた。`;
      } else {
        state.friends[id] = friend(id, foe.level);
        if (state.party.length < 3) state.party.push(id);
        text = `${name}が仲間になった！`;
      }
    }
    const levelUp = oldLevel < lead(state).level ? `　先頭が Lv.${lead(state).level} に！` : "";
    return { event: caught ? "caught" : "win", text: `${text}　+${gold} G${levelUp}` };
  }

  function catchRate(battle) {
    const hp = battle.foe.hp / battle.total;
    if (battle.phase || hp > 0.5) return 0;
    return Math.min(100, Math.round(135 - hp * 150));
  }

  const charged = battle => battle.phase > 0 && battle.turn % 3 === 0;
  const blocked = text => ({ event: "blocked", text });

  function act(state, move, target, roll = Math.random()) {
    const b = state.battle;
    const { foe, phase } = b;
    const hero = lead(state);
    let text;
    switch (move) {
      case "flee":
        state.battle = null;
        return { event: "flee", text: "前の島に戻った。" };
      case "catch": {
        if (phase) return blocked("町のボスは捕まえられない。");
        if (!state.stone) return blocked("星の石がない。町のショップで買おう。");
        const rate = catchRate(b);
        if (!rate) return blocked("相手の体力を半分以下にしよう。");
        state.stone--;
        if (roll * 100 < rate) return victory(state, true);
        text = "星の石から抜け出した！";
        break;
      }
      case "potion":
        if (!heal(state, hero.id)) return blocked(state.potion ? "体力は満タンだ。" : "きずぐすりがない。");
        text = "体力が回復した！";
        break;
      case "swap":
        if (!setLead(state, target)) return blocked("その仲間には交代できない。");
        text = `${species(target).name}に交代！`;
        break;
      case "guard":
        if (!phase) return blocked("まもるのはボス戦だけ。");
        text = "攻撃を防いだ！";
        break;
      case "attack":
      case "soft":
      case "burst": {
        if (move === "burst" && (!phase || b.charge < 2)) return blocked("星の力が足りない。");
        if (move === "soft" && phase) return blocked("ボスには手かげんできない。");
        const power = 6 + Math.floor(hero.level * 1.5) + (hero.id * 7) % 4;
        const damage = move === "burst" ? power * 2 : move === "soft" ? Math.floor(power * 0.8) : power;
        const hp = Math.max(move === "soft" ? 1 : 0, foe.hp - damage);
        text = `${foe.hp - hp} ダメージ！`;
        foe.hp = hp;
        if (!hp) {
          if (state.area === regions.length - 1 && phase > 0 && phase < 3) {
            b.phase++;
            b.foe = enemy(state, b.node, b.phase);
            b.total = b.foe.hp;
            b.turn = 1;
            b.charge = 0;
            return { event: "phase", text: `${species(foe.id).name}が第${b.phase}形態に姿を変えた！` };
          }
          return victory(state, false);
        }
        break;
      }
      default: throw new Error(`不明な行動: ${move}`);
    }

    if (move !== "guard") {
      const hit = (foe.level + (phase ? 5 : 3) + foe.id % 2) * (charged(b) ? 2 : 1);
      const active = lead(state);
      active.hp = Math.max(0, active.hp - hit);
      text += `　${hit} ダメージを受けた。`;
      if (!active.hp) {
        const next = state.party.find(id => state.friends[id].hp);
        if (!next) {
          state.battle = null;
          arrive(state, 0);
          rest(state);
          return { event: "lost", text: "仲間たちは力尽きた……。町で休んで体力が戻った！" };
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
    regions, monsters, paths, items, maxLevel, species, maxHp, ratio, progress, lead, bossLevel,
    newGame, canResume, available, changeArea, reachable, encounter, rest, visit, buy, quest, setLead, heal,
    act, catchRate, charged,
  };
})();

if (typeof module !== "undefined") module.exports = Game;
