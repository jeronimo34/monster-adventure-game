"use strict";

const screenRoot = document.getElementById("screen");
const sky = document.getElementById("sky");
const panel = document.getElementById("panel");
const speech = document.getElementById("speech");
const sentence = document.getElementById("sentence");
const phrase = document.getElementById("phrase");
const notice = document.getElementById("notice");
const startup = document.getElementById("startup");
const storageKey = document.currentScript.dataset.saveKey || "monster-adventure-game:3";
const debugMode = document.currentScript.dataset.debug === "true";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let saveIssue = "";
let firstLaunch = false;
let noticeTimer;

const rarityLabels = { common: "普通", bronze: "銅", silver: "銀", gold: "金", rainbow: "虹色" };
function epithet({ name, rarity }) {
  return `<span class="epithet ${rarity}" title="二つ名のレア度：${rarityLabels[rarity]}">${name}</span>`;
}

function unitName(unit) {
  return epithet(Game.prefix(unit)) + Game.species(unit.id).name;
}

function writeMessage(el, text) {
  const trait = Game.prefixes.find(p => text.includes(p.name));
  if (!trait) {
    el.textContent = text;
    return;
  }
  const start = text.indexOf(trait.name);
  el.textContent = text.slice(0, start);
  el.insertAdjacentHTML("beforeend", epithet(trait));
  el.append(text.slice(start + trait.name.length));
}

function notify(text) {
  clearTimeout(noticeTimer);
  const host = panel.open ? panel : document.body;
  host.append(notice);
  writeMessage(notice, text);
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2400);
}

function load() {
  try {
    const data = localStorage.getItem(storageKey);
    if (!data) {
      firstLaunch = true;
      return Game.newGame();
    }
    const s = JSON.parse(data);
    Game.upgradeSave(s);
    if (Game.canResume(s, debugMode)) return s;
    saveIssue = "セーブデータを読めません。設定で初期化するまで上書きしません。";
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof DOMException)) throw error;
    saveIssue = "セーブデータを開けません。設定を確認してください。";
  }
  return Game.newGame();
}

let state = load();
const earnedBadges = () => Game.achievements(state).filter(badge => badge.earned);
const announced = new Set(earnedBadges().map(badge => badge.name));

function announceAchievements() {
  if (state.battle || speech.open || panel.open) return;
  const unlocked = earnedBadges().filter(badge => !announced.has(badge.name));
  if (!unlocked.length) return;
  for (const badge of unlocked) announced.add(badge.name);
  const banner = document.createElement("div");
  banner.className = "achievement-banner night";
  banner.setAttribute("role", "status");
  banner.innerHTML = `${icon("star")}<span>実績達成！<br>${unlocked.map(badge => badge.name).join(" ・ ")}</span>`;
  screenRoot.append(banner);
  setTimeout(() => banner.remove(), 3200);
}
speech.addEventListener("close", announceAchievements);
panel.addEventListener("close", announceAchievements);

const here = () => Game.here(state);
const region = () => Game.areas[here().area];
const chapter = () => Game.progress(state);
const finalArea = () => here().area === Game.regions.length - 1;
const world = () => Game.world(state);
const catalogSize = () => Game.catalog(state).length;

function save() {
  if (saveIssue) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    saveIssue = "このブラウザでは進行を保存できません。";
    notify(saveIssue);
  }
}

const music = new Audio();
music.loop = true;
music.volume = 0.35;
const activeSounds = new Set();
const failedSounds = new Set();
const AudioEngine = window.AudioContext || window.webkitAudioContext;
// file: で直接開いた場合はfetchできないため、事前読込した音声要素を使う。
const soundContext = AudioEngine && location.protocol !== "file:" ? new AudioEngine({ latencyHint: "interactive" }) : null;
const soundBuffers = new Map();
const soundPools = new Map();
const soundsReady = Promise.all(Object.values(MOD.sounds || {}).map(async src => {
  if (!soundContext) {
    const pool = Array.from({ length: 4 }, () => {
      const sound = new Audio(src);
      sound.preload = "auto";
      sound.load();
      return sound;
    });
    soundPools.set(src, pool);
    return;
  }
  try {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    soundBuffers.set(src, await soundContext.decodeAudioData(await response.arrayBuffer()));
  } catch (error) {
    failedSounds.add(src);
    console.error(`効果音を読み込めません: ${src}`, error);
    notify("効果音を読み込めません。接続と素材の設定を確認してください。");
  }
}));

function unlockSound() {
  if (!soundContext || state.muted || soundContext.state === "running") return;
  soundContext.resume().catch(error => {
    if (error.name === "NotAllowedError") return;
    console.error("効果音の再生を開始できません。", error);
    notify("効果音の再生を開始できません。サウンド設定を確認してください。");
  });
}

let track, captureMusic = false;
function musicSource() {
  const scene = captureMusic ? "battle" : Game.musicScene(state, panel.open && !!panel.dataset.town);
  const fallback = { final3: "final", ex3: "ex" }[scene] || scene;
  return state.muted ? null : MOD.music[scene] || MOD.music[fallback] ||
    (state.battle?.phase && MOD.music.boss) || null;
}

function syncMusic() {
  if (startup.isConnected) return;
  const src = musicSource();
  if (track === src) return;
  track = src;
  music.pause();
  if (src) {
    music.src = src;
    music.play().catch(error => {
      if (track !== src || error.name === "AbortError") return;
      track = null;
      if (error.name !== "NotAllowedError") notify("BGMを再生できません。素材の設定を確認してください。");
    });
  }
}

