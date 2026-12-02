// Letter Ladder: the game logic, input and rendering.
// The twist: the chain rule. Every word after the first must start with the
// last letter of the previous word, and every word must be spelled from the
// seven tiles on the rack. Longer words climb more rungs; twelve rungs clear
// the level and deal a fresh rack with a new golden letter.
import { WORDS, RACKS, canForm, isWord, playableWords } from "./words.js";
import { SoundBank } from "./sounds.js";

export const START_SECONDS = 120;
export const RUNG_TARGET = 12;
export const LEVEL_BONUS_SECONDS = 25;
export const HINT_COST = 20;
export const BREAK_COST = 40;
export const BASE_POINTS = { 3: 30, 4: 50, 5: 80, 6: 120, 7: 180 };

const $ = (id) => document.getElementById(id);

export const sounds = new SoundBank();

export const state = {
  screen: "title",
  level: 1,
  rackIndex: 0,
  rack: [],
  golden: "R",
  theme: "Forest Trail",
  input: [],
  usedTiles: new Set(),
  found: [],
  totalWords: 0,
  longestWord: "",
  score: 0,
  chain: 0,
  bestChain: 0,
  rungs: 0,
  timeLeft: START_SECONDS,
  best: 0,
  message: "",
  messageKind: "info",
  timerId: null,
  over: false,
};

/** Read the saved best score, if the browser kept one. */
export function loadBest() {
  try {
    state.best = Number(window.localStorage.getItem("letterladder-best") || 0) || 0;
  } catch {
    state.best = 0;
  }
}

/** Save a new best score, if this run beat it. */
export function saveBest() {
  if (state.score <= state.best) return;
  state.best = state.score;
  try {
    window.localStorage.setItem("letterladder-best", String(state.best));
  } catch {
    // A browser that blocks storage still plays fine.
  }
}

/** The letter the next word must start with, or null when any letter goes. */
export function requiredLetter() {
  if (state.found.length === 0) return null;
  return state.found[state.found.length - 1].word.slice(-1).toUpperCase();
}

/** Points for a word of this length on the current chain, before the bonus. */
export function wordPoints(length, chainLinks) {
  const base = BASE_POINTS[length] || 30;
  const mult = Math.min(2, 1 + 0.1 * chainLinks);
  return Math.round(base * mult);
}

/** Deal the rack for a level (levels cycle through the eight racks). */
export function dealRack(level) {
  const rack = RACKS[(level - 1) % RACKS.length];
  state.rackIndex = (level - 1) % RACKS.length;
  state.rack = rack.letters.split("");
  state.golden = rack.golden;
  state.theme = rack.theme;
}

/** Start a fresh game from level 1. */
export function startGame() {
  stopTimer();
  state.screen = "play";
  state.level = 1;
  state.found = [];
  state.totalWords = 0;
  state.longestWord = "";
  state.score = 0;
  state.chain = 0;
  state.bestChain = 0;
  state.rungs = 0;
  state.timeLeft = START_SECONDS;
  state.over = false;
  state.input = [];
  state.usedTiles = new Set();
  dealRack(1);
  setMessage("Spell a word from the rack. Any first letter goes.", "info");
  showScreen("play");
  renderAll();
  startTimer();
  sounds.ensure();
}

/** Stop the countdown. */
export function stopTimer() {
  if (state.timerId !== null) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

/** Start the countdown; the clock is the game's only enemy. */
export function startTimer() {
  stopTimer();
  state.timerId = window.setInterval(() => {
    if (state.screen !== "play") return;
    state.timeLeft -= 1;
    if (state.timeLeft <= 10 && state.timeLeft > 0) sounds.tick();
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      renderTimer();
      endGame();
      return;
    }
    renderTimer();
  }, 1000);
}

/** Show one of the screens: title, play or over. */
export function showScreen(name) {
  state.screen = name;
  for (const screen of ["title", "play", "over"]) {
    const el = $("screen-" + screen);
    if (el) el.hidden = screen !== name;
  }
}

/** Set the feedback line under the rack. */
export function setMessage(text, kind) {
  state.message = text;
  state.messageKind = kind || "info";
  const el = $("message");
  if (el) {
    el.textContent = text;
    el.dataset.kind = state.messageKind;
  }
}

