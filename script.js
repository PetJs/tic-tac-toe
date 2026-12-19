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
const turnMarkEl = document.getElementById("turn-mark");
const turnLabelEl = document.getElementById("turn-label");
const roundLabelEl = document.getElementById("round-label");
const logEl = document.getElementById("log");
const restartBtn = document.getElementById("restart");
const resetBtn = document.getElementById("reset");
const scoreEls = {
  X: document.getElementById("score-x"),
  O: document.getElementById("score-o"),
  draw: document.getElementById("score-draw"),
};

let board = Array(9).fill(null);
let current = "X";
let starter = "X";
let gameOver = false;
let round = 1;
let moves = [];
const scores = { X: 0, O: 0, draw: 0 };

const pad = (n) => String(n).padStart(2, "0");

function findWinner() {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return null;
}

function setTurn(label, mark, text) {
  turnLabelEl.textContent = label;
  turnMarkEl.textContent = mark;
  turnMarkEl.classList.toggle("is-o", mark === "O");
  statusEl.textContent = text;
}

function renderLog() {
  logEl.innerHTML = "";
  if (moves.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = `No moves yet. ${current} opens.`;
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

function endRound() {
  gameOver = true;
  boardEl.classList.add("done");
  cells.forEach((cell) => (cell.disabled = true));
}

function handleClick(e) {
  const index = Number(e.currentTarget.dataset.index);
  if (gameOver || board[index]) return;

  board[index] = current;
  moves.push({ player: current, index });

  const cell = cells[index];
  cell.textContent = current;
  cell.classList.add(current.toLowerCase(), "placed");
  cell.disabled = true;
  renderLog();

  const win = findWinner();
  if (win) {
    win.line.forEach((i) => cells[i].classList.add("win"));
    scores[win.player]++;
    bumpScore(win.player);
    setTurn("Winner", win.player, `${win.player} takes round ${pad(round)}.`);
    endRound();
  } else if (board.every(Boolean)) {
    scores.draw++;
    bumpScore("draw");
    setTurn("Result", "=", "Honours even. A draw.");
    endRound();
  } else {
    current = current === "X" ? "O" : "X";
    boardEl.dataset.turn = current;
    setTurn("Now playing", current, `${current} to move.`);
  }
}

function startRound() {
  board = Array(9).fill(null);
  moves = [];
  current = starter;
  gameOver = false;
  boardEl.dataset.turn = current;
  boardEl.classList.remove("done");
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
    cell.disabled = false;
  });
  roundLabelEl.textContent = `Round ${pad(round)}`;
  setTurn("Now playing", current, `${current} to move.`);
  renderLog();
}

function newRound() {
  round++;
  // Alternate who goes first each round to keep it fair.
  starter = starter === "X" ? "O" : "X";
  startRound();
}

function resetScores() {
  scores.X = scores.O = scores.draw = 0;
  Object.keys(scoreEls).forEach((k) => (scoreEls[k].textContent = 0));
  round = 1;
  starter = "X";
  startRound();
}

cells.forEach((cell) => cell.addEventListener("click", handleClick));
restartBtn.addEventListener("click", newRound);
resetBtn.addEventListener("click", resetScores);

startRound();
