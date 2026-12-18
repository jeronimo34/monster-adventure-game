"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../game");

function play(s, move) {
  const b = s.battle;
  const start = game.act(s, move);
  assert.equal(start.event, "start", `${move}: ${start.text}`);
  const { kind, beats } = game.arts[move];
  if (kind === "hold") game.react(s, "hold");
  let result;
  for (const time of beats) {
    game.advance(s, b.action.start + time - b.time);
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

function recruit(s, point, roll = 0, rankRoll = 0) {
  assert.ok(game.visit(s, point, roll, rankRoll));
  const id = s.battle.foe.id;
  for (let i = 0; !game.catchRate(s.battle) && i < 12; i++) {
    if (game.unavailable(s, "soft")) evade(s);
    play(s, "soft");
  }
  if (game.unavailable(s, "catch")) evade(s);
  assert.equal(game.act(s, "catch", null, 0).event, "caught");
  return id;
}

function defeatBoss(s, area) {
  const { start } = game.regions[area];
  const next = start + 14;
  assert.equal(game.visit(s, next), false);
  assert.ok(game.visit(s, start + 6));
  assert.equal(game.act(s, "catch").event, "blocked");
  const phases = new Set();
  let result;
  for (let i = 0; s.battle && i < 50; i++) {
    assert.ok(game.canResume(s));
    assert.equal(game.reachable(s, next), false);
    phases.add(s.battle.phase);
    const move = s.battle.charge === 2 ? "burst" : "attack";
    if (game.unavailable(s, move)) evade(s);
    result = play(s, move);
  }
  assert.equal(result.event, "clear");
  assert.deepEqual([...phases], area === 4 ? [1, 2, 3] : [1]);
  assert.equal(s.point, start + 6);
  assert.equal(game.reachable(s, next), area < 4);
  assert.equal(game.reachable(s, next + 1), false);
}

test("野生100種を設定確率で抽選し、合成限定種はどの狩場にも出ない", () => {
  const found = new Set();
  for (const region of game.regions) {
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
  assert.equal(found.size, 100);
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
  game.visit(s, 2, 0, 0);
  assert.equal(game.act(s, "flee").event, "flee");
  assert.equal(game.reachable(s, 3), false);
  game.visit(s, 1, 0, 0);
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

test("戦力差２は直撃一発で敗北。格上にはとどめを刺せないが捕獲できる", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0.999);
  const copy = structuredClone(s);
  assert.equal(game.advance(copy, game.remaining(copy.battle))[0].event, "lost");
  let hit;
  for (let i = 0; i < 6; i++) {
    if (game.unavailable(s, "attack")) evade(s);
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
  game.visit(s, 2, 0, 0);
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
  game.visit(s, 1, 0.75, 0);
  game.act(s, "soft");
  assert.ok(game.canResume(s));
  for (const invalid of [{ ready: [] }, { foe: { ...s.battle.foe, hp: 0 } }, { hitAt: 0 },
    { action: { ...s.battle.action, move: "burst" } }, { point: 17 }]) {
    assert.equal(game.canResume({ ...s, battle: { ...s.battle, ...invalid } }), false);
  }
  assert.equal(game.canResume({ ...s, visited: [0, 14] }), false);
  assert.equal(game.canResume({ ...s, friends: {} }), false);
});

test("方向と時刻で回避、軽減、ジャスト防御が変わる。早押しの連打は無効", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0);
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
  game.visit(s, 1, 0, 0);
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

test("捕獲には弱体化が必要。失敗で石を消費し、手加減は体力を残す", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0);
  const stones = s.stone;
  assert.equal(game.act(s, "catch").event, "blocked");
  assert.equal(s.stone, stones);
  play(s, "soft");
  play(s, "soft");
  assert.equal(game.act(s, "catch", null, 0.99).event, "command");
  assert.equal(s.stone, stones - 1);
  evade(s);
  play(s, "soft");
  assert.equal(s.battle.foe.hp, 1);
  assert.equal(game.act(s, "catch", null, 0.99).event, "caught");
  assert.deepEqual(s.party, [1, 6]);
  assert.ok(game.reachable(s, 3));
});

test("再捕獲や戦闘回数では強くならず、上の等級の個体にのみ入れ替わる", () => {
  const s = game.newGame();
  const initial = { ...game.lead(s) };
  recruit(s, 1, 0.45);
  const normal = { ...s.friends[2] };
  recruit(s, 1, 0.45);
  assert.deepEqual(s.friends[2], normal);
  recruit(s, 1, 0.45, 0.98);
  assert.ok(game.strength(s.friends[2]) > game.strength(normal));
  recruit(s, 1, 0.45);
  assert.equal(s.friends[2].rank, 1);
  assert.deepEqual(game.lead(s), initial);
  assert.deepEqual(s.party, [1, 2]);
});

test("町で親を残して合成し、合成限定種を図鑑と控えに登録する", () => {
  const s = game.newGame();
  assert.equal(game.fuse(s, 12), false);
  recruit(s, 2);
  assert.equal(game.fuse(s, 12), false);
  game.visit(s, 0);
  assert.ok(game.fuse(s, 12));
  assert.equal(game.fuse(s, 12), false);
  assert.deepEqual(s.party, [1, 6, 12]);
  recruit(s, 1, 0.45);
  game.visit(s, 0);
  assert.ok(game.fuse(s, 101));
  assert.ok(s.seen.includes(101));
  assert.ok(s.friends[2] && s.friends[12]);
  assert.equal(s.party.length, 3);
  assert.ok(game.setLead(s, 101));
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
  game.visit(s, 2);
  assert.equal(game.act(s, "swap", 2).event, "blocked");
  assert.equal(game.act(s, "swap", 6).event, "command");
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
  game.visit(s, 2, 0, 0.98);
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
  game.visit(s, 2, 0.93, 0.98);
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
  game.visit(s, 1, 0.45, 0);
  assert.equal(game.act(s, "prayer").event, "blocked");
  play(s, "flame");
  const resumed = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(resumed));
  game.advance(resumed, game.remaining(resumed.battle));
  assert.ok(resumed.battle.foe.hp < s.battle.foe.hp);
  play(resumed, "prayer");
  assert.equal(game.ratio(game.lead(resumed)), 1);
  play(resumed, "soft");
  evade(resumed);
  evade(resumed);
  assert.equal(resumed.battle.burn, 0);
  assert.equal(resumed.battle.foe.hp, 1);
  assert.equal(game.act(resumed, "catch", null, 0.99).event, "caught");
});

test("一枚の地図を町から順に全70地点踏破。最後の報告でのみイオの依頼がすべて完了する", () => {
  const s = game.newGame();
  game.regions.forEach((r, area) => {
    const id = node => r.start + node;
    assert.ok(game.visit(s, id(0)));
    assert.ok(game.quest(s));
    for (const node of [1, 7, 2, 12]) recruit(s, id(node));
    assert.equal(game.reachable(s, id(11)), false);
    const tries = [[], [0], [1], [2], [0, 1], [1, 2], [0, 2], [0, 1, 2]];
    assert.ok(game.unseal(s, id(8), tries.find(taps => game.candles(area, taps) === 7)));
    assert.ok(game.unseal(s, id(9), [...r.order].map(x => game.runes.indexOf(x))));
    assert.ok(game.visit(s, id(3)));
    for (const node of [11, 10, 13, 4, 5]) recruit(s, id(node));
    game.setLead(s, area * 20 + 16);
    defeatBoss(s, area);
    assert.ok(!game.allQuestsDone(s));
    game.visit(s, r.start);
    assert.ok(game.quest(s));
    assert.equal(game.allQuestsDone(s), area === 4);
  });
  assert.equal(new Set(s.visited).size, 70);
  assert.ok(game.visit(s, 0));
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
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
});
