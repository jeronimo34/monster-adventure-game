"use strict";

const screenRoot = document.getElementById("screen");
const sky = document.getElementById("sky");
const panel = document.getElementById("panel");
const speech = document.getElementById("speech");
const sentence = document.getElementById("sentence");
const phrase = document.getElementById("phrase");
const notice = document.getElementById("notice");
const storageKey = "monster-adventure-game:1";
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
const region = () => Game.regions[state.area];
const chapter = () => Game.progress(state);
const finalArea = () => state.area === Game.regions.length - 1;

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
const pet = (id, cls = "", phase = 0) => image(Sprites.monster(id, phase), `pet ${cls}`);
const land = (area, node) => image(Scenery.island(area, node), "land");
const wallet = () => `<span class="currency">${icon("coin")}${state.gold}<small>G</small></span>`;
const stones = () => `<span class="currency">${icon("stone")}${state.stone}</span>`;
const pad = n => String(n).padStart(2, "0");

function status(unit, total = Game.maxHp(unit)) {
  const hp = unit.hp / total;
  return `<div class="stats">
    <div class="stat-line"><b>${Game.species(unit.id).name}</b><span class="level">Lv.${unit.level}</span></div>
    <div class="meter"><span class="hp">HP</span>
      <span class="gauge"><span class="${hp > 0.5 ? "high" : hp > 0.25 ? "half" : "low"}" style="width:${hp * 100}%"></span></span>
      <span class="numbers">${unit.hp}<small> / ${total}</small></span>
    </div>
  </div>`;
}

function questReady() {
  const q = region().quest;
  return chapter().quest === "active" && chapter()[q.stat] >= q.count;
}

function mapNode(name, node) {
  const current = state.node === node;
  const unlocked = Game.reachable(state, node);
  const visited = chapter().visited.includes(node);
  const table = region().encounters[node];
  const symbol = !unlocked ? "lock" : node === 0 ? "flag" : node === 3 ? "star" :
    node === 6 ? (visited ? "check" : "crown") : "paw";
  const figure = current ? image(Sprites.icon("traveler"), "traveler") :
    table ? pet(table[0].id, "resident") : "";
  return `<button class="node ${current ? "current" : ""} ${unlocked ? "" : "locked"}" data-do="visit" data-id="${node}"
    aria-label="${name}${current ? "（現在地）" : !unlocked ? "（未開通）" : ""}">
    ${land(state.area, node)}
    ${current ? '<span class="pointer"></span>' : ""}${figure}
    <span class="place">${icon(symbol)}${name}</span>
  </button>`;
}

function mapScreen() {
  const leader = Game.lead(state);
  const menus = [["party", "paw", "なかま"], ["bag", "bag", "バッグ"], ["dex", "book", "図鑑"], ["quest", "scroll", "依頼"]];
  screenRoot.innerHTML = `
    <header class="hud">
      <button class="region night" data-do="regions">
        ${icon("compass")}
        <span><small>エリア ${pad(state.area + 1)} / ${pad(Game.regions.length)}</small><b>${region().name}</b></span>
        <span class="down"></span>
      </button>
      <div class="tools">
        <button class="resources night" data-do="bag">${wallet()}${stones()}</button>
        <button class="settings night" data-do="settings" aria-label="設定">${icon("gear")}</button>
      </div>
    </header>
    <section id="atlas" aria-label="群島マップ">
      <svg id="routes" aria-hidden="true"></svg>
      ${region().places.map(mapNode).join("")}
    </section>
    <footer class="dock">
      <button class="partner night" data-do="party">
        <span class="portrait">${pet(leader.id)}</span>${status(leader)}
      </button>
      <nav aria-label="冒険メニュー">
        ${menus.map(([action, art, label]) => `<button class="tile" data-do="${action}">${icon(art)}${label}
          ${action === "quest" && questReady() ? '<i class="badge">!</i>' : ""}</button>`).join("")}
      </nav>
    </footer>`;
  layoutMap();
}

