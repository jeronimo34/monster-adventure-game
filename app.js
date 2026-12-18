"use strict";

const screenRoot = document.getElementById("screen");
const sky = document.getElementById("sky");
const panel = document.getElementById("panel");
const speech = document.getElementById("speech");
const sentence = document.getElementById("sentence");
const phrase = document.getElementById("phrase");
const notice = document.getElementById("notice");
const storageKey = "monster-adventure-game:3";
let saveIssue = "";
let noticeTimer;

function notify(text) {
  clearTimeout(noticeTimer);
  const host = panel.open ? panel : document.body;
  host.append(notice);
  notice.textContent = text;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2400);
}

function load() {
  try {
    const data = localStorage.getItem(storageKey);
    if (!data) return Game.newGame();
    const s = JSON.parse(data);
    if (Game.canResume(s)) return s;
    saveIssue = "セーブデータを読めません。設定で初期化するまで上書きしません。";
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof DOMException)) throw error;
    saveIssue = "セーブデータを開けません。設定を確認してください。";
  }
  return Game.newGame();
}

let state = load();
const here = () => Game.here(state);
const region = () => Game.regions[here().area];
const chapter = () => Game.progress(state);
const finalArea = () => here().area === Game.regions.length - 1;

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
let track;
function syncMusic() {
  const scene = state.battle ? (state.battle.phase ? "boss" : "battle") : panel.open && panel.dataset.town ? "town" : "map";
  const src = state.muted ? null : MOD.music[scene];
  if (track === src) return;
  track = src;
  music.pause();
  if (src) {
    music.src = src;
    music.play().catch(error => {
      if (error.name === "AbortError") return;
      track = null;
      if (error.name !== "NotAllowedError") notify("BGMを再生できません。素材の設定を確認してください。");
    });
  }
}

document.addEventListener("click", syncMusic);
document.addEventListener("error", e => {
  if (e.target instanceof HTMLImageElement) notify("画像を読み込めません。素材の設定を確認してください。");
}, true);

