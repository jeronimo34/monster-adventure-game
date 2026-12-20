"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../game");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

test("最初の町で封印の先の噂を伝え、鍛え直し画面の等級説明を外す", () => {
  const dialogue = game.regions[0].villagers[1][2];
  assert.match(dialogue, /同じ魔物でも/);
  assert.match(dialogue, /封印の先/);
  assert.match(dialogue, /普通の個体より強い力/);
  assert.match(dialogue, /噂/);
  assert.match(dialogue, /同じ魔物.*紫の光.*金の輪/);
  assert.doesNotMatch(dialogue, /希少種|伝説種/);
  assert.doesNotMatch(dialogue, /等級|捕まえにくい/);
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const smith = source.slice(source.indexOf("function smith("), source.indexOf("function fusion()"));
  assert.doesNotMatch(smith, /等級は変わりません/);
});

test("出撃枠と控えの任意の仲間を入れ替え、倒れた仲間は先頭にできない", () => {
  const s = game.newGame();
  for (const id of [2, 3, 4]) {
    const unit = { id, rank: 0, prefix: 0 };
    unit.hp = game.maxHp(unit);
    s.friends[id] = unit;
    s.seen.push(id);
  }
  s.party = [1, 2, 3];
  assert.ok(game.swapParty(s, 2, 4));
  assert.deepEqual(s.party, [1, 4, 3]);
  assert.ok(game.swapParty(s, 3, 4));
  assert.deepEqual(s.party, [1, 3, 4]);
  s.friends[2].hp = 0;
  assert.equal(game.swapParty(s, 1, 2), false);
  assert.equal(game.swapParty(s, 1, 99), false);
  assert.ok(game.swapParty(s, 3, 2));
  assert.deepEqual(s.party, [1, 2, 4]);
  assert.ok(game.canResume(s));
  assert.ok(game.visit(s, 1, 0));
  assert.equal(game.swapParty(s, 1, 4), false);
  const short = game.newGame();
  short.friends[2] = s.friends[2];
  short.seen.push(2);
  assert.ok(game.addParty(short, 2));
  assert.deepEqual(short.party, [1, 2]);
  assert.equal(game.addParty(short, 2), false);
  assert.ok(game.canResume(short));
});

function debugTools(state) {
  const source = fs.readFileSync(path.join(__dirname, "..", "debug.js"), "utf8")
    .replace("})();", "Object.assign(globalThis, { change, mapTools }); })();");
  const element = () => ({ style: {}, setAttribute() {}, append() {} });
  const context = { Game: game, state, here: () => game.here(state), document: { createElement: element, body: element() } };
  vm.runInNewContext(source, context);
  return context;
}

test("デバッグ全開放は全種を所持し既存編成を維持して専用セーブで再開できる", () => {
  const s = game.newGame();
  const context = debugTools(s);
  s.friends[1].hp = 12;
  for (let i = 0; i < 2; i++) {
    assert.equal(context.change(s, "allMonsters", () => 0), undefined);
    const available = game.monsters.filter(({ bossOnly }) => !bossOnly);
    assert.equal(Object.keys(s.friends).length, available.length);
    assert.deepEqual(s.party, [1]);
    assert.equal(s.friends[1].hp, 12);
    assert.ok(available.every(({ id }) => s.seen.includes(id) && s.friends[id]));
    assert.ok(game.extraOpen(s));
    assert.ok(game.allQuestsDone(s));
    assert.ok(game.canResume(JSON.parse(JSON.stringify(s)), true));
    assert.equal(game.canResume(s), false);
  }
  assert.equal(game.fuse(s, game.ultimateId), false);
});

test("デバッグで全ての合成限定種を個別追加でき、素材・依頼・領域を変更しない", () => {
  const s = game.newGame();
  const { change, mapTools } = debugTools(s);
  const options = mapTools();
  for (const { id, name } of game.monsters.filter(m => m.exclusive)) {
    assert.ok(options.includes(`${id} ${name}（合成限定`));
    const input = { species: id, rank: 2, prefix: 4 };
    assert.equal(change(s, "add", key => input[key]), undefined);
    const unit = game.lead(s);
    assert.equal(unit.id, id);
    assert.equal(unit.rank, 0);
    assert.equal(unit.prefix, input.prefix);
    assert.equal(unit.hp, game.maxHp(unit));
    assert.ok(s.fused.includes(id) && !s.caught.includes(id));
    assert.ok(game.canResume(JSON.parse(JSON.stringify(s)), true));
  }
  assert.ok(s.friends[1] && s.friends[126]);
  assert.deepEqual(s.visited, [0]);
  assert.deepEqual(s.journey, game.newGame().journey);
  assert.equal(s.giftReceived, false);
  assert.equal(game.canResume(s), false);
  change(s, "travel", () => game.regions.length);
  assert.ok(game.canResume(s, true));
  assert.equal(game.canResume(s), false);
});

test("無敵モードは専用セーブで継続し、攻撃と燃焼は進み、解除後は再び被弾する", () => {
  const s = game.newGame();
  const { change } = debugTools(s);
  assert.equal(change(s, "invincible", () => 0), undefined);
  assert.equal(change(s, "boss", key => key === "area" ? 5 : 2), undefined);
  s.battle.foe.hp = 1;
  assert.equal(play(s, "attack").event, "phase");
  const saved = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(saved, true));
  assert.equal(game.canResume(saved), false);
  assert.equal(game.canResume({ ...saved, debugInvincible: "on" }, true), false);
  const b = saved.battle;
  b.burn = 2;
  b.burnDamage = 1;
  game.lead(saved).hp = 1;
  const events = game.advance(saved, game.remaining(b) + 1000);
  assert.deepEqual(events.map(e => e.damage), [0, 0]);
  assert.equal(b.swings, 2);
  assert.equal(b.foe.hp, b.total - 2);
  assert.equal(game.lead(saved).hp, 1);
  assert.equal(change(saved, "invincible", () => 0), undefined);
  assert.equal(game.advance(saved, game.remaining(b))[0].event, "lost");
});

test("控えの戦力順は等級を含み、出撃順と選択中の仲間を維持する", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const partyCode = source.slice(source.indexOf("let partySelection ="), source.indexOf("let dexPage ="));
  const state = game.newGame();
  for (const [id, rank] of [[2, 3], [3, 0], [21, 0]]) {
    const unit = { id, rank, prefix: 0 };
    unit.hp = game.maxHp(unit);
    state.friends[id] = unit;
  }
  let html = "";
  const context = {
    state, Game: game, pet: () => "", status: () => "", bonuses: () => "",
    sheet: (_, content) => { html = content; },
  };
  vm.createContext(context);
  vm.runInContext(partyCode, context);
  const ids = () => [...html.matchAll(/data-do="partyPick" data-id="(\d+)"/g)].map(match => Number(match[1]));
  vm.runInContext("party('leader', 3)", context);
  assert.deepEqual(ids(), [1, 2, 3, 21]);
  vm.runInContext("partySortByStrength = true; party('leader', 3)", context);
  assert.deepEqual(ids(), [1, 2, 21, 3]);
  assert.match(html, /選択中/);
  assert.deepEqual(state.party, [1]);
});

test("クリア後の案内は隠し領域と領主の名前を明かさない", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const code = source.slice(source.indexOf("function ending()"), source.indexOf("function echoMessage("));
  const state = game.newGame();
  let html = "";
  const context = { state, Game: game, icon: () => "", pet: () => "", catalogSize: () => 106,
    sheet: (_, content) => { html = content; } };
  vm.createContext(context);
  vm.runInContext(code, context);
  for (const opened of [false, true]) {
    if (opened) {
      state.visited.push(game.finalCastle, ...game.echoes);
      state.echo = game.echoes.length;
    }
    vm.runInContext("ending()", context);
    assert.ok(!html.includes(game.areas.at(-1).name));
    assert.ok(!html.includes(game.species(game.areas.at(-1).boss).name));
  }
});