function layoutMap() {
  const map = document.getElementById("atlas");
  if (!map) return;
  const w = map.clientWidth, h = map.clientHeight;
  const tall = w < h * 1.13;
  const base = tall ? Math.min(w * 0.4, h * 0.235) : Math.min(w * 0.204, h * 0.465);
  const positions = tall ?
    [[50, 89], [23, 69], [77, 69], [50, 50], [23, 30], [77, 30], [50, 11]] :
    [[12.6, 53], [31, 24], [31.5, 79], [50, 50], [68.5, 23], [69, 77], [87.4, 50]];
  const centers = positions.map(([x, y]) => [w * x / 100, h * y / 100]);
  map.querySelectorAll(".node").forEach((el, i) => {
    const [x, y] = centers[i];
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    const scale = i === 0 || i === 6 ? (tall ? 1.1 : 1.2) : i === 3 ? 0.92 : 1;
    el.style.width = `${base * scale}px`;
  });
  const dot = Math.max(4, Math.min(10, base / 27));
  document.getElementById("routes").innerHTML = Game.paths.map(([a, b]) => {
    const [x1, y1] = centers[a], [x2, y2] = centers[b];
    const open = chapter().visited.some(i => i === a || i === b);
    const bend = ((a + b) % 3 === 0 ? -1 : 1) * base * 0.18;
    const mx = (x1 + x2) / 2 + (tall ? bend : 0);
    const my = (y1 + y2) / 2 + (tall ? 0 : bend);
    const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
    return `<g stroke-linecap="round" stroke-dasharray="0.1 ${dot * 1.8}" fill="none">
      <path d="${d}" stroke-width="${dot + 2}" stroke="${open ? "#875132" : "#426a9c"}"/>
      <path d="${d}" stroke-width="${dot - 1}" stroke="${open ? "#ffdd55" : "#e6fbff"}"/>
    </g>`;
  }).join("");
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

function areas() {
  sheet("群島を移動", Game.regions.map((r, i) => {
    const unlocked = Game.available(state, i);
    const cleared = state.journey[i].visited.includes(6);
    return `<button class="list-row" data-do="area" data-id="${i}" ${unlocked ? "" : "disabled"}>
      ${land(i, 0)}<span class="grow"><small>エリア ${pad(i + 1)}</small>${r.name}</span>
      ${i === state.area ? '<small class="tag">現在地</small>' : ""}
      ${icon(!unlocked ? "lock" : cleared ? "check" : "flag")}
    </button>`;
  }).join(""));
}

function travel(area) {
  if (area !== state.area && !Game.changeArea(state, area)) {
    notify("今の町のボスを倒そう。");
    return;
  }
  closePanel();
  render();
}

function town() {
  const doors = [["people", "chat", "話を聞く"], ["shop", "bag", "ショップ"], ["rest", "heart", "回復する"], ["townQuest", "scroll", "依頼"]];
  const cleared = chapter().visited.includes(6);
  sheet(region().places[0], `
    <div class="town-picture">${land(state.area, 0)}${image(Sprites.icon("traveler"), "traveler")}</div>
    <div class="grid">
      ${doors.map(([action, art, label]) => `<button class="tile" data-do="${action}">${icon(art)}${label}
        ${action === "townQuest" && questReady() ? '<i class="badge">!</i>' : ""}</button>`).join("")}
    </div>
    <button class="wide tile accent" data-do="visit" data-id="6">
      ${icon("crown")}${cleared ? "クリア済み" : "町のボス"} <small>${region().places[6]}</small>
      ${Game.reachable(state, 6) ? "" : icon("lock")}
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
  sheet("町の依頼", `<div class="quest">
    ${icon("scroll")}<h3>${q.title}</h3><p>${q.goal}　${Math.min(chapter()[q.stat], q.count)} / ${q.count}</p>
    <div class="reward">報酬 ${icon("coin")}150 G ${icon("stone")}× 3</div>
    <button class="tile wide accent" data-do="${action}" data-id="0"
      ${done || (status === "active" && !questReady()) ? "disabled" : ""}>${label}</button>
  </div>`, { back: inTown ? "town" : null, town: inTown });
}

function bag() {
  sheet("バッグ", `<div class="balance">${wallet()}</div>
    ${Object.entries(Game.items).map(([key, item]) => `<div class="list-row">
      ${icon(key)}<span class="grow">${item.name} × ${state[key]}<small>${item.info}</small></span>
      ${key === "potion" ? `<button class="tile compact" data-do="medicine" ${state.potion ? "" : "disabled"}>使う</button>` : ""}
    </div>`).join("")}`);
}

function party(mode = "leader") {
  const heal = mode === "medicine", swap = mode === "swap";
  const reserves = swap ? [] : Object.keys(state.friends).map(Number).filter(id => !state.party.includes(id));
  const title = swap ? "交代する" : heal ? `きずぐすり × ${state.potion}` : "なかま";
  const rows = [...state.party, ...reserves].map((id, i) => {
    const unit = state.friends[id];
    const disabled = heal ? Game.ratio(unit) === 1 || !state.potion : !unit.hp || !i;
    return `${i === 3 ? "<h3>控え</h3>" : ""}
      <button class="list-row party-row" data-do="${mode}" data-id="${id}" ${disabled ? "disabled" : ""}>
        ${pet(id)}
        <span class="grow">${status(unit)}<small>${unit.level === Game.maxLevel ? "レベル最大" : `経験値 ${unit.xp} / 10`}</small></span>
        <span class="tag">${heal ? "使う" : !i ? "先頭" : swap ? "交代" : "先頭に"}</span>
      </button>`;
  });
  sheet(title, rows.join(""), { back: heal ? "bag" : null });
}

let dexPage = 0;
function dex(page) {
  dexPage = page;
  const entries = Game.monsters.slice(page * 20, (page + 1) * 20).map(({ id, name }) => {
    const owned = Boolean(state.friends[id]);
    const seen = state.seen.includes(id);
    return `<button class="entry" data-do="species" data-id="${id}">
      <small>${String(id).padStart(3, "0")}</small>${owned ? icon("check") : ""}
      ${pet(id, seen ? "" : "unknown")}<span>${seen ? name : "？？？"}</span>
    </button>`;
  });
  sheet(`図鑑　${Object.keys(state.friends).length} / ${Game.monsters.length}`, `
    <div class="paging">
      <button class="tile compact" aria-label="前の群島" data-do="prev">‹</button>
      ${Game.regions[page].name}
      <button class="tile compact" aria-label="次の群島" data-do="next">›</button>
    </div><div class="entries">${entries.join("")}</div>`, { style: "dex" });
}

function details(id) {
  const { name, node } = Game.species(id);
  const seen = state.seen.includes(id);
  const home = Game.regions[dexPage];
  const entry = home.encounters[node].find(e => e.id === id);
  sheet(`No.${String(id).padStart(3, "0")}　${seen ? name : "？？？"}`, `
    <div class="summary">${pet(id, seen ? "" : "unknown")}
      <h3>${state.friends[id] ? "仲間になった！" : seen ? "発見済み" : "未発見"}</h3>
      <p>${home.name} ・ ${home.places[node]}</p>
      <p>出現率 ${entry.weight}%</p>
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
  sheet("星わたりの冒険", `<div class="summary ending">
    ${icon("crown")}<h3>五つの群島に、星空が戻った！</h3>
    <div>${state.party.map(id => pet(id)).join("")}</div>
    <p>仲間になったモンスター　${Object.keys(state.friends).length} / ${Game.monsters.length}</p>
    <button class="tile wide accent" data-do="close">冒険を続ける</button>
  </div>`);
}

function visit(node) {
  if (!Game.reachable(state, node)) {
    const hint = !chapter().visited.includes(1) && !chapter().visited.includes(2) ?
      `${region().places[1]}か${region().places[2]}で戦おう。` : !chapter().visited.includes(3) ?
        `${region().places[3]}を訪れよう。` : `${region().places[4]}か${region().places[5]}で戦おう。`;
    say("まだ道がない", [hint]);
    return;
  }
  const first = !chapter().visited.includes(node);
  closePanel();
  Game.visit(state, node);
  render();
  if (node === 0) town();
  if (node === 3) {
    const lines = first ? [region().event, "仲間が元気になった！　星の石を２個手に入れた。"] : ["仲間の体力が全回復した！"];
    say(region().places[3], lines);
  }
  if (node === 6) {
    if (first) say(Game.species(region().boss).name, [region().greeting]);
    else if (finalArea()) ending();
    else travel(state.area + 1);
  }
}

function command(move, art, label, sub = "", disabled = false, highlight = false) {
  return `<button class="tile ${highlight ? "accent" : ""}" data-do="move" data-id="${move}" ${disabled ? "disabled" : ""}>
    ${icon(art)}<span>${label}${sub ? `<small>${sub}</small>` : ""}</span>
  </button>`;
}

function battleScreen(message = "") {
  const b = state.battle, hero = Game.lead(state);
  const boss = b.phase > 0, danger = Game.charged(b);
  const name = Game.species(b.foe.id).name;
  const rate = Game.catchRate(b);
  const canCatch = rate > 0 && state.stone > 0;
  const type = boss ? (finalArea() ? `第${b.phase}形態` : "町のボス") : "野生";
  const stage = image(Scenery.island(state.area, b.node, true), "platform");
  const intro = boss ? `${name}が立ちはだかった！` : `野生の${name}が現れた！`;
  screenRoot.innerHTML = `<section class="battle">
    <header class="battle-title night">${icon(boss ? "crown" : "paw")}${region().places[b.node]}<small>${type}</small></header>
    <div class="field">
      <div class="actor foe ${boss ? "boss" : ""}">${stage}${pet(b.foe.id, "fighter", b.phase)}</div>
      <div class="battle-stats foe-stats night">${status(b.foe, b.total)}
        ${danger ? '<span class="warning">大技がくる！</span>' : ""}
      </div>
      <div class="actor ally">${stage}${pet(hero.id, "fighter")}</div>
      <div class="battle-stats ally-stats night">${status(hero)}
        ${state.party.length > 1 ? `<span class="team">${state.party.map(id => pet(id, state.friends[id].hp ? "" : "tired")).join("")}</span>` : ""}
      </div>
    </div>
    <div class="combat">
      <p role="status">${message || intro}</p>
      <div class="commands">
        ${command("attack", "spark", "こうげき")}
        ${boss ? command("burst", "star", "星撃", `${b.charge} / 2`, b.charge < 2, b.charge === 2) :
          command("soft", "wing", "手かげん")}
        ${boss ? command("guard", "shield", "まもる", "", false, danger) :
          command("catch", "stone", "捕まえる", !state.stone ? "石がない" : rate ? `${rate}% · ×${state.stone}` : "HP 半分以下", !canCatch, canCatch)}
        ${command("potion", "potion", "きずぐすり", `× ${state.potion}`, !state.potion || Game.ratio(hero) === 1)}
        ${command("swap", "paw", "交代", "", !state.party.slice(1).some(id => state.friends[id].hp))}
        ${command("flee", "flag", "にげる")}
      </div>
    </div>
  </section>`;
}

function move(action, id) {
  if (action === "swap" && !id) {
    party("swap");
    return;
  }
  const result = Game.act(state, action, id);
  if (result.event === "blocked") {
    notify(result.text);
    return;
  }
  closePanel();
  render(result.text);
  switch (result.event) {
    case "clear":
      say("町のボス撃破", [result.text, region().farewell], () => finalArea() ? ending() : travel(state.area + 1));
      break;
    case "phase": say("星冠の城", [result.text]); break;
    case "win": say("勝利", [result.text]); break;
    case "caught": say("捕獲成功", [result.text]); break;
    case "lost": say(region().places[0], [result.text]); break;
    case "flee": notify(result.text); break;
    case "turn": {
      const actor = document.querySelector(".foe .fighter");
      if (["attack", "burst", "soft"].includes(action)) actor.classList.add("hit");
      break;
    }
  }
}

let drawnArea;
function render(message) {
  save();
  if (drawnArea !== state.area) {
    Scenery.sky(sky, state.area);
    drawnArea = state.area;
  }
  if (state.battle) battleScreen(message);
  else mapScreen();
  syncMusic();
}

const actions = {
  close: closePanel, settings, regions: areas, area: travel, visit, town, people, shop, bag,
  party: () => party(), move, swap: id => move("swap", id),
  talk: id => {
    const [name, ...lines] = region().villagers[id];
    say(name, lines);
  },
  rest: () => {
    Game.rest(state);
    render();
    say("休憩所", ["仲間たちの体力が全回復した！"]);
  },
  buy: item => {
    if (!Game.buy(state, item)) return notify("購入できません。");
    render();
    shop();
    notify(`${Game.items[item].name}を買った！`);
  },
  quest: () => questSheet(state.node === 0),
  townQuest: () => questSheet(true),
  takeQuest: () => {
    if (!Game.quest(state)) return notify("依頼の条件を確認しよう。");
    render();
    questSheet(true);
    notify(chapter().quest === "done" ? "報酬を受け取った！" : "依頼を受けた！");
  },
  medicine: id => {
    if (id) {
      if (!Game.heal(state, id)) return notify("きずぐすりを使えません。");
      render();
    }
    party("medicine");
    if (id) notify(`${Game.species(id).name}が元気になった！`);
  },
  leader: id => {
    if (!Game.setLead(state, id)) return notify("先頭にできません。");
    render();
    party();
  },
  dex: () => dex(state.area),
  prev: () => dex((dexPage + Game.regions.length - 1) % Game.regions.length),
  next: () => dex((dexPage + 1) % Game.regions.length),
  species: details,
  backDex: () => dex(dexPage),
  speed: () => { state.instant = !state.instant; save(); settings(); },
  sound: () => { state.muted = !state.muted; save(); settings(); },
  help: () => say("遊び方", [
    "道でつながった島をタップ。野生戦に勝つか、捕まえると道が開くよ。",
    "相手の体力が半分以下になったら、星の石で捕まえられるよ。",
    "町のボスを倒して次の群島へ。大技の前は「まもる」、力がたまったら「星撃」！",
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
  Scenery.sky(sky, state.area);
  layoutMap();
});

render();
if (saveIssue) say("セーブ", [saveIssue]);