/** Add one letter to the current word, if a free tile holds it. */
export function pickLetter(letter) {
  if (state.screen !== "play" || state.over) return false;
  const wanted = letter.toUpperCase();
  for (let i = 0; i < state.rack.length; i += 1) {
    if (state.rack[i] === wanted && !state.usedTiles.has(i)) {
      state.input.push({ letter: wanted, tile: i });
      state.usedTiles.add(i);
      sounds.click();
      renderRack();
      renderInput();
      return true;
    }
  }
  return false;
}

/** Take the last letter back off the current word. */
export function removeLastLetter() {
  const last = state.input.pop();
  if (!last) return;
  state.usedTiles.delete(last.tile);
  renderRack();
  renderInput();
}

/** Clear the whole current word and free its tiles. */
export function clearInput() {
  state.input = [];
  state.usedTiles = new Set();
  renderRack();
  renderInput();
}

/** The word the player has spelled so far, as a string. */
export function currentWord() {
  return state.input.map((entry) => entry.letter).join("");
}

/** Shuffle the rack tiles (the letters stay the same, only their order moves). */
export function shuffleRack() {
  if (state.screen !== "play" || state.over) return;
  const letters = [...state.rack];
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  state.rack = letters;
  clearInput();
  sounds.click();
}

/** Reveal one playable word for the chain, for a points fee. */
export function hint() {
  if (state.screen !== "play" || state.over) return;
  if (state.score < HINT_COST) {
    setMessage("A hint costs " + HINT_COST + " points. Score some words first.", "bad");
    sounds.bad();
    return;
  }
  const need = requiredLetter();
  const foundSet = new Set(state.found.map((entry) => entry.word));
  const options = playableWords(state.rack.join(""))
    .filter((w) => !foundSet.has(w) && (!need || w[0].toUpperCase() === need));
  if (options.length === 0) {
    setMessage("No hint left on this rack. Break the chain or clear the level.", "bad");
    sounds.bad();
    return;
  }
  const pick = options[Math.floor(Math.random() * Math.min(options.length, 8))];
  state.score -= HINT_COST;
  setMessage("Hint (" + HINT_COST + " pts): try " + pick.toUpperCase() + ".", "info");
  sounds.click();
  renderStats();
}

/** Pay points to end the chain, so the next word may start with any letter. */
export function breakChain() {
  if (state.screen !== "play" || state.over) return;
  if (state.chain === 0) {
    setMessage("No chain to break: the next word can start with any letter.", "info");
    return;
  }
  if (state.score < BREAK_COST) {
    setMessage("Breaking the chain costs " + BREAK_COST + " points.", "bad");
    sounds.bad();
    return;
  }
  state.score -= BREAK_COST;
  state.chain = 0;
  state.found = [];
  setMessage("Chain broken (" + BREAK_COST + " pts). Next word: any letter.", "info");
  sounds.click();
  renderAll();
}

/**
 * Submit the current word. Returns "ok" or a reason code, and always tells
 * the player exactly why a word was refused.
 */
export function submitWord(given) {
  if (state.screen !== "play" || state.over) return "not-playing";
  const word = (given || currentWord()).toLowerCase();
  if (word.length < 3) {
    setMessage("Too short: words need at least 3 letters.", "bad");
    sounds.bad();
    return "too-short";
  }
  if (!isWord(word)) {
    setMessage(word.toUpperCase() + " is not in the word list.", "bad");
    sounds.bad();
    return "not-a-word";
  }
  if (!canForm(word, state.rack.join(""))) {
    setMessage(word.toUpperCase() + " cannot be spelled from this rack.", "bad");
    sounds.bad();
    return "not-on-rack";
  }
  if (state.found.some((entry) => entry.word === word)) {
    setMessage("You already found " + word.toUpperCase() + ".", "bad");
    sounds.bad();
    return "already-found";
  }
  const need = requiredLetter();
  if (need && word[0].toUpperCase() !== need) {
    setMessage("Chain rule: the next word must start with " + need + ".", "bad");
    sounds.bad();
    return "chain-break";
  }
  const chainLinks = state.chain;
  let points = wordPoints(word.length, chainLinks);
  const goldenHit = word.includes(state.golden.toLowerCase());
  if (goldenHit) points += 25;
  state.score += points;
  state.chain += 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.rungs += word.length - 2;
  state.found.push({ word, points, chain: state.chain, golden: goldenHit });
  state.totalWords += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  clearInput();
  const rungText = word.length - 2 === 1 ? "1 rung" : (word.length - 2) + " rungs";
  setMessage(
    word.toUpperCase() + " +" + points + " pts, " + rungText + " climbed" +
    (goldenHit ? ", golden letter " + state.golden + "!" : ".") +
    (state.chain >= 3 ? " Chain x" + state.chain + "!" : ""),
    "good",
  );
  if (word.length >= 6) sounds.great();
  else sounds.good();
  renderAll();
  if (state.rungs >= RUNG_TARGET) levelUp();
  return "ok";
}

