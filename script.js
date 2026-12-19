const HUMAN = "X";
const CPU = "O";
const CPU_DELAY = [450, 800]; // ms, min and max "thinking" time

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

const POSITIONS = [
  "top left", "top centre", "top right",
  "middle left", "centre", "middle right",
  "bottom left", "bottom centre", "bottom right",
];

const boardEl = document.getElementById("board");
const cells = document.querySelectorAll(".cell");
const statusEl = document.getElementById("status");
const turnTileEl = document.getElementById("turn-tile");
const turnMarkEl = document.getElementById("turn-mark");
const turnLabelEl = document.getElementById("turn-label");
const roundLabelEl = document.getElementById("round-label");
const logEl = document.getElementById("log");
const difficultyEl = document.getElementById("difficulty");
const restartBtn = document.getElementById("restart");
const resetBtn = document.getElementById("reset");
const scoreEls = {
  X: document.getElementById("score-x"),
  O: document.getElementById("score-o"),
  draw: document.getElementById("score-draw"),
};

let board = Array(9).fill(null);
let current = HUMAN;
let starter = HUMAN;
let gameOver = false;
let round = 1;
let moves = [];
let cpuTimer = null;
let difficulty = "normal";
const scores = { X: 0, O: 0, draw: 0 };

const pad = (n) => String(n).padStart(2, "0");
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const emptyCells = (b) => b.map((v, i) => (v ? null : i)).filter((i) => i !== null);

function findWinner(b) {
  for (const line of WIN_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line };
  }
  return null;
}

/* ---------- CPU ---------- */

// A move that completes a line for `player`, if there is one.
function winningMove(b, player) {
  for (const i of emptyCells(b)) {
    b[i] = player;
    const wins = findWinner(b);
    b[i] = null;
    if (wins) return i;
  }
  return null;
}

// Full game-tree search: the CPU never loses on Hard.
function minimax(b, player, depth) {
  const win = findWinner(b);
  if (win) return win.player === CPU ? 10 - depth : depth - 10;
  const free = emptyCells(b);
  if (free.length === 0) return 0;

  let best = player === CPU ? -Infinity : Infinity;
  for (const i of free) {
    b[i] = player;
    const score = minimax(b, player === CPU ? HUMAN : CPU, depth + 1);
    b[i] = null;
    best = player === CPU ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function bestMove(b) {
  let bestScore = -Infinity;
  let options = [];
  for (const i of emptyCells(b)) {
    b[i] = CPU;
    const score = minimax(b, HUMAN, 1);
    b[i] = null;
    if (score > bestScore) {
      bestScore = score;
      options = [i];
    } else if (score === bestScore) {
      options.push(i);
    }
  }
  return pick(options); // vary play between equally good moves
}

function cpuMove() {
  const b = [...board];
  const free = emptyCells(b);

  if (difficulty === "easy") {
    // Mostly random; takes an obvious win only some of the time.
    const win = winningMove(b, CPU);
    return win !== null && Math.random() < 0.4 ? win : pick(free);
  }

  if (difficulty === "normal") {
    // Wins if it can, blocks you if it must, otherwise plays sensibly
    // but can still be outsmarted with a fork.
    const win = winningMove(b, CPU);
    if (win !== null) return win;
    const block = winningMove(b, HUMAN);
    if (block !== null) return block;
    if (b[4] === null && Math.random() < 0.7) return 4;
    return pick(free);
  }

  return bestMove(b);
}

/* ---------- Display ---------- */

function setTurn(label, mark, text) {
  turnLabelEl.textContent = label;
  turnMarkEl.textContent = mark;
  turnMarkEl.classList.toggle("is-o", mark === CPU);
  statusEl.textContent = text;
}

function renderLog() {
  logEl.innerHTML = "";
  if (moves.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = current === HUMAN ? "No moves yet. You open." : "No moves yet. The CPU opens.";
    logEl.appendChild(li);
    return;
  }
  moves.forEach(({ player, index }, i) => {
    const li = document.createElement("li");
    li.innerHTML =
      `<span class="n">${pad(i + 1)}</span>` +
      `<span class="m ${player.toLowerCase()}">${player}</span>` +
      POSITIONS[index];
    logEl.appendChild(li);
  });
}

function bumpScore(key) {
  const el = scoreEls[key];
  el.textContent = scores[key];
  el.classList.remove("bump");
  void el.offsetWidth; // restart the animation
  el.classList.add("bump");
}

function setThinking(on) {
  boardEl.classList.toggle("thinking", on);
  turnTileEl.classList.toggle("thinking", on);
  boardEl.dataset.turn = on ? "" : HUMAN;
}

/* ---------- Game flow ---------- */

function play(index) {
  board[index] = current;
  moves.push({ player: current, index });

  const cell = cells[index];
  cell.textContent = current;
  cell.classList.add(current.toLowerCase(), "placed");
  cell.disabled = true;
  renderLog();

  const win = findWinner(board);
  if (win) {
    win.line.forEach((i) => cells[i].classList.add("win"));
    scores[win.player]++;
    bumpScore(win.player);
    setTurn(
      "Winner",
      win.player,
      win.player === HUMAN ? `You take round ${pad(round)}.` : `The machine takes round ${pad(round)}.`
    );
    endRound();
  } else if (board.every(Boolean)) {
    scores.draw++;
    bumpScore("draw");
    setTurn("Result", "=", "Honours even. A draw.");
    endRound();
  } else {
    current = current === HUMAN ? CPU : HUMAN;
    nextTurn();
  }
}

function nextTurn() {
  if (current === HUMAN) {
    setThinking(false);
    setTurn("Now playing", HUMAN, "Your move.");
    return;
  }
  setThinking(true);
  setTurn("CPU", CPU, "Thinking…");
  const [min, max] = CPU_DELAY;
  cpuTimer = setTimeout(() => {
    cpuTimer = null;
    setThinking(false);
    play(cpuMove());
  }, min + Math.random() * (max - min));
}

function endRound() {
  gameOver = true;
  setThinking(false);
  boardEl.dataset.turn = "";
  boardEl.classList.add("done");
  cells.forEach((cell) => (cell.disabled = true));
}

function handleClick(e) {
  const index = Number(e.currentTarget.dataset.index);
  if (gameOver || current !== HUMAN || board[index]) return;
  play(index);
}

function startRound() {
  clearTimeout(cpuTimer);
  cpuTimer = null;
  board = Array(9).fill(null);
  moves = [];
  current = starter;
  gameOver = false;
  boardEl.classList.remove("done");
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
    cell.disabled = false;
  });
  roundLabelEl.textContent = `Round ${pad(round)}`;
  renderLog();
  nextTurn();
}

function newRound() {
  round++;
  // You and the CPU take turns going first.
  starter = starter === HUMAN ? CPU : HUMAN;
  startRound();
}

function resetScores() {
  scores.X = scores.O = scores.draw = 0;
  Object.keys(scoreEls).forEach((k) => (scoreEls[k].textContent = 0));
  round = 1;
  starter = HUMAN;
  startRound();
}

function setDifficulty(e) {
  const btn = e.target.closest("button[data-level]");
  if (!btn) return;
  difficulty = btn.dataset.level;
  difficultyEl
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
}

cells.forEach((cell) => cell.addEventListener("click", handleClick));
restartBtn.addEventListener("click", newRound);
resetBtn.addEventListener("click", resetScores);
difficultyEl.addEventListener("click", setDifficulty);

startRound();