function playSound(name) {
  const src = MOD.sounds?.[name];
  if (state.muted || !src || failedSounds.has(src)) return;
  if (soundContext) {
    const buffer = soundBuffers.get(src);
    if (!buffer || soundContext.state !== "running") return;
    const source = soundContext.createBufferSource();
    const gain = soundContext.createGain();
    source.buffer = buffer;
    gain.gain.value = name === "select" ? 0.09 : 0.22;
    source.connect(gain).connect(soundContext.destination);
    const stop = () => source.stop();
    activeSounds.add(stop);
    source.onended = () => {
      activeSounds.delete(stop);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    return;
  }
  const sound = soundPools.get(src)?.find(sound => sound.paused || sound.ended);
  if (!sound) return;
  sound.currentTime = 0;
  sound.volume = name === "select" ? 0.09 : 0.22;
  const stop = () => sound.pause();
  activeSounds.add(stop);
  sound.onended = () => activeSounds.delete(stop);
  sound.play().catch(error => {
    activeSounds.delete(stop);
    if (error.name === "AbortError" || error.name === "NotAllowedError") return;
    failedSounds.add(src);
    notify("効果音を再生できません。素材の設定を確認してください。");
  });
}

document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("pointerdown", unlockSound, { capture: true });
document.addEventListener("keydown", unlockSound, { capture: true });
document.addEventListener("click", syncMusic);
document.addEventListener("error", e => {
  if (e.target instanceof HTMLImageElement) notify("画像を読み込めません。素材の設定を確認してください。");
}, true);

function say(who, lines, done) {
  let i = 0, timer;
  document.getElementById("speaker").textContent = who;
  const reveal = () => {
    clearInterval(timer);
    writeMessage(phrase, lines[i]);
    speech.classList.add("ready");
  };
  const type = () => {
    speech.classList.remove("ready");
    sentence.setAttribute("aria-label", lines[i]);
    phrase.textContent = "";
    if (state.instant || reducedMotion.matches) {
      reveal();
      return;
    }
    const chars = Array.from(lines[i]);
    let n = 0;
    timer = setInterval(() => {
      writeMessage(phrase, chars.slice(0, ++n).join(""));
      if (n === chars.length) reveal();
    }, 34);
  };
  sentence.onclick = () => {
    if (!speech.classList.contains("ready")) reveal();
    else if (++i < lines.length) type();
    else {
      speech.close();
      if (done) done();
    }
  };
  speech.oncancel = e => { e.preventDefault(); sentence.click(); };
  speech.showModal();
  type();
}

const image = (src, cls = "") => `<img src="${src}" class="${cls}" alt="" draggable="false">`;
const icon = name => image(Sprites.icon(name), `icon ${name}`);
function pet(id, cls = "", phase = 0, rank = state.friends[id]?.rank || 0) {
  const shape = Game.species(id).shape;
  const starDragon = phase && id === Game.regions.at(-1).boss;
  const outerGod = phase && id === Game.areas.at(-1).boss;
  const floating = [1, 4, 7, 12, 13, 16].includes(shape) || id === Game.ultimateId || starDragon;
  const idle = floating ? "hovering" : [0, 6, 10, 14].includes(shape) ? "prowling" : "breathing";
  const classes = `pet ${idle} rank-${rank} ${cls}${outerGod ? " outer-god" : ""}`;
  if ((starDragon || outerGod) && !Sprites.customMonster(id, phase)) {
    return `<canvas class="${classes}" aria-hidden="true"></canvas>`;
  }
  return image(Sprites.monster(id, phase, rank), classes);
}
const land = (area, node) => image(Scenery.island(area, node), "land");
const wallet = () => `<span class="currency">${icon("coin")}${state.gold}<small>G</small></span>`;
const stones = () => `<span class="currency">${icon("stone")}${state.stone}</span>`;
const pad = n => String(n).padStart(2, "0");

function status(unit, total = Game.maxHp(unit), phase = 0) {
  const hp = unit.hp / total;
  return `<span class="stats">
    <span class="stat-line"><b class="rank-${unit.rank}">${phase ? Game.species(unit.id).name : unitName(unit)}</b><span class="power">戦力 ${Game.strength(unit, phase)}</span></span>
    <span class="meter"><span class="hp">HP</span>
      <span class="gauge"><span class="${hp > 0.5 ? "high" : hp > 0.25 ? "half" : "low"}" style="width:${hp * 100}%"></span></span>
      <span class="numbers">${unit.hp}<small> / ${total}</small></span>
    </span>
  </span>`;
}

function questReady() {
  const q = region().quest;
  return q && chapter().quest === "active" && chapter()[q.stat] >= q.count;
}

function mapNode({ id, area, node, name }) {
  const current = state.point === id;
  const unlocked = Game.reachable(state, id);
  const visited = state.visited.includes(id);
  const wild = !!Game.areas[area].encounters[node];
  const missing = wild && unlocked ? Game.uncaughtAt(state, id).length : 0;
  const imprint = Game.echoes.indexOf(id);
  const echo = imprint >= 0 && imprint < state.echo;
  const mark = current ? "" : visited ? "check" : node === 6 ? "crown" : !unlocked ? "lock" : "";
  const description = current ? "現在地" : !unlocked ? "未開通" : visited ? "踏破済み" : wild ? "未探索" :
    Game.seals[node] ? "封印" : node === 6 ? "領主" : node === 0 ? "町" : "回復";
  return `<button class="node ${current ? "current" : ""} ${unlocked ? "" : "locked"}"
    data-do="visit" data-id="${id}" aria-label="${name}（${description}${missing ? `・未捕獲${missing}種` : ""}${echo ? `・残響の印 ${imprint + 1}` : ""}）">
    ${land(area, node)}
    ${current ? `<span class="pointer"></span>${pet(Game.lead(state).id, "traveler")}` : ""}
    ${wild && !visited ? '<span class="mystery" aria-hidden="true">?</span>' : ""}
    ${missing ? `<span class="uncaught-mark" aria-hidden="true">未捕獲${missing}種</span>` : ""}
    ${echo ? `<span class="echo-mark" aria-hidden="true">${icon("star")}印 ${imprint + 1}</span>` : ""}
    <span class="place">${mark ? icon(mark) : ""}${name}</span>
  </button>`;
}

let mapCenter = null;

function mapScreen() {
  const old = document.getElementById("atlas");
  const leader = Game.lead(state);
  const menus = [["party", "paw", "仲間"], ["bag", "bag", "道具"], ["home", "bell", "町"],
    ["dex", "book", "図鑑"], ["quest", "scroll", region().quest ? "依頼" : "余話"], ["achievements", "star", "実績"]];
  const areas = world();
  const open = areas.map(r => Game.reachable(state, r.start));
  const total = areas.reduce((n, r) => n + r.places.length, 0);
  const bells = Game.regions.filter(r => state.visited.includes(r.start + 6)).length;
  const progress = state.visited.includes(Game.finalCastle) ? `残響の印 ${state.echo} / ${Game.echoes.length}` : `鐘 ${bells} / ${Game.regions.length}`;
  screenRoot.innerHTML = `
    <header class="hud">
      <button class="region night" data-do="center" aria-label="地図を現在地に戻す。${region().name}、${progress}">
        ${icon("compass")}
        <span><small>${progress}　踏破 ${state.visited.length} / ${total}</small><b>${region().name}</b></span>
      </button>
      <div class="tools">
        <button class="resources night" data-do="bag">${wallet()}${stones()}</button>
        <button class="settings night" data-do="settings" aria-label="設定">${icon("gear")}</button>
      </div>
    </header>
    <section id="atlas" data-point="${state.point}" aria-label="王国の地図・右へスクロール" tabindex="0">
      <div id="world">
        ${areas.map((r, area) => `<div class="biome ${open[area] ? "" : "veiled"}" data-start="${r.start}" style="--mist:${Scenery.themes[area].light}">
          <div class="gate ${open[area] ? "open" : ""}">${icon(!open[area] ? "lock" : area ? "bell" : "compass")}
            ${!open[area] ? `${pad(area + 1)}　霧の向こう　前の領主を倒すと開通` :
              area ? r.name : "金の道をたどろう　右へ →"}
          </div>
        </div>`).join("")}
        <svg id="routes" aria-hidden="true"></svg>
        ${Game.points.filter(p => open[p.area]).map(mapNode).join("")}
      </div>
    </section>
    <div class="trail" aria-label="地図を見渡す">
      ${areas.map((r, area) => `<button class="${area === here().area ? "current" : ""} ${open[area] ? "open" : ""}"
        data-do="look" data-id="${r.start}" aria-label="地図を${open[area] ? r.name : `第${area + 1}領域の霧`}までスクロール">
        ${open[area] ? (r.quest ? pad(area + 1) : "EX") : icon("lock")}</button>`).join("")}
    </div>
    <footer class="dock">
      <button class="partner night" data-do="party">
        <span class="portrait">${pet(leader.id)}</span>${status(leader)}
      </button>
      <nav aria-label="冒険メニュー">
        ${menus.map(([action, art, label]) => `<button class="tile" data-do="${action}">${icon(art)}${label}
          ${action === "quest" && questReady() ? '<i class="badge">!</i>' : ""}</button>`).join("")}
      </nav>
    </footer>`;
  const map = document.getElementById("atlas");
  map.onwheel = e => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    e.preventDefault();
    map.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1);
  };
  map.onscroll = mapSky;
  layoutMap(old ? mapCenter : null);
  if (old && Number(old.dataset.point) !== state.point) centerMap();
}

