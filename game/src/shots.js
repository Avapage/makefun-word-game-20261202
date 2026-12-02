// The screenshot scenes behind ?shot=start|play|level|end.
// Each scene plays the real game forward through its real submit path, with
// fixed racks and fixed words, so every frame is what a short game really
// looks like and the same scene always gives the same frame.
import { state, startGame, submitWord, endGame, setMessage, renderAll, stopTimer } from "./game.js";

/** Put the game in the named scene and leave it there, clock stopped. */
export function stageShot(name) {
  const game = window.__letterLadder;
  if (name === "play") return stagePlay();
  if (name === "level") return stageLevel();
  if (name === "end") return stageEnd();
  return stageStart();
}

/** The title screen, with the rules and the twist on show. */
function stageStart() {
  // boot() already shows the title screen; just make sure it is the state.
  return { screen: "title" };
}

/**
 * A round in progress: two real chained words on the Forest Trail rack,
 * TRAIN then NASTIER, with the clock part run down and the chain asking
 * for a word starting with R.
 */
function stagePlay() {
  startGame();
  stopTimer();
  submitWord("train");
  submitWord("nastier");
  state.timeLeft = 87;
  const last = state.found[state.found.length - 1];
  setMessage("NASTIER +" + last.points + " pts, 5 rungs climbed. Chain x2: next word starts with R.", "good");
  renderAll();
  return { screen: "play" };
}

/**
 * The level-clear moment: three chained words (TRAIN, NASTIER, RETAINS)
 * climb past the top rung, so the level banner announces Level 2.
 */
function stageLevel() {
  startGame();
  stopTimer();
  submitWord("train");
  submitWord("nastier");
  submitWord("retains");
  // levelUp() runs its own 2.6 s timer to hide the banner; stop the clock
  // and keep the banner visible for the frame.
  stopTimer();
  state.timeLeft = 112;
  renderAll();
  return { screen: "play" };
}

/**
 * The end of a game: a real run with two chained words found, the clock at
 * zero, and the final tally on screen.
 */
function stageEnd() {
  startGame();
  stopTimer();
  submitWord("train");
  submitWord("nastier");
  state.timeLeft = 0;
  endGame();
  return { screen: "over" };
}