function play(s, move, offset = 0) {
  const b = s.battle;
  const start = game.act(s, move);
  assert.equal(start.event, "start", `${move}: ${start.text}`);
  const { kind, beats } = game.arts[move];
  if (kind === "hold") game.react(s, "hold");
  let result;
  for (const time of beats) {
    game.advance(s, b.action.start + time + offset - b.time);
    result = game.react(s, kind === "hold" ? "release" : kind);
    if (b !== s.battle) break;
  }
  if (b === s.battle) game.advance(s, b.recover - b.time);
  return result;
}

function evade(s) {
  const b = s.battle;
  const before = Math.min(100, game.remaining(b));
  game.advance(s, game.remaining(b) - before);
  if (b.shield !== "frost") {
    const guard = game.incoming(b).mode === "guard";
    assert.equal(game.react(s, guard ? "guard" : game.direction(b)).defense, guard ? "parry" : "dodge");
  }
  assert.equal(game.advance(s, before)[0].damage, 0);
}

function waitFor(s, move) {
  const b = s.battle;
  for (let i = 0; i < 16; i++) {
    const wait = Math.max(game.cooldown(b, move), b.recover - b.time);
    if (wait < game.remaining(b)) game.advance(s, wait);
    if (!game.unavailable(s, move)) return;
    evade(s);
  }
  assert.fail(`${move}: ${game.unavailable(s, move)}`);
}

function capture(s, point, roll = 0, rankRoll = 0, prefixRoll = 0) {
  assert.ok(game.visit(s, point, roll, rankRoll, prefixRoll));
  const id = s.battle.foe.id;
  for (let i = 0; !game.catchRate(s.battle) && i < 24; i++) {
    waitFor(s, "attack");
    play(s, "attack", game.gap(s) > 0 ? 0 : -200);
  }
  waitFor(s, "catch");
  assert.equal(game.act(s, "catch", null, 0).event, "caught");
  return id;
}

function recruit(s, ...args) {
  const id = capture(s, ...args);
  if (s.candidate) assert.ok(game.choose(s, "new"));
  return id;
}

function startBoss(area) {
  const s = game.newGame();
  for (let i = 0; i <= area; i++) {
    const { start } = game.areas[i];
    if (i === game.regions.length) {
      s.visited.push(...game.echoes.filter(id => !s.visited.includes(id)));
      s.echo = game.echoes.length;
    }
    if (i) s.visited.push(start);
    for (const node of [1, 3, 11, 4]) s.visited.push(start + node);
    if (i < area) s.visited.push(start + 6);
  }
  s.point = game.areas[area].start;
  assert.ok(game.visit(s, s.point + 6));
  return s;
}

function defeatBoss(s, area) {
  const { start } = game.areas[area];
  const next = start + 14;
  assert.equal(game.visit(s, next), false);
  assert.ok(game.visit(s, start + 6));
  assert.equal(game.act(s, "catch").event, "blocked");
  assert.equal(game.act(s, "flee").event, "blocked");
  const phases = new Set();
  let result;
  for (let i = 0; s.battle && i < 200; i++) {
    assert.ok(game.canResume(s));
    assert.equal(game.reachable(s, next), false);
    phases.add(s.battle.phase);
    const move = ["burst", ...game.artsOf(game.lead(s).id), "attack"].find(m => !game.unavailable(s, m));
    if (move) result = play(s, move);
    else evade(s);
  }
  assert.equal(result.event, "clear", `領域 ${area + 1}・第${s.battle?.phase}形態・残りHP ${s.battle?.foe.hp}`);
  assert.deepEqual([...phases], area >= 4 ? [1, 2, 3] : [1]);
  assert.equal(s.point, start + 6);
  assert.equal(game.reachable(s, next), area < 4);
  assert.equal(game.reachable(s, next + 1), false);
}

test("霊薬の上限は領主撃破後に増え、旧セーブの超過分は維持される", () => {
  const s = game.newGame();
  s.gold = 2000;
  assert.equal(game.potionLimit(s), 3);
  assert.equal(game.buy(s, "potion"), false);
  assert.equal(s.gold, 2000);
  s.potion = 6;
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
  assert.equal(game.buy(s, "potion"), false);
  assert.equal(s.potion, 6);
  for (let count = 5; count >= 2; count--) {
    game.lead(s).hp = 1;
    assert.ok(game.heal(s, 1));
    assert.equal(s.potion, count);
    if (count >= 3) assert.equal(game.buy(s, "potion"), false);
  }
  assert.ok(game.buy(s, "potion"));
  assert.equal(s.potion, 3);

  for (const area of [0, 4, 5]) {
    const battle = startBoss(area);
    const limit = 3 + area;
    assert.equal(game.potionLimit(battle), limit);
    for (let phase = 1; phase <= game.areas[area].phases.length; phase++) {
      waitFor(battle, "attack");
      battle.battle.foe.hp = 1;
      const result = play(battle, "attack");
      assert.equal(result.event, phase === game.areas[area].phases.length ? "clear" : "phase");
      assert.equal(game.potionLimit(battle), limit + (result.event === "clear" ? 1 : 0));
    }
    assert.ok(game.canResume(JSON.parse(JSON.stringify(battle))));
  }
});

test("場面に応じて通常戦・領主・最終領主・EX領主のBGMを選ぶ", () => {
  const s = game.newGame();
  assert.equal(game.musicScene(s), "map");
  assert.equal(game.musicScene(s, true), "town");
  for (const [area, phase, expected] of [
    [0, 0, "battle"], [0, 1, "boss"], [4, 0, "battle"], [5, 0, "battle"],
    [4, 1, "final"], [4, 2, "final"], [4, 3, "final3"],
    [5, 1, "ex"], [5, 2, "ex"], [5, 3, "ex3"],
  ]) {
    s.battle = { point: game.areas[area].start + 6, phase };
    assert.equal(game.musicScene(s, true), expected);
  }
});

test("捕獲演出と結果表示中は戦闘曲を保ち、画面復帰後は地図曲に戻す", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const code = source.slice(source.indexOf("let track, captureMusic"), source.indexOf("function syncMusic()"));
  const state = game.newGame();
  const context = { state, Game: game, panel: { open: false, dataset: {} },
    MOD: { music: { battle: "battle", map: "map", town: "town" } } };
  vm.createContext(context);
  vm.runInContext(code, context);
  assert.equal(vm.runInContext("musicSource()", context), "map");
  vm.runInContext("captureMusic = true", context);
  assert.equal(vm.runInContext("musicSource()", context), "battle");
  state.muted = true;
  assert.equal(vm.runInContext("musicSource()", context), null);
  state.muted = false;
  vm.runInContext("captureMusic = false", context);
  assert.equal(vm.runInContext("musicSource()", context), "map");
});

test("捕獲成功音は成功演出の開始に合わせ、アニメーション省略・中断時も一度だけ鳴る", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "battle.js"), "utf8");
  const code = source.slice(source.indexOf("  function captureEffect("), source.indexOf("  function animate("));
  for (const mode of ["normal", "cancelled", "reduced"]) {
    let start, finish, cancel;
    const sounds = [];
    const finished = new Promise((resolve, reject) => { finish = resolve; cancel = reject; });
    const fx = {
      setAttribute() {},
      querySelector: () => ({ addEventListener: (_, listener) => { start = listener; } }),
      getAnimations: () => mode === "reduced" ? [] : [{ finished }],
    };
    const context = {
      document: { createElement: () => fx }, field: { append() {} }, foe: { classList: { add() {} } },
      icon: () => "", playSound: name => sounds.push(name),
    };
    vm.createContext(context);
    vm.runInContext(code, context);
    const result = vm.runInContext("captureEffect(true)", context);
    assert.deepEqual(sounds, []);
    if (mode === "normal") {
      start();
      assert.deepEqual(sounds, ["caught"]);
      finish();
    } else if (mode === "cancelled") cancel(new Error("animation cancelled"));
    await result;
    assert.deepEqual(sounds, ["caught"]);
  }
});