let skyFrame = null, skyLayers = [], skyBlend = 0;

function paintSky(panning = false) {
  const tick = Math.floor(performance.now() / 50);
  const [west, east] = skyLayers;
  if (!panning && tick === west.tick) return;
  const frame = layer => {
    if (layer.tick !== tick) layer.paint?.(tick * 50);
    layer.tick = tick;
    return layer.canvas;
  };
  Scenery.compose(sky, frame(west), skyBlend ? frame(east) : null, skyBlend);
}

function animateSky() {
  paintSky();
  skyFrame = requestAnimationFrame(animateSky);
}

function backdrop(west, east = west, blend = 0) {
  const moving = (startup.isConnected || !state.battle) && !document.hidden && !reducedMotion.matches;
  if (moving !== (skyFrame !== null)) {
    if (skyFrame !== null) cancelAnimationFrame(skyFrame);
    skyFrame = moving ? requestAnimationFrame(animateSky) : null;
    skyLayers = [];
  }
  if (skyLayers[0]?.area === west && skyBlend === blend && (!blend || skyLayers[1]?.area === east)) return;

  const layer = area => {
    const cached = skyLayers.find(item => item.area === area);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    return { area, canvas, paint: Scenery.sky(canvas, area, moving) };
  };
  const left = layer(west);
  // 境界で引き返しても描き直さずに済むよう、画面外の１枚は更新せずに残す。
  const right = blend ? layer(east) : skyLayers.find(item => item !== left);
  skyLayers = right ? [left, right] : [left];
  skyBlend = blend;
  paintSky(true);
}

function mapSky() {
  if (startup.isConnected) return backdrop(0);
  const map = document.getElementById("atlas");
  if (!map) return;
  const areas = world();
  const width = map.clientWidth, span = map.scrollWidth / areas.length;
  const limit = map.scrollWidth - width;
  const left = Math.max(0, Math.min(limit, map.scrollLeft));
  // 画面を回転しても同じ地点を見渡せるよう、両端以外は領域単位で中心を保つ。
  mapCenter = left === 0 ? 0 : left === limit ? areas.length : (left + width / 2) / span;
  const west = Math.floor(left / span);
  const blend = west + 1 < areas.length ? Math.max(0, (left + width - (west + 1) * span) / width) : 0;
  const area = blend >= .5 ? west + 1 : west;
  if (map.dataset.view !== String(area)) {
    map.dataset.view = area;
    document.querySelectorAll(".trail button").forEach((el, i) => el.classList.toggle("viewing", i === area));
  }
  const visible = i => Game.reachable(state, areas[i].start) ? i : -1;
  const a = visible(west), b = blend ? visible(west + 1) : a;
  backdrop(a, b, a === b ? 0 : blend);
}

reducedMotion.addEventListener("change", mapSky);
document.addEventListener("visibilitychange", mapSky);

function centerMap(id = state.point, smooth = true) {
  const map = document.getElementById("atlas");
  const point = map.querySelector(`.node[data-id="${id}"]`);
  const fog = map.querySelector(`.biome[data-start="${id}"]`);
  const left = point ? point.offsetLeft - map.clientWidth * .42 : fog.offsetLeft + (fog.offsetWidth - map.clientWidth) / 2;
  map.scrollTo({ left,
    behavior: smooth && !reducedMotion.matches ? "smooth" : "instant" });
}

function layoutMap(center) {
  const map = document.getElementById("atlas");
  if (!map) return;
  const w = map.clientWidth, h = map.clientHeight;
  const base = Math.min(164, h * .30, Math.max(98, w * .16));
  const column = Math.ceil(Math.max(122, base * 1.35, w / 7));
  const lane = Math.min(h * .326, base * 2.1);
  const span = column * 7;
  document.getElementById("world").style.width = `${span * world().length}px`;
  const positions = [[0, 0], [-0.73, 1], [0.73, 1], [0, 2], [-0.55, 4], [0.55, 4], [0, 5],
    [-1, 2], [1, 3], [-1, 3], [-1, 5], [0, 3], [1, 2], [1, 5]];
  const centers = Game.points.map(({ area, node }) => {
    const [row, depth] = positions[node];
    return [column * (.85 + area * 7 + depth), h / 2 + lane * row];
  });
  map.querySelectorAll(".biome").forEach((el, i) => {
    el.style.width = `${span}px`;
    el.style.left = `${i * span}px`;
  });
  map.querySelectorAll(".node").forEach(el => {
    const i = Number(el.dataset.id);
    const [x, y] = centers[i];
    const { node } = Game.points[i];
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    const scale = node === 0 || node === 6 ? 1.12 : Game.seals[node] ? 0.92 : 1;
    el.style.width = `${base * scale}px`;
  });
  const dot = Math.max(2, Math.min(4, base / 43));
  const visible = world().map(r => Game.reachable(state, r.start));
  document.getElementById("routes").innerHTML = Game.paths.filter(([, b]) => visible[Game.points[b].area]).map(([a, b]) => {
    const [x1, y1] = centers[a], [x2, y2] = centers[b];
    const open = state.visited.includes(a) || state.visited.includes(b);
    const bend = ((a + b) % 3 === 0 ? -1 : 1) * base * 0.14;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + bend;
    const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
    return `<g stroke-linecap="round" fill="none" class="${open ? "lit" : ""}">
      <path d="${d}" stroke-width="${dot + 2}" stroke="#050911b0"/>
      <path d="${d}" stroke-width="${dot}" stroke-dasharray="${dot * 0.9} ${dot * 2.2}"
        stroke="${open ? "#ffdd91" : "#9ba9b5"}"/>
    </g>`;
  }).join("");
  if (center === null) centerMap(state.point, false);
  else map.scrollLeft = center * span - w / 2;
  mapSky();
}

function closePanel() {
  if (state.candidate && panel.classList.contains("choice")) return;
  if (panel.open) panel.close();
  syncMusic();
}

function sheet(title, content, { back, town = false, style = "" } = {}) {
  panel.className = style;
  panel.dataset.town = town ? "yes" : "";
  panel.innerHTML = `<div class="sheet">
    <header>
      ${back ? `<button class="plain back" aria-label="戻る" data-do="${back}">‹</button>` : ""}
      <h2 id="panel-title">${title}</h2>
      ${style === "choice" ? "" : '<button class="plain close" aria-label="閉じる" data-do="close">×</button>'}
    </header>
    <div class="contents">${content}</div>
  </div>`;
  if (!panel.open) panel.showModal();
  syncMusic();
}

panel.addEventListener("click", e => { if (e.target === panel) closePanel(); });
panel.addEventListener("cancel", e => { if (state.candidate) e.preventDefault(); });
panel.addEventListener("close", syncMusic);

function keeper(breaking = false) {
  const revealed = Game.allQuestsDone(state);
  const shards = breaking ? Array.from({ length: 16 }, (_, i) =>
    `<i style="--angle:${i * 45}deg;left:${i < 8 ? 43 : 54}%"></i>`).join("") : "";
  return `<span class="io ${revealed ? "revealed" : ""} ${breaking ? "shattering" : ""}" role="img" aria-label="${revealed ? "メガネを外した" : "ぐるぐる丸メガネの"}イオ">
    <span class="lantern"></span><span class="glint"></span>${breaking ? `<span class="shards" aria-hidden="true">${shards}</span>` : ""}
  </span>`;
}