/** Clear the level: bonus time, a fresh rack, and a fanfare. */
export function levelUp() {
  stopTimer();
  state.level += 1;
  state.rungs = 0;
  state.chain = 0;
  state.found = [];
  state.timeLeft += LEVEL_BONUS_SECONDS;
  dealRack(state.level);
  clearInput();
  sounds.levelUp();
  const banner = $("level-banner");
  if (banner) {
    $("level-banner-title").textContent = "Level " + state.level + ": " + state.theme;
    $("level-banner-sub").textContent = "+" + LEVEL_BONUS_SECONDS + " seconds, fresh rack, new golden letter " + state.golden + ".";
    banner.hidden = false;
  }
  renderAll();
  window.setTimeout(() => {
    if (banner) banner.hidden = true;
    if (state.screen === "play" && !state.over) startTimer();
  }, 2600);
}

/** The clock ran out: show the final tally. */
export function endGame() {
  stopTimer();
  state.over = true;
  saveBest();
  sounds.over();
  const longest = state.longestWord;
  $("final-score").textContent = String(state.score);
  $("final-level").textContent = String(state.level);
  $("final-words").textContent = String(state.totalWords);
  $("final-longest").textContent = longest ? longest.toUpperCase() : "None yet";
  $("final-chain").textContent = "x" + state.bestChain;
  $("final-best").textContent = String(state.best);
  $("final-note").textContent =
    state.score >= state.best && state.score > 0
      ? "New best score!"
      : "Best score so far: " + state.best + ".";
  showScreen("over");
  renderAll();
}

// ---- rendering ----

export function renderAll() {
  renderStats();
  renderTimer();
  renderRack();
  renderInput();
  renderFound();
  renderLadder();
  const bestEl = $("best-score");
  if (bestEl) bestEl.textContent = String(state.best);
  const levelEl = $("level-label");
  if (levelEl) levelEl.textContent = "Level " + state.level + " : " + state.theme;
}

export function renderStats() {
  const scoreEl = $("score-value");
  if (scoreEl) scoreEl.textContent = String(state.score);
  const chainEl = $("chain-value");
  if (chainEl) chainEl.textContent = "x" + state.chain;
  const need = requiredLetter();
  const needEl = $("need-letter");
  if (needEl) {
    needEl.textContent = need || "ANY";
    needEl.classList.toggle("any", !need);
  }
  const hintEl = $("hint-cost");
  if (hintEl) hintEl.textContent = String(HINT_COST);
  const breakEl = $("break-cost");
  if (breakEl) breakEl.textContent = String(BREAK_COST);
}

export function renderTimer() {
  const bar = $("time-bar");
  const label = $("time-value");
  if (label) label.textContent = state.timeLeft + "s";
  if (bar) {
    bar.style.width = Math.max(0, (state.timeLeft / START_SECONDS) * 100) + "%";
    bar.classList.toggle("low", state.timeLeft <= 10);
  }
}

export function renderRack() {
  const rackEl = $("rack");
  if (!rackEl) return;
  rackEl.innerHTML = "";
  state.rack.forEach((letter, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile" + (state.usedTiles.has(index) ? " used" : "") + (letter === state.golden ? " golden" : "");
    tile.textContent = letter;
    tile.disabled = state.usedTiles.has(index) || state.screen !== "play" || state.over;
    tile.setAttribute("aria-label", "Letter " + letter + (letter === state.golden ? ", golden letter" : ""));
    tile.addEventListener("click", () => pickLetter(letter));
    rackEl.appendChild(tile);
  });
  const goldenEl = $("golden-letter");
  if (goldenEl) goldenEl.textContent = state.golden;
}

