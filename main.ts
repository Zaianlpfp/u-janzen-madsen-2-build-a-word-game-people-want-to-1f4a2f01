// SNAKE SPELL — entrypoint: verifies the entry and can serve it.
// Run:  node main.ts          -> runs the self-checks
//       node main.ts --serve  -> serves game/ on http://localhost:8080
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WORDS: string[][] = [
  ['CAT', 'DOG', 'FOX', 'OWL', 'BAT', 'PIG', 'COW', 'HEN'],
  ['WOLF', 'BEAR', 'LION', 'FROG', 'CRAB', 'DUCK', 'GOAT', 'DEER'],
  ['TIGER', 'EAGLE', 'SHARK', 'SNAKE', 'PANDA', 'ZEBRA', 'GECKO', 'OTTER'],
  ['PYTHON', 'COBRA', 'JAGUAR', 'DOLPHIN', 'PENGUIN', 'GIRAFFE', 'BADGER', 'MOOSE'],
  ['LEOPARD', 'ELEPHANT', 'CROCODILE', 'KANGAROO', 'HEDGEHOG', 'OCTOPUS', 'FLAMINGO', 'CHEETAH'],
];
const WORD_TIME = 30;
const LETTER_POINTS = 25;
const WRONG_PENALTY = 15;
const START_LIVES = 3;
const WORDS_PER_GAME = 5;

function wordBonus(len: number, timeLeft: number): number {
  return 100 * len + 10 * timeLeft;
}
function isWordDone(word: string, idx: number): boolean {
  return idx >= word.length;
}
function nextLetter(word: string, idx: number): string {
  return word[idx];
}
function roundLengths(round: number): number[] {
  return WORDS[round].map((w) => w.length);
}

function check(cond: boolean, label: string): void {
  if (!cond) {
    console.error('FAIL: ' + label);
    process.exitCode = 1;
    return;
  }
  console.log('ok: ' + label);
}

function runChecks(root: string): void {
  check(WORDS.length === WORDS_PER_GAME, 'word ladder has 5 rounds');
  for (let r = 0; r < WORDS.length; r++) {
    check(WORDS[r].length >= 8, 'round ' + (r + 1) + ' has 8+ words');
    const lens = roundLengths(r);
    const min = Math.min(...lens), max = Math.max(...lens);
    const expected: [number, number][] = [[3, 3], [4, 4], [5, 5], [5, 7], [7, 9]];
    check(min >= expected[r][0] && max <= expected[r][1],
      'round ' + (r + 1) + ' word lengths ' + min + '-' + max + ' (expected ' + expected[r][0] + '-' + expected[r][1] + ')');
    for (const w of WORDS[r]) {
      check(/^[A-Z]+$/.test(w), 'word ' + w + ' is A-Z only');
    }
    check(new Set(WORDS[r]).size === WORDS[r].length, 'round ' + (r + 1) + ' words unique');
  }
  check(wordBonus(6, 20) === 800, 'word bonus 6 letters + 20s left = 800');
  check(wordBonus(3, 30) === 600, 'word bonus 3 letters + 30s left = 600');
  check(isWordDone('PYTHON', 6) === true, 'PYTHON done at idx 6');
  check(isWordDone('PYTHON', 5) === false, 'PYTHON not done at idx 5');
  check(nextLetter('PYTHON', 2) === 'T', '3rd letter of PYTHON is T');
  check(LETTER_POINTS === 25 && WRONG_PENALTY === 15, 'scoring constants 25 / -15');
  check(START_LIVES === 3 && WORD_TIME === 30, '3 lives, 30s per word');

  const required = ['game/index.html', 'game/game.js', 'game/style.css', 'README.md', '.makefun/owner.json'];
  for (const f of required) {
    check(fs.existsSync(path.join(root, f)), 'file present: ' + f);
  }
  const shots = ['screenshots/shot-1-start.png', 'screenshots/shot-2-play.png', 'screenshots/shot-3-word.png', 'screenshots/shot-4-over.png'];
  for (const s of shots) {
    if (fs.existsSync(path.join(root, s))) console.log('ok: screenshot present: ' + s);
    else console.log('note: screenshot missing (take it next): ' + s);
  }
  if (!process.exitCode) console.log('ok: Snake Spell entry verified');
}

function serve(root: string, port: number): void {
  const gameDir = path.join(root, 'game');
  const types: Record<string, string> = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  };
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const file = path.join(gameDir, urlPath === '/' ? 'index.html' : urlPath);
    if (!file.startsWith(gameDir) || !fs.existsSync(file)) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(port, () => console.log('serving game/ on http://localhost:' + port + '/'));
}

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv.includes('--serve')) {
  serve(here, 8080);
} else {
  runChecks(here);
}