function town() {
  const doors = [["rest", "heart", "回復する"], ["fusion", "fusion", "魔物合成"],
    ["people", "chat", "町の人たち"], ["shop", "bag", "ショップ"]];
  sheet(region().places[0], `
    <button class="town-picture" data-do="townQuest">
      ${land(here().area, 0)}${keeper()}
      <span class="keeper-name"><small>灯織り</small>イオ
        <span class="talk">${icon("chat")}話す${questReady() ? '<i class="badge">!</i>' : ""}</span>
      </span>
    </button>
    <div class="grid">
      ${doors.map(([action, art, label]) => `<button class="tile" data-do="${action}">${icon(art)}${label}</button>`).join("")}
    </div>
    <button class="wide tile" data-do="smith">${icon("spark")}二つ名を鍛え直す</button>
    <button class="wide tile accent" data-do="townQuest">${icon("scroll")}イオの${region().quest ? "依頼" : "余話"}
      <small>${!region().quest ? "海の記憶" : chapter().quest === "done" ? "達成済み" : questReady() ? "報告する" : region().quest.title}</small>
    </button>`, { town: true, style: "town" });
}

function introduction() {
  sheet("灯織り イオ", `<div class="request">${keeper()}
    <p>五つの鐘が鳴りやんだ夜から、この王国には朝が来ないんです。<br><br>どうか、領主たちを倒して、もう一度、鐘を鳴らしてください。</p>
    </div><button class="tile wide accent" data-do="close">旅に出る</button>`);
}

function people() {
  sheet("町の人たち", region().villagers.map(([person], i) => `
    <button class="list-row" data-do="talk" data-id="${i}">${icon("chat")}${person}<b class="right">›</b></button>`).join(""),
  { back: "town", town: true });
}

function shop() {
  sheet("ショップ", `<div class="balance">${wallet()}</div>` +
    Object.entries(Game.items).map(([key, item]) => `
      <button class="list-row store" data-do="buy" data-id="${key}" ${state.gold < item.price || (key === "potion" && state.potion >= Game.potionLimit(state)) ? "disabled" : ""}>
        ${icon(key)}<span class="grow">${item.name} × ${state[key]}${key === "potion" ? ` / ${Game.potionLimit(state)}` : ""}<small>${item.info}${key === "potion" && state.potion >= Game.potionLimit(state) ? "・所持上限" : ""}</small></span>
        <span class="price">${item.price} G</span>
      </button>`).join(""), { back: "town", town: true });
}

function questSheet(inTown) {
  const q = region().quest;
  if (!q) {
    sheet("灯織り イオ", `<div class="request">${keeper()}<p>あちらの朝日が、ここでは星になるんです。あなたの灯も、ほら、あんなに遠くに。</p></div>
      <button class="tile wide" data-do="visit" data-id="${Game.finalCastle}">無明の王城へ戻る</button>`,
    { back: inTown ? "town" : null, town: inTown });
    return;
  }
  const status = chapter().quest;
  const done = status === "done";
  let action = "takeQuest", label = "依頼を受ける";
  if (done) label = "達成済み";
  else if (status === "active" && !questReady()) label = "進行中";
  else if (!inTown) {
    action = "visit";
    label = `${region().places[0]}へ`;
  } else if (questReady()) label = "報酬を受け取る";
  const message = Game.allQuestsDone(state) ? "ふふ、もうメガネはいりません。あなたが灯した世界を、この目で見たいから。" :
    done ? "ここの灯は、もう消えません。ほかの町でも私の灯を探してくださいね。" :
    questReady() ? "あなたの足音、ずっと待っていました。さあ、灯をひとつ戻しましょう。" :
    status === "active" ? "強い相手には、新しい仲間を。町でふたつの命を紡ぐこともできますよ。" :
    "私はイオ。五つの町を巡り、消えた灯を織り直しています。少し、お力を貸してくれませんか。";
  sheet("灯織り イオ", `<div class="quest">
    ${inTown ? `<div class="request">${keeper()}<p>${message}</p></div>` : ""}
    <div class="lights">${Game.regions.map((r, i) => `<span class="${state.journey[i].quest === "done" ? "lit" : ""}">
      ${icon("flame")}${r.places[0]}</span>`).join("")}</div>
    <h3>${q.title}</h3><p>${q.goal}　${Math.min(chapter()[q.stat], q.count)} / ${q.count}</p>
    <div class="reward">報酬 ${icon("coin")}150 G ${icon("stone")}× 3</div>
    <button class="tile wide accent" data-do="${action}" data-id="${region().start}"
      ${done || (status === "active" && !questReady()) ? "disabled" : ""}>${label}</button>
    ${inTown && Game.allQuestsDone(state) && !state.giftReceived ? '<button class="tile wide accent" data-do="claimGift">イオから特別な仲間を受け取る</button>' : ""}
    ${inTown ? "" : '<button class="plain" data-do="home">町でイオに会う</button>'}
  </div>`, { back: inTown ? "town" : null, town: inTown });
}

function presentGift(breaking) {
  sheet("五つの灯", `<div class="gift">
    ${keeper(breaking && !reducedMotion.matches)}
    <div>
      <p>「ああ、朝ってこんな色だったのね。<br>五つの灯から生まれたこの子を、あなたに」</p>
      ${specimen(state.friends[Game.giftId])}
      <p class="note">イオからの贈り物は一度きり。最強の魔物を生む合成に必要です。</p>
      <button class="tile wide accent" data-do="party">仲間を見る</button>
    </div>
  </div>`, { back: "town", town: true });
}

function bonuses(trait) {
  return [["HP", trait.hp], ["攻撃", trait.attack], ["防御", trait.defense]]
    .filter(([, n]) => n).map(([label, n]) => `${label}${n > 0 ? "＋" : ""}${n}%`).join("　") || "補正なし";
}

function specimen(unit) {
  return `<div class="specimen">${pet(unit.id, "", 0, unit.rank)}
    <div><strong class="rank-${unit.rank}">${unitName(unit)}</strong>
      <p>${Game.ranks[unit.rank]}　戦力 ${Game.strength(unit)}　最大HP ${Game.maxHp(unit)}</p>
      <small>${bonuses(Game.prefix(unit))}</small></div></div>`;
}

function comparison() {
  const unit = state.candidate;
  sheet("残す仲間を選ぶ", `<p>同じ種は１体まで。選ばなかった個体は野に帰ります。</p>
    ${specimen(state.friends[unit.id])}<button class="tile wide" data-do="choose" data-id="old">今の仲間を残す</button>
    ${specimen(unit)}<button class="tile wide accent" data-do="choose" data-id="new">新しい個体に替える</button>`,
  { style: "choice", town: here().node === 0 });
}

function smith(id, former) {
  if (!id) return party("smith");
  const unit = state.friends[id];
  sheet("二つ名の鍛え直し", `<div class="balance">${wallet()}</div>
    ${former ? `<p>${epithet(former)} → ${epithet(Game.prefix(unit))}</p>` : ""}
    ${specimen(unit)}
    <button class="tile wide accent" data-do="reforge" data-id="${id}" ${state.gold < Game.reforgeCost ? "disabled" : ""}>
      ${icon("spark")}再抽選　${Game.reforgeCost} G</button>
    <details class="odds"><summary>二つ名のレア度・確率・効果</summary>
      ${Game.prefixes.map(p => `<p>${epithet(p)}（${rarityLabels[p.rarity]}・${p.weight}%）　${bonuses(p)}</p>`).join("")}
    </details>`, { back: "smith", town: true });
}