function say(who, lines, done) {
  let i = 0, timer;
  document.getElementById("speaker").textContent = who;
  const reveal = () => {
    clearInterval(timer);
    phrase.textContent = lines[i];
    speech.classList.add("ready");
  };
  const type = () => {
    speech.classList.remove("ready");
    sentence.setAttribute("aria-label", lines[i]);
    phrase.textContent = "";
    if (state.instant || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      reveal();
      return;
    }
    const chars = Array.from(lines[i]);
    let n = 0;
    timer = setInterval(() => {
      phrase.textContent += chars[n++];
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
  const idle = [1, 4, 7, 12, 13, 16].includes(shape) ? "hovering" : [0, 6, 10, 14].includes(shape) ? "prowling" : "breathing";
  return image(Sprites.monster(id, phase, rank), `pet ${idle} rank-${rank} ${cls}`);
}
const land = (area, node) => image(Scenery.island(area, node), "land");
const wallet = () => `<span class="currency">${icon("coin")}${state.gold}<small>G</small></span>`;
const stones = () => `<span class="currency">${icon("stone")}${state.stone}</span>`;
const pad = n => String(n).padStart(2, "0");

function status(unit, total = Game.maxHp(unit), phase = 0) {
  const hp = unit.hp / total;
  return `<span class="stats">
    <span class="stat-line"><b class="rank-${unit.rank}">${Game.species(unit.id).name}</b><span class="power">戦力 ${Game.strength(unit, phase)}</span></span>
    <span class="meter"><span class="hp">HP</span>
      <span class="gauge"><span class="${hp > 0.5 ? "high" : hp > 0.25 ? "half" : "low"}" style="width:${hp * 100}%"></span></span>
      <span class="numbers">${unit.hp}<small> / ${total}</small></span>
    </span>
  </span>`;
}

function questReady() {
  const q = region().quest;
  return chapter().quest === "active" && chapter()[q.stat] >= q.count;
}

function mapNode({ id, area, node, name }) {
  const current = state.point === id;
  const unlocked = Game.reachable(state, id);
  const visited = state.visited.includes(id);
  const wild = !!Game.regions[area].encounters[node];
  const mark = current ? "" : visited ? "check" : node === 6 ? "crown" : !unlocked ? "lock" : "";
  const description = current ? "現在地" : !unlocked ? "未開通" : visited ? "踏破済み" : wild ? "未探索" :
    Game.seals[node] ? "封印" : node === 6 ? "領主" : node === 0 ? "町" : "回復";
  return `<button class="node ${current ? "current" : ""} ${unlocked ? "" : "locked"}"
    data-do="visit" data-id="${id}" aria-label="${name}（${description}）">
    ${land(area, node)}
    ${current ? `<span class="pointer"></span>${pet(Game.lead(state).id, "traveler")}` : ""}
    ${wild && !visited ? '<span class="mystery" aria-hidden="true">?</span>' : ""}
    <span class="place">${mark ? icon(mark) : ""}${name}</span>
  </button>`;
}

function mapScreen() {
  const old = document.getElementById("atlas");
  const scroll = old && Number(old.dataset.point) === state.point ? old.scrollTop : null;
  const leader = Game.lead(state);
  const menus = [["party", "paw", "仲間"], ["bag", "bag", "道具"], ["home", "bell", "町"],
    ["dex", "book", "図鑑"], ["quest", "scroll", "依頼"]];
  const bells = Game.regions.filter(r => state.visited.includes(r.start + 6)).length;
  screenRoot.innerHTML = `
    <header class="hud">
      <button class="region night" data-do="center" aria-label="地図を現在地に戻す">
        ${icon("compass")}
        <span><small>鐘 ${bells} / ${Game.regions.length}　踏破 ${state.visited.length} / ${Game.points.length}</small><b>${region().name}</b></span>
      </button>
      <div class="tools">
        <button class="resources night" data-do="bag">${wallet()}${stones()}</button>
        <button class="settings night" data-do="settings" aria-label="設定">${icon("gear")}</button>
      </div>
    </header>
    <section id="atlas" data-point="${state.point}" aria-label="王国の地図・上にスクロール" tabindex="0">
      <div id="world">
        ${Game.regions.map((r, area) => `<div class="biome" style="--mist:${Scenery.themes[area].light}"></div>`).join("")}
        <svg id="routes" aria-hidden="true"></svg>
        ${Game.regions.map((r, area) => {
          const open = Game.reachable(state, r.start);
          return `<div class="gate ${open ? "open" : ""}">
            ${icon(!area ? "compass" : open ? "bell" : "lock")}
            ${!area ? "金の道をたどろう　↑ 上へスクロール" : `${r.name}へ　${open ? "開通" : "領主を倒すと開通"}`}
          </div>`;
        }).join("")}
        ${Game.points.map(mapNode).join("")}
      </div>
    </section>
    <div class="trail" aria-label="地図を見渡す">
      ${Game.regions.map((r, area) => `<button class="${area === here().area ? "current" : ""} ${Game.reachable(state, r.start) ? "open" : ""}"
        data-do="look" data-id="${r.start}" aria-label="地図を${r.name}までスクロール"><span>${pad(area + 1)}　${r.name}</span></button>`).reverse().join("")}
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
  layoutMap(scroll);
}

function centerMap(id = state.point, smooth = true) {
  const map = document.getElementById("atlas");
  const point = map.querySelector(`.node[data-id="${id}"]`);
  map.scrollTo({ top: point.offsetTop - map.clientHeight * 0.62,
    behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
}

function layoutMap(scroll = null) {
  const map = document.getElementById("atlas");
  if (!map) return;
  const world = document.getElementById("world");
  const w = world.clientWidth;
  const base = Math.min(182, w * 0.27, Math.max(108, map.clientHeight * 0.24));
  const row = Math.max(90, base * 0.93);
  const lane = Math.min(w * 0.326, base * 2);
  const height = row * 7 * Game.regions.length;
  world.style.height = `${height}px`;
  const positions = [[0, 0], [-0.73, 1], [0.73, 1], [0, 2], [-0.55, 4], [0.55, 4], [0, 5],
    [-1, 2], [1, 3], [-1, 3], [-1, 5], [0, 3], [1, 2], [1, 5]];
  const centers = Game.points.map(({ area, node }) => {
    const [x, y] = positions[node];
    return [w / 2 + lane * x, height - row * (1.1 + area * 7 + y)];
  });
  map.querySelectorAll(".biome").forEach((el, i) => {
    el.style.height = `${row * 7}px`;
    el.style.bottom = `${i * row * 7}px`;
  });
  map.querySelectorAll(".gate").forEach((el, i) => {
    el.style.top = `${centers[Game.regions[i].start][1] + row * (i ? 0.95 : 0.75)}px`;
  });
  map.querySelectorAll(".node").forEach((el, i) => {
    const [x, y] = centers[i];
    const { node } = Game.points[i];
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    const scale = node === 0 || node === 6 ? 1.12 : Game.seals[node] ? 0.92 : 1;
    el.style.width = `${base * scale}px`;
  });
  const dot = Math.max(2, Math.min(4, base / 43));
  document.getElementById("routes").innerHTML = Game.paths.map(([a, b]) => {
    const [x1, y1] = centers[a], [x2, y2] = centers[b];
    const open = state.visited.includes(a) || state.visited.includes(b);
    const bend = ((a + b) % 3 === 0 ? -1 : 1) * base * 0.14;
    const mx = (x1 + x2) / 2 + bend;
    const my = (y1 + y2) / 2;
    const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
    return `<g stroke-linecap="round" fill="none" class="${open ? "lit" : ""}">
      <path d="${d}" stroke-width="${dot + 2}" stroke="#050911b0"/>
      <path d="${d}" stroke-width="${dot}" stroke-dasharray="${dot * 0.9} ${dot * 2.2}"
        stroke="${open ? "#ffdd91" : "#9ba9b5"}"/>
    </g>`;
  }).join("");
  if (scroll === null) centerMap(state.point, false);
  else map.scrollTop = scroll;
}

function closePanel() {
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
      <button class="plain close" aria-label="閉じる" data-do="close">×</button>
    </header>
    <div class="contents">${content}</div>
  </div>`;
  if (!panel.open) panel.showModal();
  syncMusic();
}

panel.addEventListener("click", e => { if (e.target === panel) closePanel(); });
panel.addEventListener("close", syncMusic);

function keeper() {
  const revealed = Game.allQuestsDone(state);
  return `<span class="io ${revealed ? "revealed" : ""}" role="img" aria-label="${revealed ? "メガネを外した" : "ぐるぐる丸メガネの"}イオ">
    <span class="lantern"></span><span class="glint"></span>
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
    <button class="wide tile accent" data-do="townQuest">${icon("scroll")}イオの依頼
      <small>${chapter().quest === "done" ? "達成済み" : questReady() ? "報告する" : region().quest.title}</small>
    </button>`, { town: true, style: "town" });
}

function people() {
  sheet("町の人たち", region().villagers.map(([person], i) => `
    <button class="list-row" data-do="talk" data-id="${i}">${icon("chat")}${person}<b class="right">›</b></button>`).join(""),
  { back: "town", town: true });
}

function shop() {
  sheet("ショップ", `<div class="balance">${wallet()}</div>` +
    Object.entries(Game.items).map(([key, item]) => `
      <button class="list-row store" data-do="buy" data-id="${key}" ${state.gold < item.price ? "disabled" : ""}>
        ${icon(key)}<span class="grow">${item.name} × ${state[key]}<small>${item.info}</small></span>
        <span class="price">${item.price} G</span>
      </button>`).join(""), { back: "town", town: true });
}

function questSheet(inTown) {
  const q = region().quest;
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
    ${inTown ? "" : '<button class="plain" data-do="home">町でイオに会う</button>'}
  </div>`, { back: inTown ? "town" : null, town: inTown });
}

function fusion() {
  const cards = Game.recipes.filter(r => state.visited.includes(Game.regions[Game.species(r.child).area].start))
    .sort((a, b) => Game.species(b.child).area - Game.species(a.child).area)
    .map(({ parents, child }) => {
      const result = Game.species(child);
      const owned = !!state.friends[child];
      const ready = parents.every(id => state.friends[id]);
      const pair = parents.map(id => `<span class="${state.friends[id] ? "" : "missing"}">
        ${pet(id)}${Game.species(id).name}<small>${state.friends[id] ? "仲間" : "未加入"}</small>
      </span>`).join("<b>＋</b>");
      return `<div class="recipe">
        <div class="pair">${pair}<b>→</b><span>${pet(child)}${result.name}<small>戦力 ${result.power}</small></span></div>
        <button class="tile wide ${ready && !owned ? "accent" : ""}" data-do="fuse" data-id="${child}" ${!ready || owned ? "disabled" : ""}>
          ${result.exclusive ? '<small class="exclusive">合成限定</small>' : ""}${owned ? "加入済み" : ready ? "合成する" : "仲間が足りない"}
        </button>
      </div>`;
    });
  sheet("魔物合成", `<p class="note">親の２体は残ります。生まれるのは各種１体です。</p>${cards.join("")}`,
    { back: "town", town: true });
}

function bag() {
  sheet("道具", `<div class="balance">${wallet()}</div>
    ${Object.entries(Game.items).map(([key, item]) => `<div class="list-row">
      ${icon(key)}<span class="grow">${item.name} × ${state[key]}<small>${item.info}</small></span>
      ${key === "potion" ? `<button class="tile compact" data-do="medicine" ${state.potion ? "" : "disabled"}>使う</button>` : ""}
    </div>`).join("")}`);
}

function party(mode = "leader") {
  const heal = mode === "medicine", swap = mode === "swap";
  const reserves = swap ? [] : Object.keys(state.friends).map(Number).filter(id => !state.party.includes(id));
  const title = swap ? "交代する" : heal ? `霊薬 × ${state.potion}` : "仲間";
  const rows = [...state.party, ...reserves].map((id, i) => {
    const unit = state.friends[id];
    const disabled = heal ? Game.ratio(unit) === 1 || !state.potion : !unit.hp || !i;
    return `${i === 3 ? "<h3>控え</h3>" : ""}
      <button class="list-row party-row" data-do="${mode}" data-id="${id}" ${disabled ? "disabled" : ""}>
        ${pet(id)}
        <span class="grow">${status(unit)}
          <small>${Game.artsOf(id).map(move => Game.arts[move].name).join(" ・ ")}</small>
          ${Game.species(id).exclusive ? '<small class="exclusive">合成限定</small>' : ""}
          ${unit.rank ? `<small class="rank-${unit.rank}">${Game.ranks[unit.rank]}</small>` : ""}
        </span>
        <span class="tag">${heal ? "使う" : !i ? "先頭" : swap ? "交代" : "先頭に"}</span>
      </button>`;
  });
  sheet(title, rows.join(""), { back: heal ? "bag" : null });
}

let dexPage = 0;
function dex(page) {
  dexPage = page;
  const entries = Game.monsters.filter(m => m.area === page).map(({ id, name, exclusive }) => {
    const owned = Boolean(state.friends[id]);
    const seen = state.seen.includes(id);
    return `<button class="entry" data-do="species" data-id="${id}">
      <small>${String(id).padStart(3, "0")}</small>${owned ? icon("check") : ""}
      ${seen ? pet(id) : '<span class="unknown">?</span>'}<span class="rank-${state.friends[id]?.rank || 0}">${seen ? name : exclusive ? "合成限定" : "未発見"}</span>
    </button>`;
  });
  sheet(`図鑑　${Object.keys(state.friends).length} / ${Game.monsters.length}`, `
    <div class="paging">
      <button class="tile compact" aria-label="前の領域" data-do="prev">‹</button>
      ${Game.regions[page].name}
      <button class="tile compact" aria-label="次の領域" data-do="next">›</button>
    </div><div class="entries">${entries.join("")}</div>`, { style: "dex" });
}

function details(id) {
  const { name, exclusive, power } = Game.species(id);
  const seen = state.seen.includes(id);
  const home = Game.regions[dexPage];
  const title = `No.${String(id).padStart(3, "0")}　${seen ? name : "未発見"}`;
  if (!seen) {
    sheet(title, `<div class="summary"><span class="unknown">?</span>${exclusive ? "町の魔物合成でのみ生まれる魔物" : "まだ出会っていない魔物"}</div>`, { back: "backDex" });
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
    <h3>${unit ? `<span class="rank-${unit.rank}">${Game.ranks[unit.rank]} ・ 仲間</span>` : "発見済み"}　戦力 ${unit ? Game.strength(unit) : power}</h3>
    ${Game.artsOf(id).map(key => `<p>${Game.arts[key].name}　${Game.arts[key].hint}</p>`).join("")}
    ${exclusive ? '<h3 class="exclusive">合成限定</h3>' :
      `<h3>踏破した生息地</h3>${habitats.map(place => `<p>${place}</p>`).join("") || "記録なし"}`}
  </div>`, { back: "backDex" });
}

function settings() {
  sheet("設定", `
    <button class="list-row" data-do="speed">文字送り<span class="tag right">${state.instant ? "一瞬" : "ふつう"}</span></button>
    ${Object.keys(MOD.music).length ? `<button class="list-row" data-do="sound">BGM<span class="tag right">${state.muted ? "オフ" : "オン"}</span></button>` : ""}
    <button class="list-row" data-do="help">遊び方<b class="right">›</b></button>
    <p class="note">${saveIssue || "このブラウザに自動セーブしています。"}</p>
    <button class="plain danger" data-do="confirm">最初から遊ぶ</button>`);
}

function ending() {
  sheet("灰鐘の王国", `<div class="summary ending">
    ${icon("crown")}<h3>五つの鐘が鳴り、王国に朝が来た。</h3>
    <div>${state.party.map(id => pet(id)).join("")}</div>
    <p>契りを結んだ魔物　${Object.keys(state.friends).length} / ${Game.monsters.length}</p>
    <button class="tile wide accent" data-do="close">旅を続ける</button>
  </div>`);
}

function puzzle(id, taps = [], retry = false) {
  const { area, node, name } = Game.points[id];
  const stone = node === 9;
  const lights = Game.candles(area, taps);
  const hint = stone ? "碑文の順に刻印を押せ" : "三つの燭台をすべて灯せ";
  const clue = stone ? Game.regions[area].inscription : "触れた火と、その両隣の火が反転する。";
  const symbols = Game.runes.map((name, i) => {
    const active = stone ? taps.includes(i) : !!(lights & (1 << i));
    const label = stone ? name : ["左", "中央", "右"][i];
    return `<button class="tile ${active ? "kindled" : ""}" data-press="${i}" aria-pressed="${active}"
      ${stone && active ? "disabled" : ""}>
      ${icon(stone ? ["moon", "flame", "bell"][i] : "flame")}
      ${label}${stone ? "" : active ? "・点灯" : "・消灯"}
    </button>`;
  });
  sheet(name, `<div class="riddle">
    ${land(area, node)}
    <p>${clue}</p>
    <h3>${hint}</h3>
    <div class="switches">${symbols.join("")}</div>
    <p role="status">${retry ? "刻印が消えた。もう一度。" : stone ?
      Game.runes.map((_, i) => Game.runes[taps[i]] || "◇").join("　·　") : `点灯　${taps.length} 手目`}</p>
    <button class="plain" data-do="visit" data-id="${id}">やり直す</button>
  </div>`);
  for (const button of panel.querySelectorAll("[data-press]")) {
    button.onclick = () => {
      const attempt = [...taps, Number(button.dataset.press)];
      if (Game.unseal(state, id, attempt)) {
        closePanel();
        render();
        say("封印解除", [`${region().places[Game.seals[node]]}への道が開いた。星の石を２つ得た。`]);
      } else if (stone && attempt.length === 3) {
        puzzle(id, [], true);
      } else {
        puzzle(id, attempt);
      }
    };
  }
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
    say("霧に閉ざされた道", [`先に「${nextStop(id)}」を踏破しよう。領主を倒すと、北の町への道が開く。`]);
    return;
  }
  const { node } = Game.points[id];
  const first = !state.visited.includes(id);
  if (Game.seals[node] && first) {
    puzzle(id);
    return;
  }
  closePanel();
  if (!Game.visit(state, id)) return notify("今は移動できない。");
  render();
  if (node === 0) town();
  if (Game.seals[node]) notify(`${region().places[Game.seals[node]]}への封印は解かれている。`);
  if (node === 3) {
    const lines = first ? [region().event, "仲間の体力が戻った。星の石を２つ得た。"] : ["仲間の体力が全回復した。"];
    say(region().places[3], lines);
  }
  if (node === 6) {
    if (first) say(Game.species(region().boss).name, [region().greeting]);
    else if (finalArea()) ending();
    else notify(`北の道から「${Game.regions[here().area + 1].places[0]}」へ進める。`);
  }
}

