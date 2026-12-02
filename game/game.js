'use strict';
// SNAKE SPELL — steer a snake, eat letters in order, spell the target word.
// Original word game: arcade snake + spelling. One twist: only the NEXT letter
// of the word counts — the golden letter — everything else is a trap.

var COLS = 16, ROWS = 12, CELL = 40;
var WORD_TIME = 30;      // seconds per word
var LETTER_POINTS = 25;  // per correct letter
var WRONG_PENALTY = 15;  // score lost per wrong letter
var START_LIVES = 3;
var WORDS_PER_GAME = 5;

// Word ladder: each round longer + harder. All animals — the snake's dinner.
var WORDS = [
  ['CAT', 'DOG', 'FOX', 'OWL', 'BAT', 'PIG', 'COW', 'HEN'],
  ['WOLF', 'BEAR', 'LION', 'FROG', 'CRAB', 'DUCK', 'GOAT', 'DEER'],
  ['TIGER', 'EAGLE', 'SHARK', 'SNAKE', 'PANDA', 'ZEBRA', 'GECKO', 'OTTER'],
  ['PYTHON', 'COBRA', 'JAGUAR', 'DOLPHIN', 'PENGUIN', 'GIRAFFE', 'BADGER', 'MOOSE'],
  ['LEOPARD', 'ELEPHANT', 'CROCODILE', 'KANGAROO', 'HEDGEHOG', 'OCTOPUS', 'FLAMINGO', 'CHEETAH']
];

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
var overlay = document.getElementById('overlay');

var snake, dir, dirQueue, letters, word, roundIdx, letterIdx;
var lives, score, timeLeft, state, stepMs, wordsDone, bestWord, bestLen;
var loopTimer = null, clockTimer = null, audioCtx = null;

function rand(n) { return Math.floor(Math.random() * n); }
function pick(arr) { return arr[rand(arr.length)]; }

function beep(freq, ms) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.value = 0.06;
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + ms / 1000);
  } catch (e) { /* audio is optional */ }
}

function cellFree(x, y) {
  for (var i = 0; i < snake.length; i++) if (snake[i].x === x && snake[i].y === y) return false;
  for (var j = 0; j < letters.length; j++) if (letters[j].x === x && letters[j].y === y) return false;
  return true;
}

function randomFreeCell() {
  var x, y, guard = 0;
  do { x = rand(COLS); y = rand(ROWS); guard++; } while (!cellFree(x, y) && guard < 500);
  return { x: x, y: y };
}

function placeLetter(ch, correct) {
  var c = randomFreeCell();
  letters.push({ x: c.x, y: c.y, ch: ch, correct: correct });
}

function spawnLetters() {
  letters = [];
  placeLetter(word[letterIdx], true);
  var decoys = 0, guard = 0;
  while (decoys < 3 && guard < 60) {
    guard++;
    var ch = String.fromCharCode(65 + rand(26));
    if (ch === word[letterIdx]) continue;
    var dup = false;
    for (var i = 0; i < letters.length; i++) if (letters[i].ch === ch) dup = true;
    if (dup) continue;
    placeLetter(ch, false);
    decoys++;
  }
}

function startWord(i) {
  roundIdx = i;
  word = pick(WORDS[i]);
  letterIdx = 0;
  timeLeft = WORD_TIME;
  spawnLetters();
  updateHUD();
}

function newGame() {
  snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  dir = { x: 1, y: 0 }; dirQueue = [];
  lives = START_LIVES; score = 0; wordsDone = 0;
  bestWord = ''; bestLen = 0; stepMs = 170;
  state = 'playing';
  hideOverlay();
  startWord(0);
  startLoop();
  startClock();
}

function startLoop() {
  stopLoop();
  var step = function () {
    if (state !== 'playing') return;
    tick();
    draw();
    loopTimer = setTimeout(step, stepMs);
  };
  loopTimer = setTimeout(step, stepMs);
}
function stopLoop() { if (loopTimer) { clearTimeout(loopTimer); loopTimer = null; } }