test("本編とEXの野生119種を設定確率で抽選し、捕獲不可の領主と贈り物は出ない", () => {
  const found = new Set();
  for (const region of game.areas) {
    for (const table of Object.values(region.encounters)) {
      const counts = new Map();
      for (let i = 0; i < 100; i++) {
        const id = game.encounter(table, (i + 0.5) / 100);
        found.add(id);
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      assert.deepEqual([...counts], table.map(({ id, weight }) => [id, weight]));
    }
  }
  assert.equal(found.size, 119);
  const possible = new Set([...found, game.giftId, ...game.areas.map(area => area.boss)]);
  for (const { parents, child } of game.recipes) {
    assert.ok(parents.every(id => possible.has(id)));
    possible.add(child);
  }
  assert.equal(possible.size, game.monsters.length);
  for (const { id, exclusive, gift, bossOnly } of game.monsters) {
    assert.equal(found.has(id), !exclusive && !gift && !bossOnly);
  }
  const old = startBoss(5);
  old.battle = null;
  assert.ok(game.visit(old, game.areas[5].start + 5, 0, 0, 0));
  old.battle.foe.id = game.areas[5].boss;
  old.battle.foe.hp = old.battle.total = game.maxHp(old.battle.foe);
  old.friends[old.battle.foe.id] = { ...old.battle.foe };
  old.caught.push(old.battle.foe.id);
  game.upgradeSave(old);
  assert.ok(!old.caught.includes(game.areas[5].boss));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(old))));
});

test("未開通の道、撤退、放置での全滅では先へ進めない。同戦力は直撃３回で倒れる", () => {
  const s = game.newGame();
  for (const point of [3, 6, 14, 15, 56]) assert.equal(game.visit(s, point), false);
  game.visit(s, 2, 0, 0, 0);
  assert.equal(game.act(s, "flee").event, "escape");
  assert.equal(game.advance(s, game.escapeDelay, 0)[0].event, "flee");
  assert.equal(game.reachable(s, 3), false);
  game.visit(s, 1, 0, 0, 0);
  for (let i = 0; i < 2; i++) {
    const [event] = game.advance(s, game.remaining(s.battle));
    assert.equal(event.event, "enemy");
    assert.ok(event.damage > 0);
  }
  assert.equal(game.advance(s, game.remaining(s.battle))[0].event, "lost");
  assert.equal(s.point, 0);
  assert.equal(game.ratio(game.lead(s)), 1);
  assert.equal(game.reachable(s, 3), false);
});

test("撤退は取消可能で、３秒後の成否を再開後も判定する。準備中も回避できる", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  game.act(s, "flee");
  game.advance(s, 1200);
  assert.equal(game.act(s, "flee").event, "cancel");
  assert.deepEqual(game.advance(s, 1800, 0), []);
  assert.equal(game.act(s, "flee").event, "escape");
  assert.equal(game.act(s, "attack").event, "blocked");
  game.advance(s, 2500);
  assert.equal(game.react(s, game.direction(s.battle)).defense, "dodge");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.equal(game.advance(restored, 499, 0)[0].damage, 0);
  assert.equal(game.advance(restored, 1, .65)[0].event, "trapped");
  assert.equal(game.unavailable(restored, "attack"), "");
  assert.deepEqual(game.advance(s, 500, .649).map(e => e.event), ["enemy", "flee"]);
  assert.equal(s.point, 0);
  assert.equal(s.battle, null);
});

test("撤退率は先頭の味方の戦力差で上がり、２以上高ければ確実", () => {
  for (const [rank, foeRank, rate] of [[0, 1, 65], [0, 0, 65], [1, 0, 83], [2, 0, 100]]) {
    for (const [roll, event] of [[(rate - 0.1) / 100, "flee"], [rate / 100, "trapped"]]) {
      if (roll >= 1) continue;
      const s = game.newGame();
      s.friends[1].rank = rank;
      game.visit(s, 2, 0, 0, 0);
      s.battle.foe.rank = foeRank;
      assert.equal(game.escapeRate(s), rate);
      game.act(s, "flee");
      assert.equal(game.advance(s, game.escapeDelay, roll)[0].event, event);
    }
  }
  const s = game.newGame();
  s.friends[2] = { id: 2, rank: 2, prefix: 0, hp: 1 };
  s.party.push(2);
  s.seen.push(2);
  game.visit(s, 2, 0, 0, 0);
  s.friends[1].hp = 1;
  game.advance(s, game.remaining(s.battle) - game.escapeDelay);
  game.act(s, "flee");
  assert.deepEqual(game.advance(s, game.escapeDelay, .99).map(e => e.event), ["enemy", "flee"]);
});

test("致死攻撃と撤退の同時刻は全滅、着弾より１ミリ秒早ければ撤退", () => {
  for (const lead of [0, 1]) {
    const s = game.newGame();
    game.visit(s, 1, 0, .999, 0);
    game.advance(s, game.remaining(s.battle) - game.escapeDelay - lead);
    game.act(s, "flee");
    assert.deepEqual(game.advance(s, 5000, 0).map(e => e.event), [lead ? "flee" : "lost"]);
    assert.ok(game.canResume(s));
  }
});

test("全滅時は自動交代前の出撃順に戻り、戦闘中セーブからも復元できる", () => {
  const s = game.newGame();
  for (const id of [2, 3]) {
    const unit = { id, rank: 0, prefix: 0, hp: 1 };
    s.friends[id] = unit;
    s.seen.push(id);
    s.party.push(id);
  }
  s.friends[1].hp = 1;
  assert.ok(game.visit(s, 2, 0, 0, 0));
  assert.equal(game.advance(s, game.remaining(s.battle))[0].event, "enemy");
  assert.deepEqual(s.party, [2, 1, 3]);
  const resumed = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(resumed));
  assert.equal(game.advance(resumed, game.remaining(resumed.battle))[0].event, "enemy");
  assert.deepEqual(resumed.party, [3, 1, 2]);
  assert.equal(game.advance(resumed, game.remaining(resumed.battle))[0].event, "lost");
  assert.deepEqual(resumed.party, [1, 2, 3]);
  assert.ok(resumed.party.every(id => resumed.friends[id].hp === game.maxHp(resumed.friends[id])));
  assert.ok(game.canResume(resumed));

  const legacy = structuredClone(s);
  delete legacy.battle.partyOrder;
  game.upgradeSave(legacy);
  assert.deepEqual(legacy.battle.partyOrder, [2, 1, 3]);
  assert.ok(game.canResume(legacy));
  legacy.battle.partyOrder = [2, 2, 3];
  assert.equal(game.canResume(legacy), false);
});

test("領主の形態変化を挟んで全滅しても戦闘前の出撃順に戻る", () => {
  const s = startBoss(4);
  s.battle = null;
  for (const id of [2, 3]) {
    s.friends[id] = { id, rank: 0, prefix: 0, hp: 1 };
    s.seen.push(id);
    s.party.push(id);
  }
  s.friends[1].hp = 1;
  assert.ok(game.visit(s, s.point + 6));
  assert.equal(game.advance(s, game.remaining(s.battle))[0].event, "enemy");
  assert.deepEqual(s.party, [2, 1, 3]);
  s.battle.foe.hp = 1;
  waitFor(s, "attack");
  assert.equal(play(s, "attack").event, "phase");
  assert.deepEqual(s.battle.partyOrder, [1, 2, 3]);
  assert.ok(game.canResume(s));
  while (s.battle) game.advance(s, game.remaining(s.battle));
  assert.deepEqual(s.party, [1, 2, 3]);
});

test("戦力差２は直撃一発で敗北。格上にも威力は大幅に下がるがとどめを刺せる", () => {
  const s = game.newGame();
  game.reforge(s, 1, .99);
  game.visit(s, 2, 0, 0.999, 0);
  const copy = structuredClone(s);
  assert.equal(game.advance(copy, game.remaining(copy.battle))[0].event, "lost");
  const equal = structuredClone(s);
  equal.battle.foe.rank = 0;
  assert.ok(play(s, "attack").damage < play(equal, "attack").damage / 2);
  let hit;
  for (let i = 0; s.battle && i < 12; i++) {
    waitFor(s, "attack");
    hit = play(s, "attack");
  }
  assert.equal(hit.event, "win");
  assert.equal(s.friends[6], undefined);
  recruit(s, 2, 0, .999);
  assert.ok(game.setLead(s, 6));
  assert.equal(game.strength(game.lead(s)), 3);
});