function fusion() {
  const cards = Game.recipes.filter(r => state.visited.includes(Game.areas[Game.species(r.child).area].start))
    .sort((a, b) => Game.species(b.child).area - Game.species(a.child).area)
    .map(({ parents, child }) => {
      const result = Game.species(child);
      const learned = state.fused.includes(child);
      const ready = parents.every(id => state.friends[id]);
      const pair = parents.map(id => `<span class="${state.friends[id] ? "" : "missing"}">
        ${state.seen.includes(id) ? `${pet(id)}${Game.species(id).name}` : '<b class="unknown">？</b>'}<small>${state.friends[id] ? epithet(Game.prefix(state.friends[id])) : state.seen.includes(id) ? "未加入" : "未発見"}</small>
      </span>`).join("<b>＋</b>");
      return `<div class="recipe">
        <div class="pair">${pair}<b>→</b><span>${learned ? `${pet(child)}${result.name}<small>戦力 ${result.power}</small>` :
          '<b class="unknown">？</b><small>未合成</small>'}</span></div>
        <button class="tile wide ${ready ? "accent" : ""}" data-do="previewFuse" data-id="${child}" ${ready ? "" : "disabled"}>
          ${learned && result.exclusive ? '<small class="exclusive">合成限定</small>' : ""}${ready ? "合成を確認" : "仲間が足りない"}
        </button>
      </div>`;
    });
  sheet("魔物合成", `<p class="note">魔物を合成して、新たな魔物を生み出します。合成元は失われます。</p>${cards.join("")}`,
    { back: "town", town: true });
}

function previewFuse(id) {
  const { parents } = Game.recipes.find(r => r.child === id);
  const result = state.fused.includes(id) ? Game.species(id).name : "？";
  sheet(`合成先　${result}`, `<p class="danger">この２体はパーティからも消え、元に戻せません。</p>
    ${parents.includes(Game.giftId) ? '<p class="danger">灯紡ぎの雛は一度きりの贈り物です。合成後にもう一度受け取ることはできません。</p>' : ""}
    ${parents.map(p => specimen(state.friends[p])).join("")}
    <p>子の二つ名はランダムです。仲間と同種なら残す１体を選べます。</p>
    <button class="tile wide accent" data-do="fuse" data-id="${id}">親２体を消費して合成</button>
    <button class="plain" data-do="fusion">やめる</button>`, { back: "fusion", town: true });
}

function bag() {
  sheet("道具", `<div class="balance">${wallet()}</div>
    ${Object.entries(Game.items).map(([key, item]) => `<div class="list-row">
      ${icon(key)}<span class="grow">${item.name} × ${state[key]}${key === "potion" ? ` / ${Game.potionLimit(state)}` : ""}<small>${item.info}</small></span>
      ${key === "potion" ? `<button class="tile compact" data-do="medicine" ${state.potion ? "" : "disabled"}>使う</button>` : ""}
    </div>`).join("")}`);
}

let partySelection = null;
let partySortByStrength = false;
function party(mode = "leader", selected = null) {
  const heal = mode === "medicine", swap = mode === "swap", smith = mode === "smith";
  const reserves = swap ? [] : Object.keys(state.friends).map(Number).filter(id => !state.party.includes(id));
  if (partySortByStrength) reserves.sort((a, b) => Game.strength(state.friends[b]) - Game.strength(state.friends[a]) || a - b);
  const title = swap ? "交代する" : heal ? `霊薬 × ${state.potion}` : smith ? "鍛え直す仲間" : "仲間";
  const rows = [...state.party, ...reserves].map((id, i) => {
    const unit = state.friends[id];
    const disabled = heal ? Game.ratio(unit) === 1 || !state.potion : swap && (!unit.hp || !i);
    return `${i === state.party.length && reserves.length ? `<h3>控え（${partySortByStrength ? "戦力順" : "図鑑番号順"}）</h3>
      <button class="tile compact" data-do="partySort" data-id="${mode}">${partySortByStrength ? "図鑑番号順にする" : "戦力順にする"}</button>` : ""}
      <button class="list-row party-row" data-do="${mode === "leader" ? "partyPick" : mode}" data-id="${id}" ${disabled ? "disabled" : ""}>
        ${pet(id)}
        <span class="grow">${status(unit)}
          <small>${bonuses(Game.prefix(unit))}</small>
          <small>${Game.artsOf(id).map(move => Game.arts[move].name).join(" ・ ")}</small>
          ${Game.species(id).exclusive ? '<small class="exclusive">合成限定</small>' : ""}
          ${unit.rank ? `<small class="rank-${unit.rank}">${Game.ranks[unit.rank]}</small>` : ""}
        </span>
        <span class="tag">${smith ? "選択" : heal ? "使う" : swap ? (!i ? "先頭" : "交代") :
          id === selected ? "選択中" : i === 0 ? "先頭" : i < state.party.length ? `出撃 ${i + 1}` : "控え"}</span>
      </button>`;
  });
  const hint = mode === "leader" ? `<p class="note">${selected === null ? "入れ替える仲間を２体選ぼう。" : "入れ替え先を選ぼう。同じ仲間を選ぶと解除します。"}</p>` : "";
  const add = mode === "leader" && selected !== null && reserves.includes(selected) && state.party.length < 3 ?
    `<button class="tile wide accent" data-do="partyAdd" data-id="${selected}">選択した仲間を出撃枠に追加</button>` : "";
  sheet(title, hint + add + rows.join(""), { back: heal ? "bag" : smith ? "town" : null, town: smith });
}

let dexPage = 0;
function catalogNumber(id) {
  const index = Game.catalog(state).findIndex(monster => monster.id === id);
  if (index === -1) throw new Error(`図鑑番号を取得できません: ${id}`);
  return index + 1;
}

function dex(page) {
  dexPage = page;
  const entries = Game.catalog(state)
    .map((monster, index) => ({ ...monster, number: index + 1 }))
    .filter(m => m.area === page)
    .map(({ id, name, exclusive, gift, number }) => {
      const seen = state.seen.includes(id);
      return `<button class="entry" data-do="species" data-id="${id}">
        <small>${String(number).padStart(3, "0")}</small>${state.friends[id] ? icon("check") : ""}
        ${seen ? pet(id) : '<span class="unknown">?</span>'}<span class="rank-${state.friends[id]?.rank || 0}">${seen ? name : exclusive ? "合成限定" : gift ? "贈り物" : "未発見"}</span>
        ${state.caught.includes(id) ? '<span class="captured">捕獲済み</span>' : ""}
      </button>`;
    });
  sheet(`図鑑　${Game.catalogCount(state)} / ${catalogSize()}`, `
    <div class="paging">
      <button class="tile compact" aria-label="前の領域" data-do="prev">‹</button>
      ${world()[page].name}
      <button class="tile compact" aria-label="次の領域" data-do="next">›</button>
    </div><p class="dex-key"><span>${icon("check")} 現在の仲間</span></p>
    <div class="entries">${entries.join("")}</div>`, { style: "dex" });
}