function startClock() {
  stopClock();
  clockTimer = setInterval(function () {
    if (state !== 'playing') return;
    timeLeft--;
    if (timeLeft <= 0) {
      lives--;
      beep(160, 300);
      if (lives <= 0) { gameOver('Time ran out!'); return; }
      nextWordAfterFail('Time ran out!');
    }
    updateHUD();
  }, 1000);
}
function stopClock() { if (clockTimer) { clearInterval(clockTimer); clockTimer = null; } }

function nextWordAfterFail(msg) {
  if (roundIdx + 1 >= WORDS_PER_GAME) { winGame(); return; }
  showBanner(msg + ' Next word…');
  setTimeout(function () {
    if (state !== 'playing') return;
    hideOverlay();
    startWord(roundIdx + 1);
  }, 1200);
}

function loseLife(reason) {
  lives--;
  beep(160, 300);
  if (lives <= 0) { gameOver(reason); return; }
  snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  dir = { x: 1, y: 0 }; dirQueue = [];
  updateHUD();
}

function tick() {
  if (dirQueue.length) {
    var d = dirQueue.shift();
    if (!(d.x === -dir.x && d.y === -dir.y)) dir = d;
  }
  var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  // Wall or self collision costs a life.
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) { loseLife('You hit the wall!'); return; }
  for (var i = 0; i < snake.length; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) { loseLife('You bit your own tail!'); return; }
  }
  snake.unshift(head);
  var ate = -1;
  for (var j = 0; j < letters.length; j++) {
    if (letters[j].x === head.x && letters[j].y === head.y) { ate = j; break; }
  }
  if (ate >= 0) {
    var L = letters[ate];
    letters.splice(ate, 1);
    if (L.correct) {
      score += LETTER_POINTS;
      letterIdx++;
      beep(660, 90);
      if (letterIdx >= word.length) { wordComplete(); return; }
      placeLetter(word[letterIdx], true);
    } else {
      score = Math.max(0, score - WRONG_PENALTY);
      lives--;
      beep(180, 200);
      if (lives <= 0) { gameOver('Wrong letter!'); return; }
      // Wrong letter: snake shrinks and decoys reshuffle.
      if (snake.length > 3) snake.pop();
      spawnLetters();
      updateHUD();
      return;
    }
  } else {
    snake.pop();
  }
  updateHUD();
}

function wordComplete() {
  var bonus = 100 * word.length + 10 * timeLeft;
  score += bonus;
  wordsDone++;
  if (word.length > bestLen) { bestLen = word.length; bestWord = word; }
  beep(880, 120); setTimeout(function () { beep(1174, 180); }, 130);
  if (wordsDone >= WORDS_PER_GAME) { winGame(); return; }
  showBanner('🎉 ' + word + ' complete!  +' + bonus);
  stepMs = Math.max(95, stepMs - 12);
  setTimeout(function () {
    if (state !== 'playing') return;
    hideOverlay();
    startWord(roundIdx + 1);
  }, 1400);
}

function gameOver(reason) {
  state = 'over';
  stopLoop(); stopClock();
  showOverlay('<h2>💀 GAME OVER</h2><p>' + reason + '</p>' +
    '<p class="big">Score: ' + score + '</p>' +
    '<p>Words spelled: ' + wordsDone + ' / ' + WORDS_PER_GAME +
    (bestWord ? ' &nbsp;•&nbsp; Best word: ' + bestWord : '') + '</p>' +
    '<button class="big-btn" onclick="newGame()">↻ Play again</button>');
  draw();
}

function winGame() {
  state = 'win';
  stopLoop(); stopClock();
  showOverlay('<h2>🏆 WORD MASTER!</h2><p>You spelled all ' + WORDS_PER_GAME + ' words!</p>' +
    '<p class="big">Score: ' + score + '</p>' +
    '<p>Longest word: ' + bestWord + ' (' + bestLen + ' letters)</p>' +
    '<button class="big-btn" onclick="newGame()">↻ Play again</button>');
  draw();
}