test("連続噛みつきの各拍は別判定。途中再開でも攻撃時計が進み、かすりと空振りは減衰", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  const deadline = s.battle.hitAt;
  game.act(s, "fang");
  assert.equal(game.act(s, "attack").event, "blocked");
  game.advance(s, 800);
  const first = game.react(s, "tap");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  game.advance(restored, 720);
  const late = game.react(restored, "tap");
  assert.ok(late.damage > 0 && late.damage < first.damage);
  const [miss] = game.advance(restored, 600);
  assert.equal(miss.damage, 0);
  const b = restored.battle;
  assert.equal(b.foe.hp, b.total - first.damage - late.damage);
  assert.equal(b.hitAt, deadline);
  assert.equal(b.action, null);
  game.advance(restored, 400);
  assert.equal(game.act(restored, "fang").event, "blocked");
  assert.ok(game.cooldown(b, "fang") > 0);
  game.advance(restored, game.cooldown(b, "fang"));
  assert.equal(game.cooldown(b, "fang"), 0);
});

test("壊れたセーブや開通地点を飛ばしたデータは復元しない", () => {
  const s = game.newGame();
  game.visit(s, 1, 0.75, 0, 0);
  game.act(s, "attack");
  assert.ok(game.canResume(s));
  for (const invalid of [{ ready: [] }, { foe: { ...s.battle.foe, hp: 0 } }, { hitAt: 0 },
    { action: { ...s.battle.action, move: "burst" } }, { point: 17 }, { escapeAt: 100 },
    { foe: { ...s.battle.foe, prefix: 99 } }, { ready: { flee: 200 } },
    { catchFailures: -1 }, { catchFailures: 11 }]) {
    assert.equal(game.canResume({ ...s, battle: { ...s.battle, ...invalid } }), false);
  }
  assert.equal(game.canResume({ ...s, visited: [0, 14] }), false);
  assert.equal(game.canResume({ ...s, friends: {} }), false);
  assert.equal(game.canResume({ ...s, echo: 3 }), false);
  assert.equal(game.canResume({ ...s, candidate: game.lead(s) }), false);
});

test("公開済みの戦闘セーブは二つ名を補い、手加減を解除。野生でも出る子は未合成のまま", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  game.act(s, "attack");
  s.battle.action.move = "soft";
  s.seen.push(12, 101);
  delete s.battle.foe.prefix;
  delete s.battle.escapeAt;
  delete s.battle.chargingArt;
  delete s.battle.burnDamage;
  delete s.battle.catchFailures;
  delete s.friends[1].prefix;
  delete s.candidate;
  delete s.echo;
  delete s.fused;
  delete s.caught;
  delete s.giftReceived;
  game.upgradeSave(s);
  assert.ok(game.canResume(s));
  assert.equal(s.battle.action, null);
  assert.equal(s.battle.catchFailures, 0);
  assert.deepEqual(s.fused, [101]);
  assert.deepEqual(s.caught, [1, 12]);
  assert.equal(game.act(s, "attack").event, "start");
  game.upgradeSave(s);
  assert.equal(s.battle.action.move, "attack");
});

test("旧版の領主戦は残りHPの割合を保ち、再開後に再び補正されない", () => {
  const s = startBoss(0);
  const { battle } = s;
  const max = battle.total;
  battle.total = 202;
  battle.foe.hp = 101;
  delete s.caught;
  game.upgradeSave(s);
  assert.ok(game.canResume(s));
  assert.equal(battle.foe.hp, Math.round(max / 2));
  play(s, "attack");
  const remaining = battle.foe.hp;
  game.upgradeSave(s);
  assert.equal(battle.foe.hp, remaining);
});

test("方向と時刻で回避、軽減、ジャスト防御が変わる。早押しの連打は無効", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  function damage(input, before, original = s) {
    const copy = structuredClone(original);
    game.advance(copy, game.remaining(copy.battle) - before);
    game.react(copy, input);
    assert.equal(game.react(copy, "guard").event, "blocked");
    return game.advance(copy, before)[0].damage;
  }
  const side = game.direction(s.battle);
  const failed = damage("guard", 720);
  assert.equal(damage(side, 320), 0);
  assert.equal(damage(side === "left" ? "right" : "left", 100), failed);
  const tracking = startBoss(3);
  const unguarded = structuredClone(tracking);
  const full = game.advance(unguarded, game.remaining(unguarded.battle))[0].damage;
  assert.ok(damage("guard", 300, tracking) > 0 && damage("guard", 300, tracking) < full);
  assert.equal(damage("guard", 80, tracking), 0);
  game.advance(s, 3500);
  assert.equal(game.act(s, "fang").event, "blocked");
  assert.equal(game.act(s, "attack").event, "start");
});

test("吸命は長押しを合わせた時だけ回復し、押したままでも時間切れになる", () => {
  const s = game.newGame();
  game.visit(s, 1, 0, 0, 0);
  game.advance(s, game.remaining(s.battle));
  const hp = game.lead(s).hp;
  const copy = structuredClone(s);
  const hit = play(s, "drain");
  assert.equal(game.lead(s).hp, hp + Math.ceil(hit.damage / 2));
  game.act(copy, "drain");
  game.advance(copy, 1150);
  game.react(copy, "hold");
  const held = structuredClone(copy);
  game.advance(copy, 200);
  assert.equal(game.react(copy, "release").damage, 0);
  assert.equal(game.lead(copy).hp, hp);
  assert.deepEqual(game.advance(held, 4000).map(e => e.event), ["beat", "enemy"]);
  assert.equal(held.battle.foe.hp, held.battle.total);
});

test("攻撃と捕獲はそれぞれ再使用待ち。捕獲には弱体化が必要で、失敗でも石を消費する", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  const stones = s.stone;
  assert.equal(game.act(s, "soft").event, "blocked");
  assert.equal(game.act(s, "catch").event, "blocked");
  assert.equal(s.stone, stones);
  play(s, "attack");
  assert.equal(game.act(s, "attack").event, "blocked");
  assert.ok(game.cooldown(s.battle, "attack") > game.remaining(s.battle));
  play(s, "drain", -200);
  assert.ok(game.cooldown(s.battle, "drain") > game.cooldown(s.battle, "attack"));
  waitFor(s, "catch");
  assert.equal(game.act(s, "catch", null, 0.99).event, "command");
  assert.equal(s.stone, stones - 1);
  game.advance(s, 650);
  assert.equal(game.act(s, "catch", null, 0).event, "blocked");
  assert.equal(s.stone, stones - 1);
  waitFor(s, "catch");
  assert.equal(game.act(s, "catch", null, 0).event, "caught");
  assert.deepEqual(s.party, [1, 6]);
  assert.ok(game.reachable(s, 3));
});

test("同じ残りHPの割合なら、戦力が高いほど捕獲しづらい。瀕死でも確実ではない", () => {
  const rates = hp => [1, 36, 56, 76, 96, 121].map(id => game.catchRate({ total: 100, foe: { id, rank: 0, hp } }));
  const low = rates(1);
  for (const [i, rate] of rates(50).entries()) {
    assert.ok(rate > 0 && rate < low[i] && low[i] < 100);
    if (i) assert.ok(low[i] < low[i - 1]);
  }
});

test("回避攻撃は防御できず、早押しはやり直せない", () => {
  for (const remaining of [100, 600]) {
    const s = game.newGame();
    game.visit(s, 2, 0, 0, 0);
    game.advance(s, game.remaining(s.battle) - remaining);
    assert.equal(game.incoming(s.battle).mode, "dodge");
    const result = game.react(s, game.direction(s.battle));
    assert.equal(result.defense, remaining === 100 ? "dodge" : undefined);
    assert.equal(game.react(s, "guard").event, "blocked");
    assert.equal(s.battle.defense, remaining === 100 ? "dodge" : "miss");
  }
});

test("踏破済みの狩場から撤退するとその場に留まり、未踏破なら移動も解放もしない", () => {
  for (const cleared of [false, true]) {
    const s = game.newGame();
    if (cleared) {
      recruit(s, 2);
      assert.ok(game.visit(s, 0));
    }
    assert.ok(game.visit(s, 2, 0, 0, 0));
    assert.equal(game.act(s, "flee").event, "escape");
    assert.equal(game.advance(s, game.escapeDelay, 0).at(-1).event, "flee");
    assert.equal(s.point, cleared ? 2 : 0);
    assert.equal(s.visited.includes(2), cleared);
    assert.ok(game.canResume(s));
  }
});

