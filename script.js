const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

const cells = document.querySelectorAll(".cell");
const statusEl = document.getElementById("status");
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
const scores = { X: 0, O: 0, draw: 0 };

function findWinner() {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return null;
}

function handleClick(e) {
  const index = Number(e.currentTarget.dataset.index);
  if (gameOver || board[index]) return;

  board[index] = current;
  const cell = cells[index];
  cell.textContent = current;
  cell.classList.add(current.toLowerCase());
  cell.disabled = true;

  const win = findWinner();
  if (win) {
    gameOver = true;
    win.line.forEach((i) => cells[i].classList.add("win"));
    scores[win.player]++;
    statusEl.textContent = `Player ${win.player} wins!`;
    endRound();
  } else if (board.every(Boolean)) {
    gameOver = true;
    scores.draw++;
    statusEl.textContent = "It's a draw!";
    endRound();
  } else {
    current = current === "X" ? "O" : "X";
    statusEl.textContent = `Player ${current}'s turn`;
  }
}

function endRound() {
  cells.forEach((cell) => (cell.disabled = true));
  renderScores();
}

function renderScores() {
  scoreEls.X.textContent = scores.X;
  scoreEls.O.textContent = scores.O;
  scoreEls.draw.textContent = scores.draw;
}

function newRound() {
  board = Array(9).fill(null);
  // Alternate who goes first each round to keep it fair.
  starter = starter === "X" ? "O" : "X";
  current = starter;
  gameOver = false;
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
    cell.disabled = false;
  });
  statusEl.textContent = `Player ${current}'s turn`;
}

function resetScores() {
  scores.X = scores.O = scores.draw = 0;
  renderScores();
  starter = "O"; // so newRound() flips it back to X
  newRound();
}

cells.forEach((cell) => cell.addEventListener("click", handleClick));
restartBtn.addEventListener("click", newRound);
resetBtn.addEventListener("click", resetScores);
