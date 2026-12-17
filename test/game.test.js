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

test("未開通の道は通れず、逃走と全滅では先の地点を開放しない", () => {
  const s = game.newGame();
  assert.ok(game.visit(s, 0));
  assert.equal(game.visit(s, 3), false);
  assert.equal(game.visit(s, 6), false);
  game.visit(s, 2, 0, 0);
  assert.equal(game.act(s, "flee").event, "flee");
  assert.equal(game.reachable(s, 3), false);
  game.visit(s, 1, 0, 0);
  game.lead(s).hp = 1;
  assert.equal(game.act(s, "attack").event, "lost");
  assert.equal(s.node, 0);
  assert.equal(game.ratio(game.lead(s)), 1);
  assert.equal(game.reachable(s, 3), false);
});

test("戦闘途中のセーブを再開でき、破損したデータは上書き対象にしない", () => {
  const s = game.newGame();
  game.visit(s, 1, 0.75, 0);
  game.act(s, "soft");
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(restored));
  assert.equal(game.canResume({ ...s, battle: { ...s.battle, ready: [] } }), false);
  restored.battle.foe.hp = 0;
  assert.equal(game.canResume(restored), false);
  assert.equal(game.canResume({ ...s, friends: {} }), false);
});

test("捕獲には弱体化が必要。失敗で石を消費し、手加減は体力を残す", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0);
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

function recruit(s, node, { roll = 0.4, rankRoll = 0, dropRoll = 0.65 } = {}) {
  assert.ok(game.visit(s, node, roll, rankRoll));
  for (let i = 0; i < 6 && s.battle && !game.catchRate(s.battle); i++) game.act(s, "soft");
  assert.ok(s.battle);
  assert.equal(game.act(s, "catch", null, 0, dropRoll).event, "caught");
}