test("未捕獲の案内は狩場の出現表と捕獲履歴を使い、未開通の情報は出さない", () => {
  const s = game.newGame();
  assert.equal(game.uncaughtAt(s, 1).length, 4);
  assert.equal(game.uncaughtAt(s, 0).length, 0);
  assert.equal(game.uncaughtAt(s, game.regions[1].start + 1).length, 0);
  const entry = game.uncaughtAt(s, 1)[0];
  s.caught.push(entry.id);
  assert.equal(s.friends[entry.id], undefined);
  assert.ok(!game.uncaughtAt(s, 1).some(e => e.id === entry.id));
  assert.equal(game.uncaughtAt(s, 1).length, 3);
});

test("図鑑の進捗は捕獲・合成・贈り物の履歴を数え、領主と未開放領域は含めない", () => {
  const s = game.newGame();
  recruit(s, 1, .45);
  recruit(s, 2);
  assert.equal(game.catalogCount(s), 3);
  assert.ok(game.visit(s, 0));
  assert.ok(game.fuse(s, 12, 0));
  assert.equal(game.catalogCount(s), 4);
  assert.ok(game.catalog(s).some(m => m.id === 12));
  assert.ok(!s.friends[1] && !s.friends[6]);
  const restored = JSON.parse(JSON.stringify(s));
  game.upgradeSave(restored);
  assert.equal(game.catalogCount(restored), 4);

  const complete = startBoss(5);
  complete.caught = game.monsters.filter(m => !m.exclusive && !m.gift && !m.bossOnly).map(m => m.id);
  complete.fused = [...new Set(game.recipes.map(r => r.child))];
  complete.giftReceived = true;
  assert.equal(game.catalogCount(complete), 127);
  complete.visited.push(game.areas[5].start + 6);
  complete.friends[game.areas[5].boss] = { id: game.areas[5].boss };
  assert.equal(game.catalogCount(complete), 127);
  assert.equal(game.catalog(complete).length, 127);
  complete.echo = 0;
  assert.equal(game.catalogCount(complete), 106);
});

test("ラスボスは野生種と別IDで、旧ボス戦のセーブも引き継ぐ", () => {
  const state = startBoss(4);
  const bossId = game.regions.at(-1).boss;
  assert.notEqual(bossId, 100);
  assert.equal(game.species(bossId).name, "星蝕の覇眼王");
  assert.equal(game.species(100).name, "無明の星竜");
  assert.ok(game.catalog(state).some(m => m.id === 100));
  assert.ok(!game.catalog(state).some(m => m.id === bossId));

  const old = startBoss(4);
  old.battle.foe.id = 100;
  old.seen = old.seen.filter(id => id !== bossId);
  if (!old.seen.includes(100)) old.seen.push(100);
  game.upgradeSave(old);
  assert.equal(old.battle.foe.id, bossId);
  assert.ok(old.seen.includes(bossId));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(old))));
});

test("図鑑は領主を除外して後続を再採番し、贈り物も番号付きで表示する", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const code = source.slice(source.indexOf("let dexPage ="), source.indexOf("function achievements()"));
  const state = startBoss(5);
  const boss = game.areas[5].boss;
  state.friends[boss] = { id: boss, rank: 0 };
  state.caught.push(boss);
  let title = "", html = "";
  const context = { state, Game: game, world: () => game.world(state),
    catalogSize: () => game.catalog(state).length, icon: () => "", pet: () => "",
    sheet: (heading, content) => { title = heading; html = content; } };
  vm.createContext(context);
  vm.runInContext(code + "\ndex(5);", context);
  assert.match(title, /\/ 127$/);
  assert.match(html, /data-id="121"/);
  assert.doesNotMatch(html, /data-id="122"/);
  assert.match(html, /data-id="123">\s*<small>122<\/small>/);
  assert.match(html, /data-id="128">\s*<small>127<\/small>/);
  assert.doesNotMatch(html, /data-id="129"/);
  state.giftReceived = true;
  state.seen.push(game.giftId);
  vm.runInContext("dex(4);", context);
  assert.match(html, /data-id="127"/);
  assert.match(html, /data-id="127">\s*<small>126<\/small>/);
  assert.match(html, /data-id="100">\s*<small>100<\/small>/);
  assert.doesNotMatch(html, /data-id="129"/);
  assert.match(html, /灯紡ぎの雛/);
  vm.runInContext("details(127);", context);
  assert.match(title, /No\.126　灯紡ぎの雛/);
});

test("野生戦の討伐・捕獲と領主撃破の金額は従来の1.5倍", () => {
  for (const rankRoll of [0, .98, .999]) {
    for (const caught of [false, true]) {
      const s = game.newGame();
      game.visit(s, 2, 0, rankRoll, 0);
      const rank = s.battle.foe.rank, gold = s.gold;
      s.battle.foe.hp = 1;
      const result = caught ? game.act(s, "catch", null, 0) : play(s, "attack");
      assert.equal(result.event, caught ? "caught" : "win");
      assert.equal(s.gold - gold, 60 * (1 + rank));
    }
  }
  const s = startBoss(0), gold = s.gold;
  s.battle.foe.hp = 1;
  assert.equal(play(s, "attack").event, "clear");
  assert.equal(s.gold - gold, 300);
});

test("後半の３連撃は回避・防御・上回避の順。早押しと再開後の判定", () => {
  const s = startBoss(4);
  const b = s.battle;
  assert.ok(game.guardWindow(b) < game.timing.guard);
  assert.equal(game.incoming(b).mode, "dodge");
  game.advance(s, game.remaining(b) - 200);
  assert.equal(game.act(s, "guard").event, "blocked");
  evade(s);
  assert.equal(game.act(s, "attack").event, "blocked");
  assert.equal(game.incoming(b).mode, "guard");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  game.advance(restored, game.remaining(restored.battle) - 100);
  assert.equal(game.react(restored, game.direction(restored.battle)).text, "回避不能！");
  assert.equal(game.advance(restored, 100)[0].event, "lost");
  evade(s);
  assert.equal(game.direction(b), "up");
  evade(s);
  game.advance(s, game.remaining(b) - game.timing.warning - 500);
  assert.equal(game.canDefend(b), false);
  game.advance(s, 500);
  assert.ok(game.canDefend(b));
  assert.equal(game.react(s, "guard").text, "早すぎる！");
  assert.equal(game.advance(s, game.remaining(b))[0].event, "lost");
});

test("変更した魔物の戦力と旧戦闘・候補データを引き継ぐ", () => {
  for (const [id, power] of [[game.ultimateId, 22], [126, 21], [118, 17]]) {
    assert.equal(game.strength({ id, rank: 0, prefix: 0 }), power);
  }
  const s = startBoss(5);
  s.battle = null;
  assert.ok(game.visit(s, game.areas[5].start + 7, .9, 0, 0));
  assert.equal(s.battle.foe.id, 118);
  const b = s.battle, newMax = b.total;
  b.total = newMax + 24;
  b.foe.hp = Math.floor(b.total / 2);
  const expectedHp = Math.round(newMax * b.foe.hp / b.total);
  game.upgradeSave(s);
  assert.equal(b.total, newMax);
  assert.equal(b.foe.hp, expectedHp);
  assert.ok(game.canResume(s));
  game.upgradeSave(s);
  assert.equal(b.foe.hp, expectedHp);

  s.battle = null;
  for (const [id, increase] of [[118, -3], [126, 2]]) {
    const unit = { id, rank: 0, prefix: 0 };
    unit.hp = game.maxHp(unit) - increase * 8;
    s.friends[id] = { ...unit };
    if (!s.seen.includes(id)) s.seen.push(id);
    s.candidate = { ...unit };
    game.upgradeSave(s);
    assert.equal(s.candidate.hp, game.maxHp(unit));
    assert.equal(s.friends[id].hp, Math.min(unit.hp, game.maxHp(unit)));
    assert.ok(game.canResume(s));
  }
});

