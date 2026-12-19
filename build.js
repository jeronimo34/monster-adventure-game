"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");

const { values: { debug } } = parseArgs({ options: { debug: { type: "boolean" } } });
const output = path.join(__dirname, debug ? "_debug" : "_site");
const files = ["mod.js", "game.js", "sprites.js", "scenery.js", "battle.js", "app.js", "game.css", "assets"];
let html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
if (debug) {
  const entry = '<script defer src="app.js"></script>';
  if (!html.includes(entry)) throw new Error("Cannot find the game entry script");
  html = html.replace(entry, `<script defer src="app.js" data-save-key="monster-adventure-game:debug:3" data-debug="true"></script>
  <script defer src="debug.js"></script>`);
  files.push("debug.js");
}

fs.mkdirSync(output, { recursive: true });
if (!debug) fs.rmSync(path.join(output, "debug.js"), { force: true });
for (const file of files) fs.cpSync(path.join(__dirname, file), path.join(output, file), { recursive: true });
fs.writeFileSync(path.join(output, "index.html"), html);
console.log(`${debug ? "Debug" : "Production"}: ${output}`);