function defeatBoss(s) {
  assert.equal(game.changeArea(s, s.area + 1), false);
  assert.ok(game.visit(s, 6));
  assert.equal(game.act(s, "catch").event, "blocked");
  const phases = new Set();
  let result;
  for (let turn = 0; turn < 50 && s.battle; turn++) {
    const b = s.battle;
    phases.add(b.phase);
    assert.ok(game.canResume(s));
    assert.ok(!game.progress(s).visited.includes(6));
    const move = game.charged(b) ? "guard" : b.charge === 2 ? "burst" : "attack";
    result = game.act(s, move, null, 0, 0.65);
  }
  assert.equal(result.event, "clear", `領域 ${s.area + 1}`);
  assert.deepEqual([...phases], s.area === 4 ? [1, 2, 3] : [1]);
  assert.ok(game.progress(s).visited.includes(6));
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

test("２つの封印は誤答では通れず、解いた側の狩場と初回報酬だけが開放される", () => {
  const s = game.newGame();
  assert.equal(game.unseal(s, 9, [0, 1, 2]), false);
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
  assert.ok(game.visit(s, 10, 0, 0));
  assert.equal(s.battle.foe.rank, 1);
  game.act(s, "flee");
  assert.ok(game.unseal(s, 8, [0, 2]));
  assert.ok(game.visit(s, 13, 0, 0.98));
  assert.equal(s.battle.foe.rank, 2);
  assert.ok(game.canResume(JSON.parse(JSON.stringify(s))));
});

test("各地の燭台を３手以内で解き、２つの寄り道から橋に進んで全70地点を踏破できる", () => {
  const s = game.newGame();
  game.regions.forEach((r, area) => {
    const tries = [[], [0], [1], [2], [0, 1], [1, 2], [0, 2], [0, 1, 2]];
    const solution = tries.find(taps => game.candles(area, taps) === 7);
    assert.ok(solution);
    assert.ok(game.changeArea(s, area));
    assert.ok(game.quest(s));
    for (const node of [1, 7, 2, 12]) {
      game.visit(s, 0);
      game.rest(s);
      recruit(s, node);
    }
    assert.equal(game.reachable(s, 11), false);
    assert.ok(game.unseal(s, 9, [...r.order].map(x => game.runes.indexOf(x))));
    assert.ok(game.unseal(s, 8, solution));
    assert.ok(game.reachable(s, 11));
    game.visit(s, 0);
    assert.ok(game.quest(s));
    for (const node of [11, 10, 13, 4, 5]) {
      game.visit(s, 3);
      recruit(s, node);
    }
    game.visit(s, 3);
    defeatBoss(s);
  });
  assert.equal(s.journey.flatMap(c => c.visited).length, 70);
});

test("同種の希少個体で覚醒し、再捕獲でも高い等級と育成状況を保持する", () => {
  const s = game.newGame();
  recruit(s, 1);
  const friend = s.friends[2];
  const normalHp = game.maxHp(friend);
  game.rest(s);
  recruit(s, 1, { rankRoll: 0.95 });
  assert.equal(friend.rank, 1);
  assert.ok(game.maxHp(friend) > normalHp);
  game.rest(s);
  recruit(s, 1, { rankRoll: 0.999 });
  const level = friend.level;
  game.rest(s);
  recruit(s, 1);
  assert.equal(friend.rank, 2);
  assert.ok(friend.level > level);
  assert.deepEqual(s.party, [1, 2]);
});

test("遺物は初回自動装備、上位品で強化、重複で換金され、効果は装備中のみ", () => {
  const s = game.newGame();
  recruit(s, 1, { dropRoll: 0 });
  assert.equal(s.equipped, "fang");
  game.rest(s);
  recruit(s, 1, { rankRoll: 0.95, dropRoll: 0 });
  assert.equal(s.relics.fang, 2);
  game.rest(s);
  const gold = s.gold;
  recruit(s, 1, { rankRoll: 0.95, dropRoll: 0 });
  assert.ok(s.gold > gold + 80);
  assert.equal(game.equip(s, "armor"), false);
  game.rest(s);
  game.visit(s, 2, 0, 0);
  const copy = structuredClone(s);
  assert.equal(game.equip(s, "fang"), false);
  game.act(s, "attack");
  game.act(copy, "flee");
  assert.ok(game.equip(copy, "fang"));
  game.visit(copy, 2, 0, 0);
  game.act(copy, "attack");
  assert.ok(copy.battle.foe.hp > s.battle.foe.hp);
  copy.relics.fang = 4;
  assert.equal(game.canResume(copy), false);
});

test("魔眼の環を外すと希少種・伝説種の出現率が元に戻る", () => {
  const s = game.newGame();
  recruit(s, 1, { dropRoll: 0.85 });
  const encounters = () => [0.86, 0.985].map(roll => {
    game.visit(s, 1, 0, roll);
    const rank = s.battle.foe.rank;
    game.act(s, "flee");
    return rank;
  });
  assert.deepEqual(encounters(), [1, 2]);
  assert.ok(game.equip(s, "eye"));
  assert.deepEqual(encounters(), [0, 1]);
});

test("戦技の待ち時間、使用制限と吸命。使えない行動でターンは消費しない", () => {
  const s = game.newGame();
  game.visit(s, 2, 0, 0.999);
  assert.equal(game.act(s, "frost").event, "blocked");
  assert.equal(game.act(s, "drain").event, "turn");
  const hp = game.lead(s).hp;
  assert.equal(game.act(s, "drain").event, "blocked");
  assert.equal(s.battle.turn, 2);
  game.act(s, "soft");
  game.act(s, "soft");
  assert.equal(game.cooldown(s.battle, "drain"), 0);
  const injured = game.lead(s).hp;
  assert.ok(injured < hp);
  assert.equal(game.act(s, "drain").event, "win");
  assert.ok(game.lead(s).hp > injured);
});

test("呪印は次の攻撃だけを強化し、霜縛は反撃を止める", () => {
  const s = game.newGame();
  recruit(s, 1);
  game.setLead(s, 2);
  game.visit(s, 2, 0, 0.99);
  game.act(s, "mark");
  const copy = structuredClone(s);
  copy.battle.marked = false;
  const hp = game.lead(s).hp;
  game.act(s, "frost");
  game.act(copy, "frost");
  assert.equal(game.lead(s).hp, hp);
  assert.ok(s.battle.foe.hp < copy.battle.foe.hp);
  assert.equal(s.battle.marked, false);
});

test("霊壁で反撃を軽減でき、逆鱗は傷が深いほど強い", () => {
  const s = game.newGame();
  recruit(s, 1, { roll: 0.7 });
  game.setLead(s, 3);
  game.visit(s, 2, 0, 0.99);
  const exposed = structuredClone(s);
  game.act(s, "ward");
  game.act(exposed, "attack");
  assert.equal(s.battle.foe.hp, exposed.battle.foe.hp);
  assert.ok(game.lead(s).hp > game.lead(exposed).hp);
  game.act(s, "rage");
  game.act(exposed, "rage");
  assert.ok(s.battle.foe.hp > exposed.battle.foe.hp);
});

test("鬼火は再開後も月祷で回復する間も続き、燃焼だけでは捕獲対象を倒さない", () => {
  const s = game.newGame();
  recruit(s, 1);
  game.visit(s, 3);
  recruit(s, 11);
  game.visit(s, 3);
  recruit(s, 5);
  game.setLead(s, 17);
  game.visit(s, 1, 0.4, 0);
  assert.equal(game.act(s, "prayer").event, "blocked");
  game.act(s, "flame");
  const resumed = JSON.parse(JSON.stringify(s));
  assert.ok(game.canResume(resumed));
  assert.equal(game.act(resumed, "flame").event, "blocked");
  game.act(resumed, "prayer");
  assert.equal(game.ratio(game.lead(resumed)), 1);
  assert.ok(resumed.battle.foe.hp < s.battle.foe.hp);
  game.act(resumed, "soft");
  assert.equal(resumed.battle.burn, 0);
  assert.equal(resumed.battle.foe.hp, 1);
  assert.equal(game.act(resumed, "catch", null, 0.99).event, "caught");
});

test("封印を解かずに５領域を進み、最終第３形態の撃破でのみクリア", () => {
  const s = game.newGame();
  for (let area = 0; area < game.regions.length; area++) {
    assert.ok(game.changeArea(s, area));
    recruit(s, 1);
    assert.ok(game.visit(s, 3));
    assert.equal(game.visit(s, 5), false);
    recruit(s, 11);
    game.visit(s, 3);
    recruit(s, 5);
    game.visit(s, 3);
    defeatBoss(s);
  }
});