test("ディレイなしで予兆は常に着弾1450ms前、大技と連撃は維持", () => {
  for (const [area, phase] of [[1, 0], [4, 1], [4, 3], [5, 1], [5, 3]]) {
    const s = startBoss(area), b = s.battle;
    b.phase = phase;
    for (let swing = 1; swing <= 24; swing++) {
      b.swings = swing;
      const attack = game.incoming(b);
      assert.ok(["dodge", "guard"].includes(attack.mode));
      assert.equal(attack.delay, undefined);
      assert.equal(game.interval(b), attack.step > 1 ?
        1450 - area * 100 - Math.max(0, phase - 1) * 60 : phase ? 4500 - phase * 200 : 4800);
      b.hitAt = b.time + game.timing.warning + 1;
      assert.equal(game.windingUp(b), false);
      b.hitAt--;
      assert.equal(game.windingUp(b), true);
      assert.equal(game.charged(b), phase > 0 && (!!attack.heavy || swing % 3 === 2));
    }
  }
});

test("旧EX戦から第３形態へ進み、４連撃をしのいで初めて領主撃破になる", () => {
  const s = startBoss(5);
  const { gold } = s;
  const { point } = s.battle;
  for (const [oldHp, move] of [[1300, "attack"], [1500, "fang"]]) {
    const b = s.battle, max = b.total;
    b.total = oldHp;
    b.foe.hp = oldHp / 2;
    b.burn = 1;
    b.burnDamage = oldHp / 10;
    game.upgradeSave(s);
    assert.ok(game.canResume(s));
    assert.equal(b.foe.hp, max / 2);
    b.foe.hp = 1;
    assert.equal(play(s, move).event, "phase");
    assert.equal(s.gold, gold);
    assert.ok(!s.visited.includes(point));
  }
  const resumed = JSON.parse(JSON.stringify(s));
  game.upgradeSave(resumed);
  assert.ok(game.canResume(resumed));
  assert.equal(resumed.battle.phase, 3);
  for (const input of ["left", "up", "guard", "right"]) {
    game.advance(resumed, game.remaining(resumed.battle) - 100);
    assert.equal(game.react(resumed, input).defense, input === "guard" ? "parry" : "dodge");
    assert.equal(game.advance(resumed, 100)[0].damage, 0);
  }
  resumed.battle.foe.hp = 1;
  assert.equal(play(resumed, "attack").event, "clear");
  assert.ok(resumed.visited.includes(point));
  assert.ok(resumed.gold > gold);
});

test("星蝕には異なる技が必要。形態変化で発動した技の再使用待ちは消えない", () => {
  const s = startBoss(4);
  play(s, "attack");
  waitFor(s, "attack");
  play(s, "attack");
  assert.equal(game.act(s, "burst").event, "blocked");
  waitFor(s, "fang");
  play(s, "fang");
  waitFor(s, "burst");
  s.battle.foe.hp = 1;
  assert.equal(play(s, "burst").event, "phase");
  assert.ok(game.cooldown(s.battle, "burst") > game.remaining(s.battle));
});

test("交代と霊薬は個別に再使用待ちになり、交代してもリセットされない", () => {
  const s = game.newGame();
  recruit(s, 2);
  game.visit(s, 1, 0, 0, 0);
  game.lead(s).hp = s.friends[6].hp = 1;
  assert.equal(game.act(s, "potion").event, "command");
  game.advance(s, 650);
  assert.equal(game.act(s, "swap", 6).event, "command");
  game.advance(s, 650);
  assert.equal(game.act(s, "swap", 1).event, "blocked");
  assert.equal(game.act(s, "potion").event, "blocked");
  assert.ok(game.canResume(s));
  evade(s);
  assert.equal(game.unavailable(s, "swap"), "");
  assert.equal(game.act(s, "potion").event, "blocked");
  game.advance(s, 1600);
  assert.equal(game.act(s, "potion").event, "command");
});

test("再捕獲した個体を保存・比較でき、等級や二つ名を問わずどちらも選べる", () => {
  const s = game.newGame();
  const initial = { ...game.lead(s) };
  recruit(s, 1, 0.45);
  const normal = { ...s.friends[2] };
  capture(s, 1, 0.45, 0.98, 0.99);
  assert.deepEqual(s.friends[2], normal);
  assert.equal(game.visit(s, 0), false);
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.ok(game.choose(s, "old"));
  assert.deepEqual(s.friends[2], normal);
  assert.ok(game.choose(restored, "new"));
  assert.equal(restored.friends[2].rank, 1);
  assert.equal(game.nameOf(restored.friends[2]), "神威の墓守の影");
  assert.equal(game.choose(restored, "old"), false);
  assert.ok(game.canResume(restored));
  assert.deepEqual(game.lead(s), initial);
  assert.deepEqual(s.party, [1, 2]);
});

test("二つ名は最大HP・与ダメージ・被ダメージに反映され、町の鍛え直しは等級とHP割合を保つ", () => {
  const s = game.newGame();
  recruit(s, 2, 0, .98, .26);
  assert.ok(game.setLead(s, 6));
  assert.equal(game.reforge(s, 6, .99), false);
  game.visit(s, 0);
  const unit = game.lead(s);
  unit.hp = Math.round(game.maxHp(unit) / 2);
  const gold = s.gold;
  const poor = structuredClone(s);
  assert.equal(game.prefix(unit).name, "粗悪な");
  assert.ok(game.reforge(s, 6, .99));
  assert.equal(unit.rank, 1);
  assert.equal(s.gold, gold - 80);
  assert.ok(Math.abs(game.ratio(unit) - .5) < .02);
  assert.ok(game.maxHp(unit) > game.maxHp(game.lead(poor)));
  s.gold = 79;
  assert.equal(game.reforge(s, 6, 0), false);
  assert.equal(game.prefix(unit).name, "神威の");
  function fight(state) {
    game.visit(state, 1, 0, 0, 0);
    const attack = play(state, "attack").damage;
    const hit = game.advance(state, game.remaining(state.battle))[0].damage;
    return { attack, hit };
  }
  const weak = fight(poor), strong = fight(s);
  assert.ok(strong.attack > weak.attack);
  assert.ok(strong.hit < weak.hit);
});

test("合成は先頭を含む親２体を消費し、ランダムな二つ名を持つ合成限定種を登録する", () => {
  const s = game.newGame();
  assert.equal(game.fuse(s, 12), false);
  recruit(s, 2);
  assert.equal(game.fuse(s, 12), false);
  game.visit(s, 0);
  assert.ok(game.fuse(s, 12, 0));
  assert.equal(game.fuse(s, 12), false);
  assert.deepEqual(s.party, [12]);
  assert.ok(!s.friends[1] && !s.friends[6]);
  assert.deepEqual(s.caught, [1, 6]);
  recruit(s, 1, 0.45);
  game.visit(s, 0);
  assert.ok(game.fuse(s, 101, .60));
  assert.ok(s.seen.includes(101));
  assert.deepEqual(s.fused, [12, 101]);
  assert.ok(!s.friends[2] && !s.friends[12]);
  assert.equal(game.nameOf(game.lead(s)), "堅牢な灯翼の狼");
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
});

test("野生の子を捕獲しても合成先は未発見。合成後の比較と控え補充で先頭や枠が重複しない", () => {
  const s = game.newGame();
  recruit(s, 2);
  game.visit(s, 3);
  recruit(s, 11, .70);
  recruit(s, 1, .45);
  recruit(s, 1, .75);
  assert.deepEqual(s.fused, []);
  assert.equal(s.friends[12].id, 12);
  s.friends[12].hp = 0;
  game.visit(s, 0);
  assert.ok(game.fuse(s, 12, .99));
  assert.deepEqual(s.fused, [12]);
  assert.deepEqual(s.party, [12, 2, 3]);
  assert.equal(game.reforge(s, 12), false);
  assert.ok(game.canResume(s));
  assert.ok(game.choose(s, "new"));
  assert.equal(game.prefix(game.lead(s)).name, "神威の");
  assert.ok(game.canResume(s));
});