function battleResult(result) {
  render();
  switch (result.event) {
    case "clear": {
      const lines = [result.text, region().farewell];
      if (!finalArea()) lines.push(`北への道が開いた。「${Game.regions[here().area + 1].places[0]}」まで金の道をたどろう。`);
      say("領主撃破", lines, finalArea() ? ending : null);
      break;
    }
    case "phase": say(region().places[6], [result.text]); break;
    case "win": say("勝利", [result.text]); break;
    case "caught": say("捕獲成功", [result.text]); break;
    case "lost": say(region().places[0], [result.text]); break;
    case "flee": notify(result.text); break;
  }
}

let drawnArea;
function render() {
  notice.hidden = true;
  save();
  if (drawnArea !== here().area) {
    drawnArea = here().area;
    Scenery.sky(sky, drawnArea);
  }
  if (state.battle) battleScreen();
  else mapScreen();
  syncMusic();
}

const actions = {
  close: closePanel, settings, center: centerMap, look: centerMap, visit, town, people, shop, bag, fusion,
  home: () => visit(region().start),
  party: () => party(), swap: id => battleCommand("swap", id),
  fuse: id => {
    if (!Game.fuse(state, id)) return notify("親になる魔物と加入状況を確認しよう。");
    render();
    sheet("新しい命", `<div class="summary birth">${pet(id)}<h3>${Game.species(id).name}が生まれた！</h3>
      <p>戦力 ${Game.strength(state.friends[id])}　${Game.artsOf(id).map(m => Game.arts[m].name).join(" ・ ")}</p>
      <button class="wide tile accent" data-do="party">仲間を編成する</button></div>`, { back: "fusion", town: true });
  },
  talk: id => {
    const [name, ...lines] = region().villagers[id];
    say(name, lines);
  },
  rest: () => {
    Game.rest(state);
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
    questSheet(true);
    if (Game.allQuestsDone(state)) {
      say("灯織り イオ", ["五つの灯が、ひとつの糸になりました。最後の報酬と、私からのお願いをもうひとつ。", "……このメガネを外した私の顔、覚えていてくれますか。"]);
    } else notify(chapter().quest === "done" ? "報酬を受け取った！" : "イオの依頼を受けた！");
  },
  medicine: id => {
    if (id) {
      if (!Game.heal(state, id)) return notify("霊薬を使えません。");
      render();
    }
    party("medicine");
    if (id) notify(`${Game.species(id).name}の体力が戻った。`);
  },
  leader: id => {
    if (!Game.setLead(state, id)) return notify("先頭にできません。");
    render();
    party();
  },
  dex: () => dex(here().area),
  prev: () => dex((dexPage + Game.regions.length - 1) % Game.regions.length),
  next: () => dex((dexPage + 1) % Game.regions.length),
  species: details,
  backDex: () => dex(dexPage),
  speed: () => { state.instant = !state.instant; save(); settings(); },
  sound: () => { state.muted = !state.muted; save(); settings(); },
  help: () => say("遊び方", [
    "地図を上にスクロール。金の道をタップし、領主を倒すと北の町まで道がつながる。左上の羅針盤で現在地へ。",
    "戦闘はリアルタイム。技を選び、音符が金の輪に重なるときにタップ、長押しを離す、または矢印の方向へスワイプ。",
    "敵のゲージが金色になったら、矢印の方へスワイプで回避。防御は直前ほど有効。１回の攻撃につき１度だけ。",
    "同格の敵から３撃受けると倒れる。戦力が２以上低いと一撃で倒れ、とどめも刺せない。捕獲や交代を活用しよう。",
    "相手のHPが半分以下なら星の石で捕獲できる。「手加減」ならHPを１残せる。",
    "町で仲間２体を合成すると新しい魔物が誕生。灯織りイオの依頼は各町にひとつ。碑と祠の先には希少な魔物も。",
    "領主戦では技を当てて星の力をため、星蝕を放とう。最後の領主は３形態の連戦だ。",
  ]),
  confirm: () => sheet("最初から遊ぶ", `<p>今のセーブデータが消えます。</p>
    <button class="tile wide" data-do="settings">やめる</button>
    <button class="plain danger" data-do="reset">消して始める</button>`, { back: "settings" }),
  reset: () => {
    state = Game.newGame();
    saveIssue = "";
    closePanel();
    render();
  },
};

document.addEventListener("click", e => {
  const button = e.target.closest("button[data-do]");
  if (!button || speech.open || button.disabled) return;
  const { do: name, id } = button.dataset;
  actions[name](/^\d+$/.test(id) ? Number(id) : id);
});
window.addEventListener("resize", () => {
  Scenery.sky(sky, here().area);
  layoutMap();
});

render();
if (saveIssue) say("セーブ", [saveIssue]);
