"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../game");

test("全100種が生息地の設定確率で抽選される", () => {
  const found = new Set();
  for (const region of game.regions) {
    for (const table of Object.values(region.encounters)) {
      const counts = new Map();
      for (let i = 0; i < 100; i++) {
        const id = game.encounter(table, (i + 0.5) / 100);
        found.add(game.species(id).name);
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      assert.deepEqual([...counts], table.map(({ id, weight }) => [id, weight]));
    }
  }
  assert.equal(found.size, 100);
});

test("未開通の道は通れず、逃走と全滅では先の島を開放しない", () => {
  const s = game.newGame();
  assert.ok(game.visit(s, 0));
  assert.equal(game.visit(s, 3), false);
  assert.equal(game.visit(s, 6), false);
  game.visit(s, 2, 0);
  assert.equal(game.act(s, "flee").event, "flee");
  assert.equal(game.reachable(s, 3), false);
  game.visit(s, 1, 0);
  game.lead(s).hp = 1;
  assert.equal(game.act(s, "attack").event, "lost");
  assert.equal(s.node, 0);
  assert.equal(game.ratio(game.lead(s)), 1);
  assert.equal(game.reachable(s, 3), false);
});

test("戦闘途中のセーブを再開でき、破損したデータは上書き対象にしない", () => {
  const s = game.newGame();
  game.visit(s, 1, 0.75);
  game.act(s, "soft");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  restored.battle.foe.hp = 0;
  assert.equal(game.canResume(restored), false);
  assert.equal(game.canResume({ ...s, friends: {} }), false);
});

test("捕獲には弱体化が必要。失敗で石を消費し、手かげんは体力を残す", () => {
  const s = game.newGame();
  game.visit(s, 2, 0);
  const stones = s.stone;
  assert.equal(game.act(s, "catch", null, 0).event, "blocked");
  assert.equal(s.stone, stones);
  assert.equal(s.battle.turn, 1);
  game.act(s, "soft");
  game.act(s, "soft");
  assert.equal(game.act(s, "catch", null, 0.99).event, "turn");
  assert.equal(s.stone, stones - 1);
  game.act(s, "soft");
  assert.equal(s.battle.foe.hp, 1);
  assert.equal(game.act(s, "catch", null, 0.99).event, "caught");
  assert.deepEqual(s.party, [1, 6]);
  assert.ok(game.reachable(s, 3));
});

function recruit(s, node) {
  assert.ok(game.visit(s, node, 0.4));
  for (let i = 0; i < 6 && s.battle && !game.catchRate(s.battle); i++) game.act(s, "soft");
  assert.ok(s.battle);
  assert.equal(game.act(s, "catch", null, 0).event, "caught");
}

test("ショップ、町の回復、依頼と泉の初回報酬", () => {
  const s = game.newGame();
  s.gold = 40;
  assert.ok(game.buy(s, "stone"));
  assert.equal(game.buy(s, "potion"), false);
  assert.ok(game.quest(s));
  assert.equal(game.quest(s), false);
  recruit(s, 1);
  assert.equal(game.quest(s), false);
  assert.ok(game.visit(s, 0));
  game.rest(s);
  assert.equal(game.ratio(game.lead(s)), 1);
  assert.ok(game.quest(s));
  assert.equal(game.quest(s), false);
  const before = s.stone;
  game.visit(s, 3);
  game.visit(s, 3);
  assert.equal(s.stone, before + 2);
});

test("ボス戦を経て５群島を進み、最終第３形態の撃破でのみクリア", () => {
  const s = game.newGame();
  for (let area = 0; area < game.regions.length; area++) {
    assert.ok(game.changeArea(s, area));
    recruit(s, 1);
    assert.ok(game.visit(s, 3));
    recruit(s, 5);
    game.visit(s, 3);
    assert.equal(game.changeArea(s, area + 1), false);
    assert.ok(game.visit(s, 6));
    assert.equal(game.act(s, "catch").event, "blocked");
    const phases = new Set();
    let result;
    for (let turn = 0; turn < 50 && s.battle; turn++) {
      const b = s.battle;
      phases.add(b.phase);
      assert.ok(!game.progress(s).visited.includes(6));
      const move = game.charged(b) ? "guard" : b.charge === 2 ? "burst" : "attack";
      result = game.act(s, move);
    }
    assert.equal(result.event, "clear", `群島 ${area + 1}`);
    assert.deepEqual([...phases], area === 4 ? [1, 2, 3] : [1]);
    assert.ok(game.progress(s).visited.includes(6));
  }
});