test("ショップ、町での依頼と泉の初回報酬", () => {
  const s = game.newGame();
  s.gold = 39;
  assert.equal(game.buy(s, "stone"), false);
  s.gold++;
  assert.ok(game.buy(s, "stone"));
  assert.equal(s.gold, 0);
  s.gold = 29;
  assert.equal(game.buy(s, "potion"), false);
  s.gold++;
  s.potion--;
  assert.ok(game.buy(s, "potion"));
  assert.equal(s.gold, 0);
  assert.ok(game.quest(s));
  assert.equal(game.quest(s), false);
  recruit(s, 1);
  assert.equal(game.quest(s), false);
  assert.ok(game.visit(s, 0));
  assert.ok(game.quest(s));
  assert.equal(game.quest(s), false);
  const before = s.stone;
  game.lead(s).hp = 1;
  game.visit(s, 3);
  game.visit(s, 3);
  assert.equal(s.stone, before + 2);
  assert.equal(game.ratio(game.lead(s)), 1);
});

test("最初の町を最後に報告しても、報告済みの旧セーブでも、イオの贈り物は一度だけ", () => {
  const s = game.newGame();
  for (const entry of s.journey) Object.assign(entry, { wins: 3, caught: 3, quest: "done" });
  const old = structuredClone(s);
  delete old.caught;
  delete old.giftReceived;
  game.upgradeSave(old);
  assert.ok(game.canResume(old));
  assert.ok(game.claimGift(old));
  s.journey[0].quest = "active";
  assert.equal(game.claimGift(s), false);
  assert.ok(game.quest(s));
  assert.deepEqual(s.friends[game.giftId], old.friends[game.giftId]);
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.equal(game.claimGift(restored), false);
  assert.equal(game.canResume({ ...restored, giftReceived: false }), false);
  restored.journey[4].quest = "active";
  assert.equal(game.canResume(restored), false);
});

test("２つの封印の先だけ狩場の抽選になる。希少種・伝説種の出現率を別々に検証", () => {
  const s = game.newGame();
  recruit(s, 1);
  game.visit(s, 3);
  recruit(s, 11);
  const before = s.stone;
  assert.equal(game.visit(s, 9), false);
  assert.equal(game.unseal(s, 9, [1, 0, 2]), false);
  assert.equal(game.visit(s, 10), false);
  assert.ok(game.unseal(s, 9, [0, 1, 2]));
  assert.equal(game.unseal(s, 9, [0, 1, 2]), false);
  assert.equal(s.stone, before + 2);
  assert.equal(game.unseal(s, 8, [0]), false);
  assert.equal(game.reachable(s, 13), false);
  assert.ok(game.unseal(s, 8, solveSudoku(0)));
  function distribution(point) {
    const counts = [0, 0, 0];
    for (let i = 0; i < 1000; i++) {
      game.visit(s, point, 0, (i + 0.5) / 1000);
      counts[s.battle.foe.rank]++;
      game.act(s, "flee");
      game.advance(s, game.escapeDelay, 0);
    }
    return counts;
  }
  assert.deepEqual(distribution(1), [970, 28, 2]);
  assert.deepEqual(distribution(10), [800, 150, 50]);
  assert.deepEqual(distribution(13), [800, 150, 50]);
});

test("呪印は次の技だけを強化し、霜縛は正しいスワイプで次の攻撃を止める", () => {
  const s = game.newGame();
  recruit(s, 1, 0.45);
  game.setLead(s, 2);
  game.visit(s, 2, 0, 0.98, 0);
  assert.equal(game.act(s, "fang").event, "blocked");
  play(s, "mark");
  const copy = structuredClone(s);
  copy.battle.marked = false;
  const hp = game.lead(s).hp;
  assert.ok(play(s, "frost").damage > play(copy, "frost").damage);
  assert.equal(s.battle.marked, false);
  game.advance(s, game.remaining(s.battle) - 100);
  assert.equal(game.react(s, "guard").event, "blocked");
  assert.equal(game.advance(s, 100)[0].frozen, true);
  assert.equal(game.lead(s).hp, hp);
  game.advance(s, game.remaining(s.battle));
  assert.ok(game.lead(s).hp < hp);
});

test("霊壁で被害を軽減でき、逆鱗は傷が深いほど強い", () => {
  const s = game.newGame();
  recruit(s, 1, 0.75);
  game.setLead(s, 3);
  game.visit(s, 2, 0.93, 0.98, 0);
  const exposed = structuredClone(s);
  play(s, "ward");
  play(exposed, "attack");
  for (const sample of [s, exposed]) game.advance(sample, game.remaining(sample.battle));
  assert.ok(game.lead(s).hp > game.lead(exposed).hp);
  assert.ok(play(s, "rage").damage < play(exposed, "rage").damage);
});

test("鬼火は再開後も続き、月祷で回復でき、燃焼だけでは捕獲対象を倒さない", () => {
  const s = game.newGame();
  recruit(s, 1);
  game.visit(s, 3);
  recruit(s, 11);
  recruit(s, 5, 0.45);
  game.setLead(s, 17);
  game.visit(s, 1, 0.45, 0, 0);
  assert.equal(game.act(s, "prayer").event, "blocked");
  play(s, "flame");
  const resumed = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(resumed));
  game.advance(resumed, game.remaining(resumed.battle));
  assert.ok(resumed.battle.foe.hp < s.battle.foe.hp);
  play(resumed, "prayer");
  assert.equal(game.ratio(game.lead(resumed)), 1);
  play(resumed, "attack");
  evade(resumed);
  evade(resumed);
  assert.equal(resumed.battle.burn, 0);
  assert.equal(resumed.battle.foe.hp, 1);
  assert.equal(game.act(resumed, "catch", null, 0.99).event, "command");
  waitFor(resumed, "catch");
  assert.equal(game.act(resumed, "catch", null, 0).event, "caught");
});

function solveSudoku(area) {
  const { size, boxRows, boxCols, clues } = game.areas[area].sudoku;
  const cells = Array.from(clues, Number);
  const digits = Array.from({ length: size }, (_, i) => i + 1);
  const row = i => Math.floor(i / size), col = i => i % size;
  const peers = cells.map((_, i) => cells.map((_, j) => j).filter(j =>
    row(i) === row(j) || col(i) === col(j) ||
    (Math.floor(row(i) / boxRows) === Math.floor(row(j) / boxRows) && Math.floor(col(i) / boxCols) === Math.floor(col(j) / boxCols))));
  const solutions = [];
  function search() {
    let index, choices;
    for (const [i, n] of cells.entries()) {
      if (n) continue;
      const options = digits.filter(d => !peers[i].some(j => cells[j] === d));
      if (!choices || choices.length > options.length) {
        choices = options;
        index = i;
      }
    }
    if (!choices) return solutions.push(cells.slice());
    for (const d of choices) {
      cells[index] = d;
      search();
      cells[index] = 0;
      if (solutions.length > 1) return;
    }
  }
  search();
  assert.equal(solutions.length, 1);
  return solutions[0];
}

test("数独の正解は各祠で異なり、空欄・範囲外・重複・初期数字の変更は不可", () => {
  const answers = new Set();
  for (const [area, { sudoku }] of game.areas.entries()) {
    const solution = solveSudoku(area);
    answers.add(solution.join(""));
    assert.ok(game.solvedSudoku(area, solution));
    const i = sudoku.clues.indexOf("0");
    const sparse = solution.slice();
    delete sparse[i];
    for (const invalid of [sparse, solution.slice(1), solution.with(i, 0), solution.with(i, 1.5),
      solution.with(i, sudoku.size + 1), solution.with(i, solution[i + 1]), solution.map(n => n % sudoku.size + 1)]) {
      assert.equal(game.solvedSudoku(area, invalid), false);
    }
  }
  assert.equal(answers.size, game.areas.length);
});

test("ステージ３以降の封印は６×６数独と５つの印を上限にする", () => {
  const reference = game.regions[2].sudoku;
  for (const area of game.areas.slice(2)) {
    assert.equal(area.sudoku.size, 6);
    assert.equal(area.sudoku.boxRows, 2);
    assert.equal(area.sudoku.boxCols, 3);
    assert.equal([...area.sudoku.clues].filter(n => n === "0").length,
      [...reference.clues].filter(n => n === "0").length);
    assert.equal(area.order.length, 5);
    assert.equal(new Set(area.order).size, 5);
    assert.ok([...area.order].every(symbol => game.runes.slice(0, 5).includes(symbol)));
  }
});