function details(id) {
  const { name, exclusive, gift, power } = Game.species(id);
  const seen = state.seen.includes(id);
  const home = world()[dexPage];
  const title = `No.${String(catalogNumber(id)).padStart(3, "0")}　${seen ? name : "未発見"}`;
  const origin = gift ? "イオの依頼をすべて報告すると一度だけもらえる魔物" : exclusive ? "町の魔物合成でのみ生まれる魔物" : "";
  if (!seen) {
    sheet(title, `<div class="summary"><span class="unknown">?</span>${origin || "まだ出会っていない魔物"}</div>`, { back: "backDex" });
    return;
  }
  const habitats = [];
  for (const point of state.visited) {
    const { node, area } = Game.points[point];
    if (area !== dexPage) continue;
    const entry = home.encounters[node]?.find(e => e.id === id);
    if (entry) habitats.push(`${home.places[node]}　${entry.weight}%`);
  }
  const unit = state.friends[id];
  sheet(title, `<div class="summary">${pet(id)}
    <h3>${unit ? `<span class="rank-${unit.rank}">${Game.ranks[unit.rank]} ・ 仲間</span>` : "発見済み"}${state.caught.includes(id) ? " ・ 捕獲済み" : ""}　戦力 ${unit ? Game.strength(unit) : power}</h3>
    ${unit ? `<p>${unitName(unit)}　${bonuses(Game.prefix(unit))}</p>` : ""}
    ${Game.artsOf(id).map(key => `<p>${Game.arts[key].name}　${Game.arts[key].hint}</p>`).join("")}
    ${origin ? `<h3 class="exclusive">${origin}</h3>` :
      `<h3>踏破した生息地</h3>${habitats.map(place => `<p>${place}</p>`).join("") || "記録なし"}`}
  </div>`, { back: "backDex" });
}

function achievements() {
  const badges = Game.achievements(state);
  const count = badges.filter(badge => badge.earned).length;
  sheet(`実績　${count} / ${badges.length}`, badges.map(badge => {
    const hidden = badge.secret && !badge.earned;
    return `<div class="list-row achievement ${badge.earned ? "earned" : ""}">
      ${icon(hidden ? "lock" : badge.icon)}
      <span class="grow"><b>${hidden ? "？？？" : badge.name}</b>
        <small>${hidden ? "隠し実績" : badge.goal}</small></span>
      ${hidden ? "" : `<span class="tag">${badge.earned ? "達成" : `${badge.progress} / ${badge.target}`}</span>`}
    </div>`;
  }).join(""));
}

function settings() {
  sheet("設定", `
    <button class="list-row" data-do="speed">文字送り<span class="tag right">${state.instant ? "一瞬" : "ふつう"}</span></button>
    ${Object.keys(MOD.music).length || Object.keys(MOD.sounds || {}).length ? `<button class="list-row" data-do="sound">サウンド<span class="tag right">${state.muted ? "オフ" : "オン"}</span></button>` : ""}
    <button class="list-row" data-do="help">遊び方<b class="right">›</b></button>
    <p class="note">${saveIssue || "このブラウザに自動セーブしています。"}</p>
    <button class="plain danger" data-do="confirm">最初から遊ぶ</button>`);
}

const helpSlides = [
  ["assets/help-map.svg", "地図を右へスクロールし、金の道に沿って地点をタップ。領主を倒すと次の領域が開き、霊薬の上限が増える。左上の羅針盤で現在地に戻れる。"],
  ["assets/help-attack.svg", "技を選び、金色の合図で操作。連続噛みつきは３拍タップ、吸命は長押しして離す。矢印の技はスワイプ。技には再使用待ちがあり、領主戦では異なる技を２つ成功すると星蝕が使える。"],
  ["assets/help-defense.svg", "金色の合図で、指定方向へのスワイプか防御のタップ。防御は75％軽減、直前のジャスト防御は無傷。防御不可は回避、防御のみはタップ。連撃は１発ずつ対処。"],
  ["assets/help-journey.svg", "敵のHPを半分以下にして星の石で捕獲。失敗するたび成功率が上昇。出撃は３体までで、町で親２体を消費して合成できる。同格でも直撃約３回、戦力差２以上では即死も。町と泉で回復し、イオの依頼や謎解きに挑戦。野生戦の撤退は３秒後、味方の戦力が２以上高いと確実。"],
  ["assets/help-extra.svg", `技・捕獲・霊薬・交代はそれぞれ再使用待ちがある。領主戦では撤退不可。野生戦は撤退準備中も防御や取消ができる。捕獲の記録は合成後も残り、二つ名は町で${Game.reforgeCost}Gで再抽選できる。最後の領主は３形態の連戦で再使用待ちが続く。クリア後は町の話を頼りに残響の印を探そう。矢印キーで回避、Space・Enterで防御し、長押しの技はキーを離して発動。`],
];
let helpPage = 0;
function help(page = 0) {
  helpPage = Math.max(0, Math.min(helpSlides.length - 1, page));
  const [src, description] = helpSlides[helpPage];
  sheet("遊び方", `<nav class="help-controls" aria-label="遊び方のページ">
      <button class="tile compact" data-do="helpPage" data-id="${helpPage - 1}" ${helpPage === 0 ? "disabled" : ""}>前へ</button>
      <span role="status" aria-live="polite">${helpPage + 1} / ${helpSlides.length}</span>
      <button class="tile compact" data-do="helpPage" data-id="${helpPage + 1}" ${helpPage === helpSlides.length - 1 ? "disabled" : ""}>次へ</button>
    </nav>
    <img class="help-image" src="${src}" alt="${description}">`, { back: "settings", style: "help" });
}

function ending() {
  sheet("灰鐘の王国", `<div class="summary ending">
    ${icon("crown")}<h3>五つの鐘が鳴り、王国に朝が来た。</h3>
    <div>${state.party.map(id => pet(id)).join("")}</div>
    <p>契りを結んだ魔物　${Game.catalog(state).filter(m => state.friends[m.id]).length} / ${catalogSize()}</p>
    <h3>まだ冒険は終わらない。</h3>
    <p>本編の先には、まだ見ぬ領域と新たな出会いが待っている。</p>
    <p>${Game.extraOpen(state) ? "王城の東、海へ続く道が開いている。右の道へ進もう！" :
      "新たな道を開くには、残響の印を3つ集めよう。名残の町の記録官が何か知っているようだ。"}</p>
    <button class="tile wide accent" data-do="close">旅を続ける</button>
  </div>`);
}

function echoMessage(before, id) {
  const index = Game.echoes.indexOf(id);
  if (!state.visited.includes(Game.finalCastle) || index < 0) return "";
  if (before > state.echo && state.echo === 1) return "二つ目の印が消え、一つ目からやり直しだ。（1 / 3）";
  if (before === state.echo) {
    if (index < state.echo) return `残響の印 ${index + 1} は灯っている。（${state.echo} / ${Game.echoes.length}）`;
    return `印は反応しない。順番を確かめよう。（${state.echo} / ${Game.echoes.length}）`;
  }
  return [
    "残響が途切れ、印が消えた。もう一度、最初から。（0 / 3）",
    "一つ目の印が灯った！（1 / 3） 水鏡が白い霜に覆われた。",
    "二つ目の印が灯った！（2 / 3） 碑の下で三つの火が揺れた。",
    `三つの印が灯った！（3 / 3） 無明の王城の右に「${world().at(-1).name}」への道が現れた！`,
  ][state.echo];
}

function sealOpened(before, id) {
  playSound("success");
  closePanel();
  render();
  const destination = region().places[Game.seals[here().node]];
  say("封印解除", [echoMessage(before, id), `${destination}への道が開いた。星の石を２つ得た。`].filter(Boolean));
}

