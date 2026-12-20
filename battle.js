"use strict";

let battleCommand;

function battleScreen() {
  const b = state.battle;
  const boss = b.phase > 0;
  const stage = image(Scenery.island(here().area, here().node, true), "platform");
  screenRoot.innerHTML = `<section class="battle" aria-label="${here().name}での${boss ? `領主戦・第${b.phase}形態` : "野生戦"}">
    <div class="field">
      <div class="actor foe ${boss ? "boss" : ""}">${stage}${pet(b.foe.id, "fighter", b.phase, b.foe.rank)}</div>
      <div class="battle-stats foe-stats night"></div>
      <div class="actor ally">${stage}</div>
      <div class="battle-stats ally-stats night"></div>
      <p class="feedback" role="status">技を選び、指はそのまま下のパッドで入力。</p>
      <button class="timing" hidden></button>
      <span class="omen" aria-hidden="true" hidden></span>
      <div class="threat" role="status" hidden></div>
      <div class="escape" hidden></div>
    </div>
    <div class="combat"><div class="controls">
      <div class="commands"></div>
      <div class="input-pad" hidden aria-hidden="true"></div>
    </div></div>
    <div class="traces" aria-hidden="true"></div>
  </section>`;

  const root = screenRoot.querySelector(".battle");
  const find = selector => root.querySelector(selector);
  const ally = find(".ally"), foe = find(".foe");
  const canvas = foe.querySelector("canvas.fighter");
  const paintBoss = canvas && Sprites.bossMotion(canvas, b.foe.id, b.phase);
  const field = find(".field"), threat = find(".threat"), omen = find(".omen"), escape = find(".escape");
  const message = find(".feedback"), commands = find(".commands"), pad = find(".timing"), traces = find(".traces");
  const combat = find(".combat"), inputPad = find(".input-pad");
  const controller = new AbortController();
  const { signal } = controller;
  const directions = { left: "←", right: "→", up: "↑" };
  const sides = { left: "左", right: "右", up: "上" };
  const dodgeOffsets = { left: "-98% -13%", right: "-2% -13%", up: "-50% -46%" };
  const { warning, perfect } = Game.timing;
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
    if (move === "burst") hint = b.charge === 2 ? "４連撃" : `異なる技 ${b.charge}/2`;
    return command(move, art.icon || move, art.name, hint, move === "burst" && b.charge === 2);
  }

  function drawCommands() {
    const rate = Game.catchRate(b);
    const leaving = b.escapeAt !== null;
    commands.innerHTML = skill("attack") + Game.artsOf(activeId).map(skill).join("") +
      (boss ? skill("burst") :
        command("catch", "stone", "捕獲", !state.stone ? "石がない" : rate ? `${rate}% · ×${state.stone}` : "HP 半分以下", rate && state.stone)) +
      command("potion", "potion", "霊薬", `${state.potion} / ${Game.potionLimit(state)}`) +
      command("swap", "paw", "交代", "仲間を選択") +
      command("flee", "flag", leaving ? "撤退取消" : "撤退", boss ? "領主戦不可" :
        leaving ? "準備中" : `${Game.escapeDelay / 1000}秒・${Game.escapeRate(state)}%`, leaving);
    buttons = [...commands.children].map(button => {
      const hint = button.querySelector("small");
      return { button, move: button.dataset.move, hint, label: hint.textContent };
    });
  }

  function guide(direction) {
    return `<span class="swipe ${direction}" aria-hidden="true"><i></i><i></i><i></i></span>`;
  }

  function showPad(symbol, label, prompt) {
    inputPad.innerHTML = `<span class="pad-ring">${icon(symbol)}</span><span><small>${label}</small>${prompt}</span>`;
  }

  function drawTechnique() {
    pad.hidden = !b.action;
    if (!buttons || !b.action) drawCommands();
    if (!b.action) return;
    const { move, grades, heldAt } = b.action;
    const { name, kind, beats } = Game.arts[move];
    const prompt = kind === "tap" ? "輪でタップ" : kind === "hold" ?
      (heldAt === null ? "長押し → 輪で離す" : "輪で離す！") : `輪で${kind === "left" ? "左" : "右"}にスワイプ`;
    const progress = beats.length > 1 ? `　${grades.length + 1} / ${beats.length}` : "";
    showPad(Game.arts[move].icon || move, name + progress, `${directions[kind] || ""} ${prompt}`);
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
      state.debugInvincible ? "<span>味方は無敵</span>" :
        Game.gap(state) >= 2 ? `<span class="warning">直撃で即死！ ${boss ? "交代推奨" : "捕獲か交代"}</span>` : "",
      b.marked ? "<span>呪印 ×2</span>" : "", b.burn ? `<span>燃焼 ${b.burn}</span>` : "",
      b.shield ? `<span>${Game.arts[b.shield].name}</span>` : "",
    ];
    find(".foe-stats").innerHTML = `${status(b.foe, b.total, b.phase)}${!boss && state.caught.includes(b.foe.id) ? '<span class="captured">捕獲済み</span>' : ""}<span class="effects">${effects.join("")}</span>`;
    find(".ally-stats").innerHTML = status(hero) + (state.party.length > 1 ?
      `<span class="team">${state.party.map(id => pet(id, state.friends[id].hp ? "" : "tired")).join("")}</span>` : "");
  }

  function paint() {
    const left = Game.remaining(b);
    const soon = Game.windingUp(b);
    const now = left <= Game.guardWindow(b);
    if (soon && panel.open) closePanel();
    const imminent = Game.canDefend(b);
    const windup = soon && b.shield !== "frost" && !b.defense;
    if (paintBoss) {
      const still = reducedMotion.matches;
      const charge = !still && soon && b.shield !== "frost" ? 1 - left / warning : 0;
      paintBoss(still ? 0 : b.time, charge);
    }
    foe.classList.toggle("windup", windup);
    omen.hidden = !windup;
    root.classList.toggle("strike", imminent && now);
    if (windup) omen.style.setProperty("--closing", Math.min(left / warning, 1));
    message.hidden = imminent || !!b.action;
    threat.hidden = !imminent;
    inputPad.hidden = !b.action && !imminent;
    inputPad.classList.toggle("defending", imminent);
    if (imminent) {
      const attack = Game.incoming(b);
      const side = Game.direction(b);
      const cue = `${b.swings}-${now}`;
      if (threat.dataset.cue !== cue) {
        threat.dataset.cue = cue;
        const group = attack.hits ? `${attack.hits}連撃 ${attack.step}/${attack.hits}　` : "";
        const when = now ? "今！" : "金色で！";
        const guard = attack.mode === "guard";
        const response = guard ? "追尾・防御のみ" : `${sides[side]}へスワイプ・防御不可`;
        threat.innerHTML = `<strong>${group}${Game.charged(b) ? "大技 " : ""}${when}</strong>
          <span class="cue">${guard ? icon("shield") : guide(side)}${response}</span>`;
        showPad(guard ? "shield" : "wing", group + when,
          guard ? "タップで防御" : `${directions[side]} ${sides[side]}へスワイプ`);
      }
      inputPad.classList.toggle("on-beat", now);
      inputPad.style.setProperty("--distance", Math.min(1, Math.max(0, (left - Game.guardWindow(b)) / 900)));
    }
    escape.hidden = b.escapeAt === null;
    if (!escape.hidden) {
      const text = `撤退まで ${((b.escapeAt - b.time) / 1000).toFixed(1)} 秒`;
      if (escape.textContent !== text) escape.textContent = text;
    }
    if (b.action) {
      const elapsed = b.time - b.action.start;
      const until = notes[b.action.grades.length].beat - elapsed;
      inputPad.classList.toggle("on-beat", Math.abs(until) <= perfect);
      inputPad.style.setProperty("--distance", Math.min(1, Math.max(0, until / 800)));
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

  function captureEffect(success) {
    const fx = document.createElement("span");
    fx.className = `capture-fx ${success ? "capture-success" : "capture-failure"}`;
    fx.setAttribute("aria-hidden", "true");
    fx.innerHTML = `<span class="capture-ring"></span><span class="capture-gem">${icon("stone")}</span>
      ${Array.from({ length: 8 }, (_, i) => `<i style="--angle:${i * 45}deg"></i>`).join("")}
      <b>${success ? "捕獲成功！" : "捕獲失敗！"}</b>`;
    let sounded = false;
    function successSound() {
      if (sounded) return;
      sounded = true;
      playSound("caught");
    }
    // 成功表示の開始は石が光るタイミングに合わせている。
    if (success) fx.querySelector("b").addEventListener("animationstart", successSound, { once: true });
    field.append(fx);
    if (!success) {
      setTimeout(() => fx.remove(), 1550);
      return;
    }
    foe.classList.add("sealed");
    // 途中で「動きを減らす」に切り替えて演出がキャンセルされても結果へ進む。
    return Promise.allSettled(fx.getAnimations({ subtree: true }).map(animation => animation.finished))
      .then(successSound);
  }

  function animate(actor, offsets) {
    if (reducedMotion.matches) return;
    actor.querySelector(".fighter").animate(offsets.map(translate => ({ translate })), { duration: 330, easing: "ease-out" });
  }

  function effects(result) {
    const { event, move, grade, damage, healed, defense } = result;
    if (grade) playSound(move);
    if (event === "lost") playSound("defeat");
    else if (event === "phase") playSound(event);
    else if (event === "defense" && defense) playSound(defense);
    else if (event === "enemy" && damage) playSound("hit");
    else if (event === "start") playSound("select");
    else if (move === "potion") playSound("prayer");
    if (event === "enemy" || event === "lost") {
      if (result.frozen) impact(foe, "frost", "封じた！");
      else if (paintBoss && finalArea()) animate(foe, ["-50% 0", "-94% 26%", "-68% 7%", "-50% 0"]);
      else if (paintBoss) animate(foe, ["-50% 0", "-52% 18%", "-84% 13%", "-50% 0"]);
      else animate(foe, ["-50% 0", "-78% 12%", "-50% 0"]);
      if (damage) {
        impact(ally, "rage", `−${damage}`);
        animate(ally, ["-50% 0", "-68% -5%", "-44% 0", "-50% 0"]);
      }
    } else if (event === "defense" && defense) {
      if (defense === "dodge") animate(ally, ["-50% 0", dodgeOffsets[Game.direction(b)], "-50% 0"]);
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
    else if (event === "command" && move === "catch") {
      playSound("hit");
      captureEffect(false);
    }
    else if (event === "trapped") impact(ally, "miss", "撤退失敗");
  }

  function handle(result) {
    if (result.event === "blocked") return notify(result.text);
    if (result.event === "caught") captureMusic = true;
    writeMessage(message, result.text);
    if (!reducedMotion.matches && !b.action) message.animate([{ opacity: 0, translate: "-50% -25%" }, { opacity: 1, translate: "-50% -50%" }], 170);
    effects(result);
    save();
    if (state.battle !== b) {
      controller.abort();
      cancelAnimationFrame(frame);
      closePanel();
      find(".foe-stats").innerHTML = status(b.foe, b.total, b.phase);
      if (result.event === "lost") {
        find(".ally-stats").innerHTML = status({ ...state.friends[result.defeated], hp: 0 });
        ally.classList.add("fallen");
      }
      root.inert = true;
      root.classList.add("finished");
      if (result.event === "caught") {
        captureEffect(true).then(() => battleResult(result));
      } else {
        setTimeout(() => battleResult(result), result.event === "flee" ? 0 : 520);
      }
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
    if (signal.aborted || document.hidden || screenRoot.inert || speech.open) return;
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
    if (!button || button.disabled) return;
    const move = button.dataset.move;
    if (e.detail && Game.arts[move]) return;
    battleCommand(move);
  };

  function input(kind) {
    const action = b.action, swing = b.swings;
    sync();
    if (!signal.aborted && !speech.open && !panel.open && b.action === action && b.swings === swing) {
      const result = Game.react(state, kind);
      handle(result);
      return result;
    }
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
    setTimeout(() => segment.remove(), reducedMotion.matches ? 100 : 340);
    stroke = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
  }

  root.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || signal.aborted) return;
    stroke = null;
    trace(e);
    if (!field.contains(e.target) && !combat.contains(e.target)) return;
    const move = e.target.closest("[data-move]:enabled")?.dataset.move;
    if (move && !Game.arts[move]) return;
    if (!move && !b.action && !Game.canDefend(b)) return;
    // 技の選択から指を離さなくても、押したまま長押し・スワイプへ移れる。
    root.setPointerCapture(e.pointerId);
    if (move) {
      battleCommand(move);
      if (!b.action || signal.aborted) return;
    }
    const kind = b.action && Game.arts[b.action.move].kind;
    if (kind === "tap") {
      if (!move) input("tap");
      return;
    }
    gesture = { pointer: e.pointerId, x: e.clientX, y: e.clientY, action: b.action, swing: b.swings, kind, move };
    if (kind === "hold") input("hold");
    else if (!b.action && Game.incoming(b).mode === "guard") input("guard");
  };

  function swipe(e) {
    if (!gesture || gesture.pointer !== e.pointerId || gesture.kind === "hold") return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    if ((horizontal ? Math.abs(dx) : -dy) < 32) return;
    if (gesture.action === b.action && gesture.swing === b.swings &&
        (gesture.action || Game.incoming(b).mode !== "guard")) {
      input(horizontal ? (dx < 0 ? "left" : "right") : "up");
    }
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
    if (gesture.kind === "hold" && b.action === gesture.action) {
      sync();
      if (!signal.aborted && b.action === gesture.action) {
        // 最初の短いタップは選択だけ。続けて押し直す従来の操作も受け付ける。
        if (gesture.move && b.time - b.action.start < 260) {
          b.action.heldAt = null;
          drawTechnique();
          save();
        } else input("release");
      }
    } else {
      swipe(e);
    }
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
    if (!["Space", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code.startsWith("Arrow")) input(e.code.slice(5).toLowerCase());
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
