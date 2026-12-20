"use strict";

(() => {
  const toggle = document.createElement("button");
  toggle.className = "tile compact accent";
  toggle.textContent = "DEBUG";
  toggle.style.cssText = "position:fixed;z-index:8;right:0;top:50%;translate:0 -50%;writing-mode:vertical-rl;padding:8px 5px;font:12px monospace";
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "デバッグ操作");
  dialog.style.width = "min(96vw, 490px)";
  document.body.append(toggle, dialog);

  const button = (cmd, text) => `<button class="tile" value="${cmd}">${text}</button>`;
  const number = (key, text, value, max = 999999, min = 0) =>
    `<label class="list-row">${text}<input class="right" type="number" name="${key}" value="${value}" min="${min}" max="${max}" required></label>`;
  const list = (key, text, options, selected) => `<label class="list-row">${text}
    <select class="right" name="${key}" style="max-width:70%;min-height:32px">${options.map(([value, name]) =>
      `<option value="${value}" ${value === selected ? "selected" : ""}>${name}</option>`).join("")}</select></label>`;

  function mapTools() {
    const species = Game.monsters.filter(m => !m.gift && !m.bossOnly);
    return `
      ${list("area", "領域", Game.areas.map((r, i) => [i, r.name]), here().area)}
      <div class="grid">
        ${button("travel", "町と道を開通")}${button("ending", "王城撃破後へ")}
        ${button("quest", "イオ最終報告前へ")}${button("wild", "野生戦へ")}
      </div>
      ${list("phase", "領主戦", [], 1)}
      <button class="tile wide" value="boss">選んだ形態から戦う</button>
      <h3>仲間の追加・入替</h3>
      ${list("species", "魔物", species.map(m => [m.id, `${m.id} ${m.name}（${m.exclusive ? "合成限定・" : ""}基礎戦力 ${m.power}）`]), Game.lead(state).id)}
      ${list("rank", "等級", Object.entries(Game.ranks), "0")}
      ${list("prefix", "二つ名", Game.prefixes.map((p, i) => [i, p.name]), 0)}
      <button class="tile wide" value="add">先頭に追加・同種は上書き</button>
      <p class="note">合成限定種は通常種で追加します。素材の消費や領域・依頼の進行はありません。</p>
      <button class="tile wide" value="allMonsters">モンスター全開放</button>
      <p class="note">全種を仲間に加え、図鑑・合成履歴を開放します。EX領域とイオの依頼も完了状態になります。既存の仲間と編成は維持します。</p>`;
  }

  function battleTools(b) {
    return `<h3>${Game.species(b.foe.id).name}　着弾まで ${Game.remaining(b)} ms</h3>
      ${number("enemy", "敵HP", b.foe.hp, b.total, 1)}
      ${number("hero", "先頭HP", Game.lead(state).hp, Game.maxHp(Game.lead(state)), 1)}
      <div class="grid">
        ${button("hp", "HPを変更")}${button("ready", "再使用待ちを解除")}
        ${button("warn", "次の予兆へ")}${button("stop", "戦闘前の地点へ")}
      </div>`;
  }

  toggle.onclick = () => {
    if (state.candidate || screenRoot.inert || screenRoot.querySelector(".finished")) return;
    screenRoot.inert = true;
    dialog.innerHTML = `<div class="sheet">
      <header><h2>DEBUG・専用セーブ</h2><button class="plain close" aria-label="閉じる">×</button></header>
      <form class="contents">
        <p class="danger" role="alert"></p>
        <button class="tile wide${state.debugInvincible ? " accent" : ""}" value="invincible" aria-pressed="${!!state.debugInvincible}">
          無敵モード：${state.debugInvincible ? "オン" : "オフ"}
        </button>
        ${state.battle ? battleTools(state.battle) : mapTools()}
        <h3>所持品</h3>
        ${number("gold", "所持金", state.gold)}
        ${number("stone", "星の石", state.stone)}
        ${number("potion", "霊薬", state.potion)}
        <button class="tile wide" value="items">所持品を変更</button>
      </form>
    </div>`;
    dialog.querySelector(".close").onclick = () => dialog.close();
    const form = dialog.querySelector("form");
    if (!state.battle) {
      const area = form.elements.area;
      area.onchange = () => {
        form.elements.phase.innerHTML = Game.areas[area.value].phases.map(({ power, hp }, i) =>
          `<option value="${i + 1}">第${i + 1}形態　戦力${power}　HP${hp}</option>`).join("");
      };
      area.onchange();
      const { species, rank } = form.elements;
      species.onchange = () => {
        rank.disabled = !!Game.species(Number(species.value)).exclusive;
        if (rank.disabled) rank.value = "0";
      };
      species.onchange();
    }
    form.onsubmit = e => {
      e.preventDefault();
      const data = new FormData(form);
      const draft = structuredClone(state);
      const error = saveIssue || change(draft, e.submitter.value, key => Number(data.get(key)));
      if (error || !Game.canResume(draft, true)) {
        form.querySelector("[role=alert]").textContent = error || "この変更では再開できないため、保存しませんでした。";
        form.scrollTop = 0;
        return;
      }
      state = draft;
      save();
      if (saveIssue) form.querySelector("[role=alert]").textContent = saveIssue;
      else location.reload();
    };
    dialog.showModal();
  };
  dialog.onclose = () => { screenRoot.inert = false; };
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation();

  function openRoad(s, area) {
    const mark = id => { if (!s.visited.includes(id)) s.visited.push(id); };
    for (let i = 0; i <= area; i++) {
      const { start } = Game.areas[i];
      for (const node of [0, 1, 3, 11, 4]) mark(start + node);
      if (i < area) mark(start + 6);
    }
    if (area === Game.regions.length) {
      Game.echoes.forEach(mark);
      s.echo = Game.echoes.length;
    }
    s.point = Game.areas[area].start;
  }

  function change(s, cmd, value) {
    const area = value("area");
    const b = s.battle;
    switch (cmd) {
      case "invincible":
        s.debugInvincible = !s.debugInvincible;
        break;
      case "items":
        for (const key of ["gold", "stone", "potion"]) s[key] = value(key);
        break;
      case "hp":
        Game.lead(s).hp = value("hero");
        b.foe.hp = value("enemy");
        break;
      case "ready":
        b.recover = b.time;
        b.ready = {};
        break;
      case "warn":
        Game.advance(s, Math.max(0, Game.remaining(b) - Game.timing.warning));
        break;
      case "stop":
        s.battle = null;
        break;
      case "travel":
        openRoad(s, area);
        break;
      case "ending":
        openRoad(s, Game.regions.length - 1);
        if (!s.visited.includes(Game.finalCastle)) s.visited.push(Game.finalCastle);
        s.point = Game.finalCastle;
        break;
      case "quest":
        if (s.giftReceived) return "贈り物は受取済みです。やり直すには専用セーブを初期化してください。";
        openRoad(s, Game.regions.length - 1);
        s.journey.forEach((c, i) => {
          const { stat, count } = Game.regions[i].quest;
          c[stat] = Math.max(c[stat], count);
          c.wins = Math.max(c.wins, c.caught);
          c.quest = i === s.journey.length - 1 ? "active" : "done";
        });
        break;
      case "add": {
        const id = value("species"), species = Game.species(id);
        if (!species || species.gift) return "追加する魔物を選んでください。";
        if (!species.exclusive && !Game.world(s)[species.area]) return `先に${Game.areas[species.area].name}の町を開通してください。`;
        const unit = { id, rank: species.exclusive ? 0 : value("rank"), prefix: value("prefix") };
        unit.hp = Game.maxHp(unit);
        s.friends[id] = unit;
        s.party = [id, ...s.party.filter(n => n !== id)].slice(0, 3);
        if (!s.seen.includes(id)) s.seen.push(id);
        const history = species.exclusive ? s.fused : s.caught;
        if (!history.includes(id)) history.push(id);
        break;
      }
      case "allMonsters": {
        const point = s.point;
        openRoad(s, Game.regions.length);
        s.point = point;
        s.journey.forEach((chapter, i) => {
          const { stat, count } = Game.regions[i].quest;
          chapter[stat] = Math.max(chapter[stat], count);
          chapter.wins = Math.max(chapter.wins, chapter.caught);
          chapter.quest = "done";
        });
        s.giftReceived = true;
        for (const monster of Game.monsters.filter(m => !m.bossOnly)) {
          const { id } = monster;
          if (!s.friends[id]) {
            const unit = { id, rank: 0, prefix: 0 };
            unit.hp = Game.maxHp(unit);
            s.friends[id] = unit;
          }
          if (!s.seen.includes(id)) s.seen.push(id);
          if (!monster.exclusive && !monster.gift && !monster.bossOnly && !s.caught.includes(id)) s.caught.push(id);
        }
        for (const { child } of Game.recipes) if (!s.fused.includes(child)) s.fused.push(child);
        break;
      }
      case "wild":
      case "boss": {
        openRoad(s, area);
        const id = s.point + (cmd === "boss" ? 6 : 1);
        if (cmd === "boss" && s.visited.includes(id)) return "撃破済みです。別の領域を選ぶか専用セーブを初期化してください。";
        if (!Game.visit(s, id)) return "この地点では戦闘を開始できません。";
        if (cmd === "boss") {
          s.battle.phase = value("phase");
          s.battle.foe.hp = s.battle.total = Game.areas[area].phases[s.battle.phase - 1].hp;
        }
        break;
      }
      default: return "操作を選んでください。";
    }
  }
})();