function puzzle(id, taps = [], retry = false) {
  const { area, node, name } = Game.points[id];
  if (node === 8) return sudoku(id);
  const { order, inscription } = Game.areas[area];
  const count = order.length;
  const columns = count % 3 === 0 || count === 5 ? 3 : 4;
  const scroll = taps.length || retry ? panel.querySelector(".contents").scrollTop : 0;
  const symbols = Array.from({ length: count }, (_, i) => {
    const active = taps.includes(i);
    const label = Game.runes[i];
    return `<button class="tile ${active ? "kindled" : ""}" data-press="${i}" aria-pressed="${active}"
      ${active ? "disabled" : ""}>
      ${icon(["moon", "flame", "bell", "star", "wing", "stone", "spark", "crown"][i])}
      ${label}
    </button>`;
  });
  sheet(name, `<div class="riddle">
    ${land(area, node)}
    <p>${inscription}</p>
    <h3>すべての印を一度ずつ刻め</h3>
    <div class="switches runes" style="--columns:${columns}">${symbols.join("")}</div>
    <p role="status">${retry ? "封印は解けなかった。もう一度。" :
      Game.runes.slice(0, count).map((_, i) => Game.runes[taps[i]] || "◇").join(" · ")}</p>
    <button class="plain" data-do="visit" data-id="${id}">やり直す</button>
  </div>`);
  panel.querySelector(".contents").scrollTop = scroll;
  for (const button of panel.querySelectorAll("[data-press]")) {
    button.onclick = () => {
      const attempt = [...taps, Number(button.dataset.press)];
      const before = state.echo;
      if (Game.unseal(state, id, attempt)) {
        sealOpened(before, id);
      } else if (attempt.length === count) {
        puzzle(id, [], true);
      } else {
        puzzle(id, attempt);
      }
    };
  }
}

function sudoku(id) {
  const { area, name } = Game.points[id];
  const { size, boxRows, boxCols, clues } = Game.areas[area].sudoku;
  const cells = [...clues].map(Number);
  let selected = cells.findIndex(n => !n);
  const squares = cells.map((n, i) => {
    const row = Math.floor(i / size), col = i % size;
    return `<button class="sudoku-cell ${n ? "fixed" : ""}" data-cell="${i}"
      style="border-top-width:${row % boxRows ? 1 : 3}px;border-left-width:${col % boxCols ? 1 : 3}px"
      ${n ? "disabled" : ""}>${n || ""}</button>`;
  });
  sheet(name, `<div class="riddle sudoku-game">
    <div class="sudoku" role="group" aria-label="数独" style="--size:${size}">${squares.join("")}</div>
    <div>
      <p>縦・横・太枠に１から${size}までの数字を一度ずつ入れよう。</p>
      <div class="sudoku-keys" style="--keys:${size === 6 ? 7 : 5}">${Array.from({ length: size }, (_, i) =>
        `<button class="tile" data-number="${i + 1}">${i + 1}</button>`).join("")}<button class="tile" data-number="0">消す</button></div>
      <p class="sudoku-status" role="status"></p>
      <div class="sudoku-actions"><button class="tile accent" data-submit>封印を解く</button>
        <button class="plain" data-do="visit" data-id="${id}">最初から</button></div>
    </div>
  </div>`, { style: "number-seal" });
  const buttons = panel.querySelectorAll("[data-cell]");
  const feedback = panel.querySelector(".sudoku-status");
  function select(index) {
    selected = index;
    buttons.forEach((button, i) => {
      button.classList.toggle("match", cells[i] !== 0 && cells[i] === cells[selected]);
      button.setAttribute("aria-pressed", i === selected);
      button.setAttribute("aria-label", `${Math.floor(i / size) + 1}行${i % size + 1}列 ${cells[i] || "空欄"}`);
    });
  }
  function enter(n) {
    cells[selected] = n;
    buttons[selected].textContent = n || "";
    feedback.textContent = "";
    select(selected);
  }
  select(selected);
  buttons.forEach((button, i) => {
    if (!button.disabled) button.onclick = () => select(i);
  });
  for (const key of panel.querySelectorAll("[data-number]")) key.onclick = () => enter(Number(key.dataset.number));
  panel.querySelector(".sudoku-game").onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const n = ["Delete", "Backspace"].includes(e.key) ? 0 : Number(e.key);
    if (!Number.isInteger(n) || n > size || e.key === " ") return;
    e.preventDefault();
    if (e.target.hasAttribute("data-cell")) selected = Number(e.target.dataset.cell);
    enter(n);
  };
  panel.querySelector("[data-submit]").onclick = () => {
    const before = state.echo;
    if (!Game.unseal(state, id, cells)) {
      feedback.textContent = cells.includes(0) ? "まだ空きマスが残っている。" : "縦・横・太枠で数字が重なっている。";
      return;
    }
    sealOpened(before, id);
  };
}

// 目的地から道を逆にたどり、今タップできる最寄りの地点を案内する。
function nextStop(node) {
  const queue = [node];
  for (const stop of queue) {
    if (Game.reachable(state, stop)) return Game.points[stop].name;
    for (const [a, b] of Game.paths) {
      if (a === stop && !queue.includes(b)) queue.push(b);
      if (b === stop && !queue.includes(a)) queue.push(a);
    }
  }
  throw new Error(`地点 ${node} に続く道がありません`);
}

function visit(id) {
  if (!Game.reachable(state, id)) {
    say("霧に閉ざされた道", [`先に「${nextStop(id)}」を踏破しよう。領主を倒すと、右の領域への道が開く。`]);
    return;
  }
  const { node } = Game.points[id];
  const first = !state.visited.includes(id);
  if (Game.seals[node] && first) {
    puzzle(id);
    return;
  }
  closePanel();
  const before = state.echo;
  if (!Game.visit(state, id)) return notify("今は移動できない。");
  render();
  if (node === 0) town();
  const echo = echoMessage(before, id);
  if (Game.seals[node]) {
    if (echo) say("星の残響", [echo]);
    else notify(`${region().places[Game.seals[node]]}への封印は解かれている。`);
  }
  if (node === 3) {
    const lines = first ? [region().event, "仲間の体力が戻った。星の石を２つ得た。"] : ["仲間の体力が全回復した。"];
    if (echo) lines.unshift(echo);
    say(region().places[3], lines);
  }
  if (node === 6) {
    if (first) say(Game.species(region().boss).name, [region().greeting]);
    else if (finalArea()) ending();
    else if (!region().quest) say("裏海の静寂", [region().farewell]);
    else notify(`右の道から「${Game.regions[here().area + 1].places[0]}」へ進める。`);
  }
}

