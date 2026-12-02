# 🐍 Snake Spell — a word game

[![Word Game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zaianlpfp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zaianlpfp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Entry for:** https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

## The game

Steer a snake, eat letters in order, spell the word. An arcade snake game
where the wordplay is the whole point: only the **NEXT** letter of the target
word counts — it glows gold and says NEXT. Every other letter on the board is
a trap that costs a life.

## Rules

- The target word is shown at the top, one blank per letter. Eat the golden
  letter to fill the next blank.
- A wrong letter costs 1 life and 15 points, and the snake shrinks.
- Hitting a wall or your own tail costs 1 life.
- Each word has a 30-second timer. Run out of time and you lose a life and
  move on to the next word.
- Correct letter: +25 points. Finishing a word: +100 per letter +10 per
  second left on the clock.
- 3 lives. Spell 5 words — each one longer than the last — to become the
  **Word Master**. All words are animals, the snake's dinner.

## Controls

- Arrow keys / WASD to steer, Space to pause, R to restart.
- On-screen D-pad works with mouse and touch.

## Play it

Self-contained static files, no network needed:

```sh
node main.ts --serve   # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in a browser. Verify the entry with:

```sh
node main.ts
```

## Screenshots

Real renders of the game's own code (`game/index.html?shot=…`):

- `screenshots/shot-1-start.png` — title screen
- `screenshots/shot-2-play.png` — mid-game, spelling PYTHON
- `screenshots/shot-3-word.png` — word complete celebration
- `screenshots/shot-4-over.png` — game over screen