export function renderInput() {
  const inputEl = $("current-word");
  if (!inputEl) return;
  const word = currentWord();
  inputEl.textContent = word || "";
  inputEl.classList.toggle("empty", word.length === 0);
  const slots = $("word-slots");
  if (slots) {
    slots.innerHTML = "";
    for (let i = 0; i < 7; i += 1) {
      const slot = document.createElement("span");
      slot.className = "slot" + (i < word.length ? " filled" : "");
      slot.textContent = word[i] || "";
      slots.appendChild(slot);
    }
  }
}

export function renderFound() {
  const list = $("found-list");
  if (!list) return;
  list.innerHTML = "";
  const count = $("found-count");
  if (count) count.textContent = String(state.found.length);
  if (state.found.length === 0) {
    const empty = document.createElement("li");
    empty.className = "found-empty";
    empty.textContent = "No words yet. Your words will climb the ladder here.";
    list.appendChild(empty);
    return;
  }
  for (const entry of [...state.found].reverse()) {
    const item = document.createElement("li");
    item.className = "found-word";
    const wordSpan = document.createElement("span");
    wordSpan.className = "found-text";
    wordSpan.textContent = entry.word.toUpperCase();
    const pointsSpan = document.createElement("span");
    pointsSpan.className = "found-points";
    pointsSpan.textContent = "+" + entry.points + (entry.golden ? " ★" : "");
    item.appendChild(wordSpan);
    item.appendChild(pointsSpan);
    list.appendChild(item);
  }
}

export function renderLadder() {
  const ladder = $("ladder");
  if (!ladder) return;
  ladder.innerHTML = "";
  for (let rung = RUNG_TARGET; rung >= 1; rung -= 1) {
    const row = document.createElement("div");
    row.className = "rung" + (state.rungs >= rung ? " climbed" : "");
    const marker = document.createElement("span");
    marker.className = "rung-marker";
    marker.textContent = state.rungs === rung - 1 ? "▲ YOU" : "";
    row.appendChild(marker);
    const label = document.createElement("span");
    label.className = "rung-label";
    label.textContent = rung === RUNG_TARGET ? "TOP" : String(rung);
    row.appendChild(label);
    ladder.appendChild(row);
  }
  const progress = $("ladder-progress");
  if (progress) {
    progress.textContent = Math.min(state.rungs, RUNG_TARGET) + " / " + RUNG_TARGET + " rungs";
  }
}

// ---- wiring ----

function bindButtons() {
  const bind = (id, fn) => {
    const el = $(id);
    if (el) el.addEventListener("click", fn);
  };
  bind("start-button", () => startGame());
  bind("again-button", () => startGame());
  bind("submit-button", () => submitWord());
  bind("clear-button", () => clearInput());
  bind("shuffle-button", () => shuffleRack());
  bind("hint-button", () => hint());
  bind("break-button", () => breakChain());
  bind("sound-button", () => {
    sounds.muted = !sounds.muted;
    const el = $("sound-button");
    if (el) el.textContent = sounds.muted ? "Sound: off" : "Sound: on";
  });
  bind("rules-button", () => {
    const panel = $("rules-panel");
    if (panel) panel.hidden = !panel.hidden;
  });
  bind("rules-close", () => {
    const panel = $("rules-panel");
    if (panel) panel.hidden = true;
  });
  document.addEventListener("keydown", (event) => {
    if (state.screen !== "play" || state.over) {
      if ((event.key === "Enter" || event.key === " ") && state.screen !== "play") {
        const target = event.target;
        if (target && (target.tagName === "BUTTON" || target.tagName === "INPUT")) return;
        startGame();
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submitWord();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      removeLastLetter();
    } else if (event.key === "Escape") {
      clearInput();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      pickLetter(event.key);
    }
  });
}

/** Boot the game: title screen first, then the player starts the clock. */
export function boot() {
  loadBest();
  dealRack(1);
  bindButtons();
  showScreen("title");
  renderAll();
  setMessage("Press Start and spell your first word.", "info");
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (shot) {
    import("./shots.js").then((shots) => shots.stageShot(shot)).catch(() => {});
  }
}

// Expose the live game for the screenshot scenes (shots.js drives this API).
window.__letterLadder = { state, startGame, submitWord, endGame, levelUp, hint, breakChain, setMessage, renderAll, stopTimer };

boot();