function showOverlay(html) {
  overlay.innerHTML = html;
  overlay.style.display = 'flex';
}
function showBanner(html) {
  overlay.innerHTML = '<h2>' + html + '</h2>';
  overlay.style.display = 'flex';
}
function hideOverlay() { overlay.innerHTML = ''; overlay.style.display = 'none'; }

function updateHUD() {
  var disp = '';
  for (var i = 0; i < word.length; i++) {
    disp += (i < letterIdx ? word[i] : '_') + ' ';
  }
  document.getElementById('word-display').textContent = disp.trim();
  document.getElementById('word-num').textContent = (roundIdx + 1) + '/' + WORDS_PER_GAME;
  document.getElementById('score').textContent = score;
  document.getElementById('lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, START_LIVES - lives));
  document.getElementById('time').textContent = timeLeft;
  document.getElementById('timer-fill').style.width = Math.max(0, timeLeft / WORD_TIME * 100) + '%';
}

function draw() {
  ctx.fillStyle = '#0e2a1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Checkerboard floor.
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    if ((x + y) % 2 === 0) { ctx.fillStyle = '#123420'; ctx.fillRect(x * CELL, y * CELL, CELL, CELL); }
  }
  // Letter tiles.
  for (var i = 0; i < letters.length; i++) {
    var L = letters[i], px = L.x * CELL, py = L.y * CELL;
    ctx.fillStyle = L.correct ? '#ffd54a' : '#b9f6ca';
    ctx.strokeStyle = L.correct ? '#ff8f00' : '#66bb6a';
    ctx.lineWidth = 2;
    roundRect(px + 4, py + 4, CELL - 8, CELL - 8, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2a1b';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(L.ch, px + CELL / 2, py + CELL / 2 + 1);
    if (L.correct) {
      ctx.fillStyle = '#ff8f00';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('NEXT', px + CELL / 2, py + CELL - 9);
    }
  }
  // Snake.
  for (var s = snake.length - 1; s >= 0; s--) {
    var seg = snake[s];
    ctx.fillStyle = s === 0 ? '#69f0ae' : '#2e9e5b';
    ctx.strokeStyle = '#1b5e20'; ctx.lineWidth = 2;
    roundRect(seg.x * CELL + 3, seg.y * CELL + 3, CELL - 6, CELL - 6, 9);
    ctx.fill(); ctx.stroke();
  }
  // Eyes on the head.
  var h = snake[0];
  ctx.fillStyle = '#10240f';
  var ex = h.x * CELL + CELL / 2, ey = h.y * CELL + CELL / 2;
  var ox = dir.x * 7, oy = dir.y * 7;
  ctx.beginPath(); ctx.arc(ex - 8 + ox, ey - 8 + oy, 4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ex + 8 + ox, ey - 8 + oy, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff5252';
  ctx.beginPath(); ctx.arc(ex + ox * 1.4, ey + 12 + oy, 3, 0, 7); ctx.fill();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------- Input ----------
var DIRS = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
};
function queueDir(name) {
  var d = DIRS[name];
  if (d && dirQueue.length < 3) dirQueue.push(d);
}
document.addEventListener('keydown', function (e) {
  if (state === 'title' && (e.key === 'Enter' || e.key === ' ')) { newGame(); return; }
  var k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') { queueDir('up'); e.preventDefault(); }
  else if (k === 'arrowdown' || k === 's') { queueDir('down'); e.preventDefault(); }
  else if (k === 'arrowleft' || k === 'a') { queueDir('left'); e.preventDefault(); }
  else if (k === 'arrowright' || k === 'd') { queueDir('right'); e.preventDefault(); }
  else if (k === ' ') {
    e.preventDefault();
    if (state === 'playing') { state = 'paused'; stopLoop(); stopClock(); showOverlay('<h2>⏸ Paused</h2><p>Press Space to continue</p>'); }
    else if (state === 'paused') { state = 'playing'; hideOverlay(); startLoop(); startClock(); }
  }
  else if (k === 'r') { newGame(); }
});
document.querySelectorAll('.dpad-btn').forEach(function (b) {
  b.addEventListener('click', function () { queueDir(b.getAttribute('data-dir')); });
});
document.getElementById('btn-pause').addEventListener('click', function () {
  if (state === 'playing') { state = 'paused'; stopLoop(); stopClock(); showOverlay('<h2>⏸ Paused</h2><p>Press Space to continue</p>'); }
  else if (state === 'paused') { state = 'playing'; hideOverlay(); startLoop(); startClock(); }
});
document.getElementById('btn-restart').addEventListener('click', function () { newGame(); });

// ---------- Screenshot presets (?shot=start|play|word|over) ----------
function applyShot(shot) {
  if (shot === 'play') {
    state = 'playing';
    snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
    dir = { x: 1, y: 0 }; dirQueue = [];
    word = 'PYTHON'; roundIdx = 3; letterIdx = 2;
    score = 350; lives = 3; timeLeft = 22;
    letters = [
      { x: 11, y: 6, ch: 'T', correct: true },
      { x: 3, y: 3, ch: 'A', correct: false },
      { x: 13, y: 9, ch: 'R', correct: false },
      { x: 9, y: 2, ch: 'S', correct: false }
    ];
    hideOverlay();
    updateHUD(); draw();
  } else if (shot === 'word') {
    state = 'playing';
    snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
    dir = { x: 1, y: 0 }; dirQueue = [];
    word = 'PYTHON'; roundIdx = 3; letterIdx = 6;
    score = 720; lives = 3; timeLeft = 18;
    letters = [{ x: 12, y: 4, ch: 'C', correct: true }];
    updateHUD(); draw();
    showBanner('🎉 PYTHON complete!  +720');
  } else if (shot === 'over') {
    state = 'over';
    snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
    dir = { x: 1, y: 0 }; dirQueue = [];
    word = 'JAGUAR'; roundIdx = 3; letterIdx = 3;
    score = 1250; lives = 0; timeLeft = 0; wordsDone = 3; bestWord = 'PYTHON'; bestLen = 6;
    letters = [{ x: 11, y: 6, ch: 'U', correct: true }];
    updateHUD(); draw();
    showOverlay('<h2>💀 GAME OVER</h2><p>Time ran out!</p>' +
      '<p class="big">Score: 1,250</p>' +
      '<p>Words spelled: 3 / 5 &nbsp;•&nbsp; Best word: PYTHON</p>' +
      '<button class="big-btn" onclick="newGame()">↻ Play again</button>');
  } else {
    // 'start' (default): title screen.
    state = 'title';
    snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
    dir = { x: 1, y: 0 }; dirQueue = [];
    word = 'SNAKE'; roundIdx = 0; letterIdx = 0;
    score = 0; lives = 3; timeLeft = 30; wordsDone = 0;
    letters = [
      { x: 11, y: 6, ch: 'S', correct: true },
      { x: 3, y: 3, ch: 'A', correct: false },
      { x: 13, y: 9, ch: 'R', correct: false }
    ];
    updateHUD(); draw();
    showOverlay('<h2>🐍 SNAKE SPELL</h2>' +
      '<p>Eat the <b class="gold">golden letter</b> — the NEXT letter of the word.<br>' +
      'Wrong letters cost a life. Spell 5 words to win!</p>' +
      '<button class="big-btn" onclick="newGame()">▶ Start playing</button>' +
      '<p class="hint">Arrows / WASD to steer • Space to pause • R to restart</p>');
  }
}

// ---------- Boot ----------
(function () {
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) { applyShot(shot); return; }
  applyShot('start');
})();
