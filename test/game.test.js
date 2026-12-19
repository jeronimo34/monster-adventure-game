"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../game");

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
  game.advance(s, game.remaining(b) - 100);
  assert.equal(game.react(s, game.direction(b)).defense, "dodge");
  assert.equal(game.advance(s, 100)[0].damage, 0);
}

function waitFor(s, move) {
  const b = s.battle;
  while (game.cooldown(b, move) >= game.remaining(b) - game.timing.warning) evade(s);
  game.advance(s, game.cooldown(b, move));
  if (game.unavailable(s, move)) evade(s);
}

function capture(s, point, roll = 0, rankRoll = 0, prefixRoll = 0) {
  assert.ok(game.visit(s, point, roll, rankRoll, prefixRoll));
  const id = s.battle.foe.id;
  for (let i = 0; !game.catchRate(s.battle) && i < 12; i++) {
    waitFor(s, "attack");
    play(s, "attack", -200);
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

function defeatBoss(s, area) {
  const { start } = game.areas[area];
  const next = start + 14;
  assert.equal(game.visit(s, next), false);
  assert.ok(game.visit(s, start + 6));
  assert.equal(game.act(s, "catch").event, "blocked");
  assert.equal(game.act(s, "flee").event, "blocked");
  const phases = new Set();
  let result;
  for (let i = 0; s.battle && i < 50; i++) {
    assert.ok(game.canResume(s));
    assert.equal(game.reachable(s, next), false);
    phases.add(s.battle.phase);
    const move = s.battle.charge === 2 ? "burst" : "attack";
    waitFor(s, move);
    result = play(s, move);
  }
  assert.equal(result.event, "clear");
  assert.deepEqual([...phases], area === 4 ? [1, 2, 3] : area === 5 ? [1, 2] : [1]);
  assert.equal(s.point, start + 6);
  assert.equal(game.reachable(s, next), area < 4);
  assert.equal(game.reachable(s, next + 1), false);
}

test("本編とEXの野生120種を設定確率で抽選し、合成限定種はどの狩場にも出ない", () => {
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
  assert.equal(found.size, 120);
  const possible = new Set(found);
  for (const { parents, child } of game.recipes) {
    assert.ok(parents.every(id => possible.has(id)));
    possible.add(child);
  }
  assert.equal(possible.size, game.monsters.length);
  for (const { id, exclusive } of game.monsters) assert.equal(found.has(id), !exclusive);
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

test("撤退は取消可能で、３秒後の成否を再開後も判定する。準備中も防御できる", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  game.act(s, "flee");
  game.advance(s, 1200);
  assert.equal(game.act(s, "flee").event, "cancel");
  assert.deepEqual(game.advance(s, 1800, 0), []);
  assert.equal(game.act(s, "flee").event, "escape");
  assert.equal(game.act(s, "attack").event, "blocked");
  game.advance(s, 2500);
  assert.equal(game.act(s, "guard").defense, "parry");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.equal(game.advance(restored, 499, 0)[0].damage, 0);
  assert.equal(game.advance(restored, 1, .65)[0].event, "trapped");
  assert.equal(game.unavailable(restored, "attack"), "");
  assert.deepEqual(game.advance(s, 500, .649).map(e => e.event), ["enemy", "flee"]);
  assert.equal(s.point, 0);
  assert.equal(s.battle, null);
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

test("戦力差２は直撃一発で敗北。格上にはとどめを刺せないが捕獲できる", () => {
  const s = game.newGame();
  game.reforge(s, 1, .99);
  game.visit(s, 2, 0, 0.999, 0);
  const copy = structuredClone(s);
  assert.equal(game.advance(copy, game.remaining(copy.battle))[0].event, "lost");
  let hit;
  for (let i = 0; i < 6; i++) {
    waitFor(s, "attack");
    hit = play(s, "attack");
  }
  assert.equal(s.battle.foe.hp, 1);
  assert.match(hit.text, /戦力差/);
  if (game.unavailable(s, "catch")) evade(s);
  assert.equal(game.act(s, "catch").event, "caught");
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
    { foe: { ...s.battle.foe, prefix: 99 } }, { ready: { flee: 200 } }]) {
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
  delete s.friends[1].prefix;
  delete s.candidate;
  delete s.echo;
  delete s.fused;
  game.upgradeSave(s);
  assert.ok(game.canResume(s));
  assert.equal(s.battle.action, null);
  assert.deepEqual(s.fused, [101]);
  assert.equal(game.act(s, "attack").event, "start");
  game.upgradeSave(s);
  assert.equal(s.battle.action.move, "attack");
});

test("方向と時刻で回避、軽減、ジャスト防御が変わる。早押しの連打は無効", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0, 0);
  function damage(input, before) {
    const copy = structuredClone(s);
    game.advance(copy, game.remaining(copy.battle) - before);
    game.react(copy, input);
    assert.equal(game.react(copy, "guard").event, "blocked");
    return game.advance(copy, before)[0].damage;
  }
  const side = game.direction(s.battle);
  const failed = damage("guard", 720);
  assert.equal(damage(side, 320), 0);
  assert.equal(damage(side === "left" ? "right" : "left", 100), failed);
  assert.ok(damage("guard", 300) > 0 && damage("guard", 300) < failed);
  assert.equal(damage("guard", 80), 0);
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
  assert.equal(game.cooldown(s.battle, "attack"), 1100);
  game.advance(s, 1100);
  play(s, "attack", -200);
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
  assert.equal(game.nameOf(restored.friends[2]), "伝説の墓守の影");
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
  assert.equal(game.prefix(unit).name, "伝説の");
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
  assert.equal(game.prefix(game.lead(s)).name, "伝説の");
  assert.ok(game.canResume(s));
});

test("ショップ、町での依頼と泉の初回報酬", () => {
  const s = game.newGame();
  s.gold = 40;
  assert.ok(game.buy(s, "stone"));
  assert.equal(game.buy(s, "potion"), false);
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
  assert.ok(game.unseal(s, 8, [0, 2]));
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
  assert.deepEqual(distribution(10), [800, 180, 20]);
  assert.deepEqual(distribution(13), [800, 180, 20]);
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
  play(resumed, "attack", -130);
  evade(resumed);
  evade(resumed);
  assert.equal(resumed.battle.burn, 0);
  assert.equal(resumed.battle.foe.hp, 1);
  assert.equal(game.act(resumed, "catch", null, 0.99).event, "caught");
});

function solveSeals(s, area) {
  const { start, order, lamps } = game.areas[area];
  const solutions = [];
  for (let bits = 0; bits < 1 << lamps.size; bits++) {
    const taps = Array.from({ length: lamps.size }, (_, i) => i).filter(i => bits & (1 << i));
    if (game.candles(area, taps) === (1 << lamps.size) - 1) solutions.push(taps);
  }
  assert.equal(solutions.length, 1);
  assert.equal(solutions[0].length, area + 2);
  assert.equal(game.unseal(s, start + 8, [...solutions[0], 0, 0]), false);
  assert.ok(game.unseal(s, start + 8, solutions[0]));
  const symbols = [...order].map(x => game.runes.indexOf(x));
  assert.deepEqual([...symbols].sort(), Array.from({ length: area + 3 }, (_, i) => i));
  assert.ok(game.unseal(s, start + 9, symbols));
}

test("全84地点の踏破。封印は段階的に難しくなり、イオの依頼は本編５件で完了する", () => {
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
      for (const stop of [45, 28, 37]) assert.ok(game.visit(s, stop));
      assert.ok(game.canResume(s));
      assert.equal(game.visit(s, id(0)), false);
      assert.ok(game.visit(s, 8));
      assert.equal(game.world(s).length, 6);
      assert.ok(game.extraOpen(s));
    }
    assert.ok(game.visit(s, id(0)));
    assert.equal(game.quest(s), area < 5);
    for (const node of [1, 7, 2, 12]) recruit(s, id(node));
    assert.equal(game.reachable(s, id(11)), false);
    solveSeals(s, area);
    assert.ok(game.visit(s, id(3)));
    for (const node of [11, 10, 13, 4]) recruit(s, id(node));
    game.setLead(s, recruit(s, id(5)));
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
  assert.ok(game.allQuestsDone(restored));
});

test("封印を解かずに全５領域を進み、最後の第３形態を倒すまでクリアにならない", () => {
  const s = game.newGame();
  for (const [area, { start }] of game.regions.entries()) {
    assert.ok(game.visit(s, start));
    recruit(s, start + 1);
    assert.ok(game.visit(s, start + 3));
    assert.equal(game.visit(s, start + 5), false);
    recruit(s, start + 11);
    game.setLead(s, recruit(s, start + 5));
    defeatBoss(s, area);
  }
  assert.equal(game.allQuestsDone(s), false);
  assert.equal(game.extraOpen(s), false);
  assert.ok(game.visit(s, 45));
  assert.ok(game.unseal(s, 37, [2, 0, 4, 3, 1]));
  assert.ok(game.unseal(s, 8, [0, 2]));
  assert.ok(game.extraOpen(s));
  assert.ok(game.canResume(s));
});