async function battleResult(result) {
  if (result.event === "caught") {
    say("捕獲成功", [result.text], render);
    return;
  }
  if (result.event === "win" || result.event === "clear") playSound("success");
  if (result.event === "lost") {
    const veil = document.createElement("div");
    veil.className = "nightfall";
    veil.textContent = "灯が消えた";
    document.body.append(veil);
    screenRoot.inert = true;
    const reduced = reducedMotion.matches;
    await veil.animate([{ opacity: 0 }, { opacity: 1, offset: .55 }, { opacity: 1 }], reduced ? 400 : 1450).finished;
    render();
    await veil.animate([{ opacity: 1 }, { opacity: 0 }], reduced ? 150 : 550).finished;
    veil.remove();
    screenRoot.inert = false;
    say(region().places[0], [result.text]);
    return;
  }
  render();
  switch (result.event) {
    case "clear": {
      const lines = [result.text, `霊薬の所持上限が${Game.potionLimit(state)}個に増えた。`, region().farewell];
      if (!finalArea() && region().quest) lines.push(`右への道が開いた。「${Game.regions[here().area + 1].places[0]}」まで金の道をたどろう。`);
      say("領主撃破", lines, finalArea() ? ending : null);
      break;
    }
    case "phase": say(region().places[6], [result.text]); break;
    case "win": say("勝利", [result.text]); break;
    case "flee": notify(result.text); break;
  }
}

function render() {
  captureMusic = false;
  notice.hidden = true;
  save();
  if (state.battle) {
    backdrop(here().area);
    battleScreen();
  } else {
    mapScreen();
    requestAnimationFrame(announceAchievements);
  }
  if (state.candidate) comparison();
  syncMusic();
}

const actions = {
  close: closePanel, settings, achievements, center: centerMap, look: centerMap, visit, town, people, shop, bag, fusion, previewFuse, smith,
  home: () => visit(region().start),
  party: () => { partySelection = null; party(); }, swap: id => battleCommand("swap", id),
  fuse: id => {
    if (!Game.fuse(state, id)) return notify("親になる魔物を確認しよう。");
    playSound("fusion");
    render();
    if (state.candidate) return;
    sheet("新しい命", `<div class="summary birth">${pet(id)}<h3>${unitName(state.friends[id])}が生まれた！</h3>
      <p>${bonuses(Game.prefix(state.friends[id]))}</p>
      <p>戦力 ${Game.strength(state.friends[id])}　${Game.artsOf(id).map(m => Game.arts[m].name).join(" ・ ")}</p>
      <button class="wide tile accent" data-do="party">仲間を編成する</button></div>`, { back: "fusion", town: true });
  },
  choose: choice => {
    const id = state.candidate.id;
    if (!Game.choose(state, choice)) return notify("残す仲間を選ぼう。");
    closePanel();
    render();
    notify(`${Game.nameOf(state.friends[id])}を残した。`);
  },
  reforge: id => {
    const former = Game.prefix(state.friends[id]);
    if (!Game.reforge(state, id)) return notify("所持金と仲間を確認しよう。");
    render();
    smith(id, former);
  },
  talk: id => {
    const [name, ...lines] = region().villagers[id];
    say(name, lines);
  },
  rest: () => {
    Game.rest(state);
    playSound("prayer");
    render();
    say("休憩所", ["仲間たちの体力が全回復した。"]);
  },
  buy: item => {
    if (!Game.buy(state, item)) return notify("購入できません。");
    render();
    shop();
    notify(`${Game.items[item].name}を買った！`);
  },
  quest: () => questSheet(here().node === 0),
  townQuest: () => questSheet(true),
  takeQuest: () => {
    if (!Game.quest(state)) return notify("依頼の条件を確認しよう。");
    render();
    if (Game.allQuestsDone(state)) return presentGift(true);
    questSheet(true);
    notify(chapter().quest === "done" ? "報酬を受け取った！" : "イオの依頼を受けた！");
  },
  claimGift: () => {
    if (!Game.claimGift(state)) return notify("今は受け取れません。");
    render();
    presentGift(false);
  },
  medicine: id => {
    if (id) {
      if (!Game.heal(state, id)) return notify("霊薬を使えません。");
      playSound("prayer");
      render();
    }
    party("medicine");
    if (id) notify(`${Game.species(id).name}の体力が戻った。`);
  },
  partyPick: id => {
    if (partySelection === null) partySelection = id;
    else if (partySelection === id) partySelection = null;
    else {
      if (!Game.swapParty(state, partySelection, id)) return notify("その仲間とは入れ替えられません。");
      partySelection = null;
      render();
    }
    party("leader", partySelection);
  },
  partyAdd: id => {
    if (!Game.addParty(state, id)) return notify("出撃枠に追加できません。");
    partySelection = null;
    render();
    party();
  },
  partySort: mode => {
    const scroll = panel.querySelector(".contents").scrollTop;
    partySortByStrength = !partySortByStrength;
    party(mode, mode === "leader" ? partySelection : null);
    panel.querySelector(".contents").scrollTop = scroll;
    panel.querySelector('[data-do="partySort"]').focus({ preventScroll: true });
  },
  dex: () => dex(here().area),
  prev: () => dex((dexPage + world().length - 1) % world().length),
  next: () => dex((dexPage + 1) % world().length),
  species: details,
  backDex: () => dex(dexPage),
  speed: () => { state.instant = !state.instant; save(); settings(); },
  sound: () => {
    state.muted = !state.muted;
    if (state.muted) {
      for (const stop of activeSounds) stop();
      activeSounds.clear();
    }
    save();
    settings();
  },
  help: () => help(),
  helpPage: page => {
    const forward = page > helpPage;
    help(page);
    const buttons = panel.querySelectorAll('.help-controls button:not(:disabled)');
    (forward ? buttons[buttons.length - 1] : buttons[0])?.focus();
  },
  confirm: () => sheet("最初から遊ぶ", `<p>今のセーブデータが消えます。</p>
    <button class="tile wide" data-do="settings">やめる</button>
    <button class="plain danger" data-do="reset">消して始める</button>`, { back: "settings" }),
  reset: () => {
    state = Game.newGame();
    announced.clear();
    saveIssue = "";
    closePanel();
    render();
    introduction();
  },
};

document.addEventListener("click", e => {
  const button = e.target.closest("button[data-do]");
  if (!button || speech.open || button.disabled) return;
  const { do: name, id } = button.dataset;
  actions[name](/^\d+$/.test(id) ? Number(id) : id);
  playSound("select");
});
window.addEventListener("resize", () => {
  skyLayers = [];
  if (startup.isConnected) return backdrop(0);
  if (state.battle) backdrop(here().area);
  else layoutMap(mapCenter);
});

function startGame() {
  const loading = document.getElementById("loading");
  const start = document.getElementById("start-music");
  const silent = document.getElementById("start-muted");
  let timer;
  screenRoot.inert = true;
  backdrop(0);

  function enter() {
    clearTimeout(timer);
    startup.remove();
    screenRoot.inert = false;
    render();
    if (saveIssue) say("セーブ", [saveIssue], firstLaunch ? introduction : null);
    else if (firstLaunch) introduction();
  }

  track = musicSource();
  if (!track) return enter();
  music.src = track;
  function play() {
    unlockSound();
    start.hidden = true;
    silent.hidden = true;
    loading.hidden = false;
    loading.textContent = "読み込み中…";
    timer = setTimeout(() => {
      loading.textContent = "音楽の読み込みに時間がかかっています。";
      silent.hidden = false;
    }, 10000);
    music.play().then(async () => {
      await soundsReady;
      if (startup.isConnected) enter();
    }, error => {
      if (!startup.isConnected) return;
      clearTimeout(timer);
      if (error.name === "NotAllowedError") {
        loading.hidden = true;
        silent.hidden = true;
        start.hidden = false;
      } else {
        loading.textContent = "BGMを再生できません。設定から音をオンにして再試行できます。";
        silent.hidden = false;
      }
    });
  }
  start.onclick = play;
  silent.onclick = () => {
    state.muted = true;
    enter();
  };
  play();
}

startGame();