function solveSeals(s, area) {
  const { start, order } = game.areas[area];
  const solution = solveSudoku(area);
  assert.equal(game.unseal(s, start + 8, [...solution, 0, 0]), false);
  assert.ok(game.unseal(s, start + 8, solution));
  const symbols = [...order].map(x => game.runes.indexOf(x));
  assert.deepEqual([...symbols].sort(), Array.from({ length: Math.min(area + 3, 5) }, (_, i) => i));
  assert.ok(game.unseal(s, start + 9, symbols));
}

test("実績は達成される時期に近い順に並び、隠し実績は最後にまとまる", () => {
  const badges = game.achievements(game.newGame());
  assert.ok(badges.every(b => !b.goal.includes("本編")));
  assert.deepEqual(badges.map(b => b.name), [
    "初陣の勝利", "星の石の導き", "新しい命", "灯織りの頼み", "封印破り", "旅の足跡",
    "小さな群れ", "未知の血統", "最初の鐘", "三つの鐘", "霧を越えて", "謎解きの達人",
    "灰鐘の夜明け", "魔物研究家", "百戦錬磨", "眼鏡を割る者",
    "残響の導き", "外神を退けし者", "暁天の産声", "星わたりの旅人", "大図鑑完成",
  ]);
  const firstSecret = badges.findIndex(b => b.secret);
  assert.ok(firstSecret > 0);
  assert.ok(badges.slice(0, firstSecret).every(b => !b.secret));
  assert.ok(badges.slice(firstSecret).every(b => b.secret));
});

test("実績は初期の仲間を初捕獲とせず、捕獲・合成の記録から再開時にも判定する", () => {
  const s = game.newGame();
  const earned = state => game.achievements(state).filter(b => b.earned).map(b => b.name);
  assert.deepEqual(earned(s), []);
  recruit(s, 2);
  assert.deepEqual(earned(s), ["初陣の勝利", "星の石の導き"]);
  assert.ok(game.visit(s, 0));
  assert.ok(game.fuse(s, 12));
  const restored = JSON.parse(JSON.stringify(s));
  const before = structuredClone(restored);
  assert.deepEqual(earned(restored), ["初陣の勝利", "星の石の導き", "新しい命"]);
  assert.equal(game.achievements(restored).find(b => b.name === "小さな群れ").progress, 2);
  assert.deepEqual(restored, before);
});

test("イオの全依頼実績は「眼鏡を割る者」として隠される", () => {
  const state = game.newGame();
  const badge = () => game.achievements(state).find(item => item.name === "眼鏡を割る者");
  assert.equal(badge().secret, true);
  assert.equal(badge().earned, false);
  state.journey.forEach(chapter => { chapter.quest = "done"; });
  assert.equal(badge().earned, true);
});

test("図鑑完成の実績はEXを含む全127種を登録したときに達成する", () => {
  const state = game.newGame();
  const completed = s => game.achievements(s).find(b => b.name === "大図鑑完成");
  const main = game.monsters.filter(m => m.area < 5 && !m.bossOnly);
  const extra = game.monsters.filter(m => m.area === 5 && !m.bossOnly);
  assert.equal(completed(state).secret, true);
  assert.equal(completed(state).earned, false);
  state.caught = main.filter(m => !m.exclusive && !m.gift).map(m => m.id);
  state.fused = main.filter(m => m.exclusive).map(m => m.id);
  state.giftReceived = true;
  assert.equal(completed(state).progress, 106);
  assert.equal(completed(state).earned, false);
  state.caught.push(...extra.filter(m => !m.exclusive && !m.gift).map(m => m.id));
  state.fused.push(...extra.filter(m => m.exclusive).map(m => m.id));
  assert.equal(completed(state).progress, 127);
  assert.equal(completed(state).earned, true);
});

test("全84地点の踏破。封印の難易度はステージ３が上限で、イオの依頼は本編５件で完了する", () => {
  const s = game.newGame();
  game.areas.forEach((r, area) => {
    const id = node => r.start + node;
    if (area === 4) {
      for (const stop of [45, 37, 8]) assert.ok(game.visit(s, stop));
      assert.equal(s.echo, 0);
    }
    if (area === 5) {
      assert.equal(s.visited.length, 70);
      assert.equal(game.world(s).length, 5);
      assert.equal(game.visit(s, id(0)), false);
      for (const stop of [45, 8, 37]) assert.ok(game.visit(s, stop));
      assert.equal(s.echo, 0);
      for (const stop of [45, 28, 37, 37]) assert.ok(game.visit(s, stop));
      assert.equal(s.echo, 2);
      const earnedSecrets = game.achievements(s).filter(b => b.secret && b.earned).map(b => b.name);
      assert.deepEqual(earnedSecrets, ["眼鏡を割る者"]);
      assert.ok(game.canResume(s));
      assert.equal(game.visit(s, id(0)), false);
      assert.ok(game.visit(s, 8));
      assert.equal(game.world(s).length, 6);
      assert.ok(game.extraOpen(s));
    }
    assert.ok(game.visit(s, id(0)));
    assert.equal(game.quest(s), area < 5);
    game.setLead(s, recruit(s, id(1)));
    for (const node of [7, 2, 12]) recruit(s, id(node));
    assert.equal(game.reachable(s, id(11)), false);
    solveSeals(s, area);
    assert.ok(game.visit(s, id(3)));
    for (const node of [11, 10, 13]) recruit(s, id(node));
    game.setLead(s, recruit(s, id(4)));
    game.setLead(s, recruit(s, id(5)));
    if (area === 5) {
      assert.ok(s.friends[game.giftId]);
      recruit(s, id(5), .92);
      assert.ok(game.visit(s, id(0)));
      assert.equal(game.claimGift(s), false);
      assert.ok(game.fuse(s, 118, 0));
      assert.ok(game.fuse(s, 126, 0));
      assert.ok(game.fuse(s, game.ultimateId, 0));
      game.setLead(s, game.ultimateId);
    }
    defeatBoss(s, area);
    assert.equal(game.allQuestsDone(s), area === 5);
    game.visit(s, r.start);
    assert.equal(game.quest(s), area < 5);
    assert.equal(game.allQuestsDone(s), area >= 4);
  });
  assert.equal(new Set(s.visited).size, 84);
  assert.ok(game.visit(s, 37));
  assert.ok(game.visit(s, 0));
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.ok(game.extraOpen(restored));
  const secrets = game.achievements(restored).filter(b => b.secret);
  assert.ok(secrets.filter(b => b.name !== "大図鑑完成").every(b => b.earned));
  assert.equal(secrets.find(b => b.name === "大図鑑完成").earned, false);
  assert.ok(game.allQuestsDone(restored));
  assert.ok(!restored.friends[game.giftId] && !restored.friends[126]);
  assert.equal(game.claimGift(restored), false);
  assert.equal(game.canResume({ ...restored, giftReceived: false }), false);
  assert.equal(game.strength(restored.friends[game.ultimateId]), 22);
  assert.ok(game.strength(restored.friends[game.ultimateId]) >= Math.max(...game.monsters
    .filter(m => !m.bossOnly && m.id !== game.ultimateId).map(m => m.power + (m.exclusive ? 0 : 2))));
});

test("封印を解かずに全５領域を進み、最後の第３形態を倒すまでクリアにならない", () => {
  const s = game.newGame();
  for (const [area, { start }] of game.regions.entries()) {
    assert.ok(game.visit(s, start));
    game.setLead(s, recruit(s, start + 1));
    assert.ok(game.visit(s, start + 3));
    assert.equal(game.visit(s, start + 5), false);
    game.setLead(s, recruit(s, start + 11, .45));
    game.setLead(s, recruit(s, start + 5));
    defeatBoss(s, area);
  }
  assert.equal(game.allQuestsDone(s), false);
  assert.equal(game.extraOpen(s), false);
  assert.ok(game.visit(s, 45));
  assert.ok(game.unseal(s, 37, [2, 0, 4, 3, 1]));
  assert.ok(game.unseal(s, 8, solveSudoku(0)));
  assert.ok(game.extraOpen(s));
  assert.ok(game.canResume(s));
});
