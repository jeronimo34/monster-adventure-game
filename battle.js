"use strict";

let battleCommand;

function battleScreen() {
  const b = state.battle;
  const boss = b.phase > 0;
  const type = boss ? (finalArea() || !region().quest ? `第${b.phase}形態` : "領主") : b.foe.rank ? Game.ranks[b.foe.rank] : "野生";
  const stage = image(Scenery.island(here().area, here().node, true), "platform");
  screenRoot.innerHTML = `<section class="battle">
    <header class="battle-title night">${icon(boss ? "crown" : "paw")}${here().name}<small class="rank-${b.foe.rank}">${type}</small></header>
    <div class="field">
      <div class="actor foe ${boss ? "boss" : ""}">${stage}${pet(b.foe.id, "fighter", b.phase, b.foe.rank)}
        <span class="omen" aria-hidden="true"></span>
      </div>
      <div class="battle-stats foe-stats night"></div>
      <div class="actor ally">${stage}</div>
      <div class="battle-stats ally-stats night"></div>
      <p class="feedback" role="status">技を選んで、金の輪に合わせよう。</p>
      <button class="timing" hidden></button>
      <div class="threat" role="status" hidden></div>
      <div class="escape" hidden></div>
    </div>
    <div class="combat"><div class="commands"></div></div>
    <div class="traces" aria-hidden="true"></div>
  </section>`;

  const root = screenRoot.querySelector(".battle");
  const find = selector => root.querySelector(selector);
  const ally = find(".ally"), foe = find(".foe");
  const field = find(".field"), threat = find(".threat"), escape = find(".escape");
  const message = find(".feedback"), commands = find(".commands"), pad = find(".timing"), traces = find(".traces");
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = reducedMotion.matches;
  const directions = { left: "←", right: "→" };
  const { warning, guard: guardWindow, perfect } = Game.timing;
  let last = Math.floor(performance.now()), frame, gesture, stroke, activeId, buttons, notes;
  if (b.action) b.action.heldAt = null;

  function command(move, symbol, name, hint = "", accent = false) {
    return `<button class="tile ${accent ? "accent" : ""}" data-move="${move}">
      ${icon(symbol)}<span>${name}<small>${hint}</small></span>
    </button>`;
  }

  function skill(move) {
    const art = Game.arts[move];
    let hint = art.kind === "tap" ? (art.beats.length > 1 ? `${art.beats.length}拍` : "タップ") :
      art.kind === "hold" ? "長押し" : `${directions[art.kind]} スワイプ`;
    if (move === "burst") hint = `${b.charge} / 2`;
    return command(move, art.icon || move, art.name, hint, move === "burst" && b.charge === 2);
  }

  function drawCommands() {
    const rate = Game.catchRate(b);
    const leaving = b.escapeAt !== null;
    commands.innerHTML = skill("attack") + Game.artsOf(activeId).map(skill).join("") +
      command("guard", "shield", "防御", "金の輪で") +
      (boss ? skill("burst") :
        command("catch", "stone", "捕獲", !state.stone ? "石がない" : rate ? `${rate}% · ×${state.stone}` : "HP 半分以下", rate && state.stone)) +
      command("potion", "potion", "霊薬", `× ${state.potion}`) +
      command("swap", "paw", "交代", "仲間を選択") +
      command("flee", "flag", leaving ? "撤退取消" : "撤退", boss ? "領主戦不可" :
        leaving ? "準備中" : `${Game.escapeDelay / 1000}秒・${Game.escapeRate}%`, leaving);
    buttons = [...commands.children].map(button => {
      const hint = button.querySelector("small");
      return { button, move: button.dataset.move, hint, label: hint.textContent };
    });
  }

  function guide(direction) {
    return `<span class="swipe ${direction}" aria-hidden="true"><i></i><i></i><i></i></span>`;
  }

  function drawTechnique() {
    pad.hidden = !b.action;
    if (!buttons || !b.action) drawCommands();
    if (!b.action) return;
    const { move, grades, heldAt } = b.action;
    const { name, kind, beats } = Game.arts[move];
    const prompt = kind === "tap" ? "輪でタップ" : kind === "hold" ?
      (heldAt === null ? "長押し → 輪で離す" : "輪で離す！") : `輪で${kind === "left" ? "左" : "右"}にスワイプ`;
    const scale = 71 / Math.max(1000, beats[0]);
    pad.classList.toggle("holding", heldAt !== null);
    pad.innerHTML = `<span class="cue"><small>${name}</small>${prompt}${directions[kind] ? guide(kind) : ""}</span>
      <span class="lane" style="--zone:${perfect * scale * 2}%">
        <span class="bullseye"></span>
        ${beats.map((_, i) => `<span class="note-head" ${i < grades.length ? "hidden" : ""}>${i + 1}</span>`).join("")}
      </span>
      <span class="score">${beats.map((_, i) => `<span class="grade-${grades[i]}">${Game.grades[grades[i]] || "◇"}</span>`).join("")}</span>`;
    notes = [...pad.querySelectorAll(".note-head")].map((el, i) => ({ el, beat: beats[i], scale }));
  }

  function drawStats() {
    const hero = Game.lead(state);
    if (hero.id !== activeId) {
      activeId = hero.id;
      ally.querySelector(".fighter")?.remove();
      ally.insertAdjacentHTML("beforeend", pet(hero.id, "fighter"));
    }
    const effects = [
      Game.gap(state) >= 2 ? `<span class="warning">直撃で即死！ ${boss ? "交代推奨" : "捕獲か交代"}</span>` : "",
      b.marked ? "<span>呪印 ×2</span>" : "", b.burn ? `<span>燃焼 ${b.burn}</span>` : "",
      b.shield ? `<span>${Game.arts[b.shield].name}</span>` : "",
    ];
    find(".foe-stats").innerHTML = `${status(b.foe, b.total, b.phase)}<span class="effects">${effects.join("")}</span>`;
    find(".ally-stats").innerHTML = status(hero) + (state.party.length > 1 ?
      `<span class="team">${state.party.map(id => pet(id, state.friends[id].hp ? "" : "tired")).join("")}</span>` : "");
  }

  function paint() {
    const left = Game.remaining(b);
    const soon = left <= warning;
    const now = left <= guardWindow;
    if (soon && panel.open) closePanel();
    const imminent = Game.canDefend(b);
    const windup = soon && b.shield !== "frost" && !b.defense;
    foe.classList.toggle("windup", windup);
    root.classList.toggle("strike", imminent && now);
    if (windup) foe.style.setProperty("--closing", left / warning);
    message.hidden = imminent || !!b.action;
    threat.hidden = !imminent;
    if (imminent) {
      const side = Game.direction(b);
      const cue = `${b.swings}-${now}`;
      if (threat.dataset.cue !== cue) {
        threat.dataset.cue = cue;
        threat.innerHTML = `<strong>${Game.charged(b) ? "大技！" : ""}${now ? "今！" : "金色で回避"}</strong>
          <span class="cue">${guide(side)}${side === "left" ? "左" : "右"}へスワイプ / 防御</span>`;
      }
    }
    escape.hidden = b.escapeAt === null;
    if (!escape.hidden) {
      const text = `撤退まで ${((b.escapeAt - b.time) / 1000).toFixed(1)} 秒`;
      if (escape.textContent !== text) escape.textContent = text;
    }
    if (b.action) {
      const elapsed = b.time - b.action.start;
      for (const { el, beat, scale } of notes) {
        if (el.hidden) continue;
        el.style.left = `${22 + (beat - elapsed) * scale}%`;
        el.classList.toggle("on-beat", Math.abs(beat - elapsed) <= perfect);
      }
    }
    for (const { button, move, hint, label } of buttons) {
      const wait = Math.ceil(Game.cooldown(b, move) / 100) / 10;
      const text = wait ? `あと${wait.toFixed(1)}秒` : label;
      if (hint.textContent !== text) hint.textContent = text;
      const disabled = !!Game.unavailable(state, move);
      if (button.disabled !== disabled) button.disabled = disabled;
      button.classList.toggle("cooling", wait > 0);
    }
  }

  function impact(target, move, label) {
    const fx = document.createElement("span");
    fx.className = `impact fx-${move}`;
    fx.setAttribute("aria-hidden", "true");
    fx.innerHTML = `<span class="flash"></span>${move === "miss" ? "" : icon(Game.arts[move]?.icon || move)}
      ${Array.from({ length: 10 }, (_, i) => `<i style="rotate:${36 * i + 12}deg"></i>`).join("")}<b>${label}</b>`;
    target.append(fx);
    setTimeout(() => fx.remove(), 650);
  }

  function animate(actor, offsets) {
    if (reduced) return;
    actor.querySelector(".fighter").animate(offsets.map(translate => ({ translate })), { duration: 330, easing: "ease-out" });
  }

  function effects(result) {
    const { event, move, grade, damage, healed, defense } = result;
    if (event === "enemy" || event === "lost") {
      if (result.frozen) impact(foe, "frost", "封じた！");
      else animate(foe, ["-50% 0", "-78% 12%", "-50% 0"]);
      if (damage) {
        impact(ally, "rage", `−${damage}`);
        animate(ally, ["-50% 0", "-68% -5%", "-44% 0", "-50% 0"]);
      }
    } else if (event === "defense" && defense) {
      if (defense === "dodge") animate(ally, ["-50% 0", Game.direction(b) === "left" ? "-98% -13%" : "-2% -13%", "-50% 0"]);
      impact(ally, defense === "dodge" ? "wing" : "shield", result.text);
    } else if (grade !== undefined) {
      if (!grade) impact(foe, "miss", "MISS");
      if (damage) {
        animate(ally, ["-50% 0", "-26% -10%", "-50% 0"]);
        animate(foe, ["-50% 0", "-39% -5%", "-54% 0", "-50% 0"]);
        impact(foe, move, `−${damage}`);
      }
      if (healed) impact(ally, "heart", `＋${healed}`);
    } else if (move === "potion") impact(ally, "heart", "全回復");
    else if (event === "caught") impact(foe, "stone", "捕獲！");
    else if (event === "trapped") impact(ally, "miss", "撤退失敗");
  }

  function handle(result) {
    if (result.event === "blocked") return notify(result.text);
    writeMessage(message, result.text);
    if (!reduced && !b.action) message.animate([{ opacity: 0, translate: "-50% -25%" }, { opacity: 1, translate: "-50% -50%" }], 170);
    effects(result);
    save();
    if (state.battle !== b) {
      controller.abort();
      cancelAnimationFrame(frame);
      closePanel();
      find(".foe-stats").innerHTML = status(b.foe, b.total, b.phase);
      if (result.event === "lost") {
        find(".ally-stats").innerHTML = status({ ...Game.lead(state), hp: 0 });
        ally.classList.add("fallen");
      }
      root.inert = true;
      root.classList.add("finished");
      setTimeout(() => battleResult(result), result.event === "flee" ? 0 : 520);
      return;
    }
    if (result.event !== "hold" && result.event !== "defense") drawStats();
    if (result.event !== "defense") drawTechnique();
    paint();
  }

  function sync() {
    const now = Math.floor(performance.now());
    const delta = now - last;
    last = now;
    if (signal.aborted || document.hidden || speech.open) return;
    const events = Game.advance(state, delta);
    if (events.length) handle(events.at(-1));
  }

  function loop() {
    sync();
    if (signal.aborted) return;
    paint();
    frame = requestAnimationFrame(loop);
  }

  battleCommand = (move, id) => {
    sync();
    if (signal.aborted || speech.open) return;
    if (move === "swap" && id === undefined && !Game.unavailable(state, move)) return party("swap");
    closePanel();
    handle(Game.act(state, move, id));
  };

  commands.onclick = e => {
    const button = e.target.closest("[data-move]");
    if (button?.dataset.move === "guard" && e.detail) return;
    if (button && !button.disabled) battleCommand(button.dataset.move);
  };

  function input(kind) {
    const action = b.action;
    sync();
    if (!signal.aborted && !speech.open && !panel.open && b.action === action) handle(Game.react(state, kind));
  }

  function trace(e) {
    const segment = document.createElement("i");
    if (stroke) {
      const dx = e.clientX - stroke.x, dy = e.clientY - stroke.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 3) return;
      segment.className = "streak";
      segment.style.width = `${distance + 1}px`;
      segment.style.rotate = `${Math.atan2(dy, dx)}rad`;
    } else segment.className = "ripple";
    segment.style.left = `${stroke?.x ?? e.clientX}px`;
    segment.style.top = `${stroke?.y ?? e.clientY}px`;
    traces.append(segment);
    setTimeout(() => segment.remove(), reduced ? 100 : 340);
    stroke = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
  }

  root.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || signal.aborted) return;
    stroke = null;
    trace(e);
    if (e.target.closest("[data-move=guard]:enabled")) return input("guard");
    if (!field.contains(e.target)) return;
    const kind = b.action && Game.arts[b.action.move].kind;
    if (!kind && !Game.canDefend(b)) return;
    if (kind === "tap") return input("tap");
    gesture = { pointer: e.pointerId, x: e.clientX, y: e.clientY, action: b.action, kind };
    root.setPointerCapture(e.pointerId);
    if (kind === "hold") input("hold");
  };

  function swipe(e) {
    if (!gesture || gesture.pointer !== e.pointerId || gesture.kind === "hold") return;
    const dx = e.clientX - gesture.x;
    if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(e.clientY - gesture.y)) return;
    if (gesture.action === b.action) input(dx < 0 ? "left" : "right");
    gesture = null;
  }
  root.onpointermove = e => {
    if (stroke?.pointer === e.pointerId && e.buttons) trace(e);
    swipe(e);
  };
  root.onpointerup = e => {
    if (stroke?.pointer === e.pointerId) {
      trace(e);
      stroke = null;
    }
    if (gesture?.pointer !== e.pointerId) return;
    if (gesture.kind === "hold" && b.action === gesture.action) input("release");
    else swipe(e);
    gesture = null;
  };
  root.onpointercancel = e => {
    if (stroke?.pointer === e.pointerId) stroke = null;
    if (gesture?.pointer !== e.pointerId) return;
    if (gesture.kind === "hold" && b.action === gesture.action) input("cancel");
    gesture = stroke = null;
  };

  document.addEventListener("keydown", e => {
    if (speech.open || panel.open || (!b.action && !Game.canDefend(b))) return;
    if (!["Space", "Enter", "ArrowLeft", "ArrowRight"].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code.startsWith("Arrow")) input(e.code === "ArrowLeft" ? "left" : "right");
    else if (!b.action) input("guard");
    else input(Game.arts[b.action.move].kind === "hold" ? "hold" : "tap");
  }, { signal });
  document.addEventListener("keyup", e => {
    if (["Space", "Enter"].includes(e.code) && b.action && b.action.heldAt !== null) input("release");
  }, { signal });
  document.addEventListener("visibilitychange", () => {
    last = Math.floor(performance.now());
    if (document.hidden) {
      gesture = null;
      if (b.action) b.action.heldAt = null;
      save();
    } else drawTechnique();
  }, { signal });
  window.addEventListener("pagehide", save, { signal });

  drawStats();
  drawTechnique();
  loop();
}
