# Sofa Club

A browser party game. A laptop or TV shows the game; players scan a QR code and use their phones as controllers. No app, no account.

Live: https://glistening-cheesecake-95da9b.netlify.app (Netlify; keep this address)

## Files

| Path | What it is |
|---|---|
| `site/index.html` | Big screen, phone controller, 2D games and styles; no build step |
| `site/games3d.js` | The two 3D games (Tennis, Mini Golf 3D); loaded by the big screen only |
| `site/tanks.js` | Crumb Patrol, the tank game: maps, rules and drawing; loaded by the big screen only |
| `site/clock.js` | On the Dot, the timing game; loaded by the big screen only |
| `site/party.js` | The three party games and all their prompts, English and Polish side by side; loaded by the big screen only |
| `site/lang.js` | Polish texts for menus, phones and games; the key is the English text |
| `site/vendor/three.min.js` | three.js 0.188.0 (MIT), the 3D library, bundled into one file with esbuild |
| `netlify.toml` | Tells Netlify to publish the `site` folder |
| `test/play.js` | Plays all games with one simulated screen and three simulated phones |

In `site/index.html`, the first script is a third-party QR code library (MIT). The game is the second script: `relay()` is the connection, `hostApp()` is the big screen, `phoneApp()` is the phone.

## How it works

- The page is the big screen by default. With a 12-letter room code after `#` in the address (what the QR code holds), it is a phone.
- Phones and big screen talk through public MQTT relays listed in `BROKERS`: HiveMQ first, Mosquitto as backup. The big screen listens on both; a phone measures both while the player types a name, starts with HiveMQ unless the other is clearly faster, and switches if it fails. The phone shows the measured one-way delay at the bottom.
- In messages from the phone, `c` is always the connection id. Do not use it for anything else (it once overwrote the drawing colours).
- Messages are encrypted with a key derived from the room code. The part after `#` is not sent to the web server.
- **Do not go back to direct phone-to-laptop links (WebRTC/PeerJS).** They failed on the owner's Wi-Fi.
- Phones only share motion data on https pages, so real phone tests need the published site or a Netlify preview.

## Lobby

- The first player (or the big screen) picks the game and its options. Options are in each game's `opts` and are remembered on the laptop.
- Everyone taps Ready; then Start appears on every phone and the big screen, and anyone can press it. The explanation of the game then stays until a player taps the button on their phone (or someone clicks the big screen or presses Enter); after that comes a 3 second countdown.
- If someone walked away, click their name on the big screen to mark them ready.
- Quick reactions and typed chat show on the big screen. Christmas mode is the button at the top right.

## Language

English and Polish. One choice for the whole room; the button is on the big screen and on every phone, only in the lobby (owner's decision). In the code, `tr('English text', …)` looks the text up in `lang.js`. The test fails if a text it meets has no Polish version. Names, chat and answers typed by players are not translated.

## Games

Each game is an entry in `GAMES` with `title`, `how`, `tip`, `sub`, `start`, `step(dt)`, `draw`, `view(p)` (what a phone shows), `msg(p,m)` (what a phone sent), and optional `join` / `leave`. Phone screens are in `V`. Games with `from` have only their menu text in `index.html`; the rest is loaded from `games3d.js` or `party.js`.

| Game | Phone is | Players |
|---|---|---|
| Coin Rush (co-op) | tilt or on-screen joystick | 1+ |
| Paint Party | tilt or on-screen joystick | 1+ |
| Crumb Patrol (tanks, co-op) | joystick and fire button, phone held sideways | 1+ |
| On the Dot (stop a hidden clock at the given time) | one button; each phone measures its own time | 2+ |
| Tennis | racket: swing or swipe | 2 at a time, others wait; alone against the computer |
| Mini Golf 3D | club: hold the button and swing, or pull down and flick up | 1+, in turns |
| Punchline Panic (funny answers, then a vote) | keyboard and buttons | 2+ |
| Fib Factory (true facts, invented answers) | keyboard and buttons | 2+ |
| Museum of Nonsense (odd drawings, invented titles) | drawing pad, keyboard and buttons | 3+ |
| Sketchy | drawing pad and keyboard; guesses in English, Polish or Portuguese | 2+ |

Motion or touch is one choice for all games, kept on each phone. A phone without a motion sensor switches to touch by itself.

SKIP: in Punchline Panic and Fib Factory half of the players must ask for another question; in Museum of Nonsense and Sketchy the one who draws gets a new idea at once. In Sketchy the first right guess ends the round.

The party games and Crumb Patrol are original: own names, prompts, maps, rules and look. With few players the computer adds answers.

Numbers most likely to need tuning on real phones:

- Coin Rush and Paint Party, `index.html`: `TOP` (top speed), `GRIP` (how quickly the speed follows the stick), `EDGE` (bounce), `LAST` (how long power-ups last). Paint Party floor: `w`, `h` and `Z` in `GAMES.paint`.
- Tennis swing, `index.html`: in `turning()` the start of a swing, `w>6` radians per second; in `fire()` the direction (`/1.3`) and power (`(w-5)/16`). Swipes: `/1.05` (direction) and `(v-.3)/2.4` (power).
- Tennis timing, `games3d.js`: `EARLY`, `LATE`, `LAG` (seconds) and `AIM` (metres to the side).
- Golf: the length of the backswing is the power, the speed of the swing does not matter. In `V.golf`, `pow` turns degrees into power, `least` is the slowest swing that counts; in `games3d.js`, `WIND`, `KICK`, `TILT` and hill height in `makeHills()`.
- Crumb Patrol, `tanks.js`: `SPEED`, `SHOT`, `KINDS` (vacuums), `COOKIES`, and in `level()` how many vacuums come (`left`) and how many at once (`most`).

## Test

    cd test && npm install && npm test
    npm test -- golf tennis       (only some parts; see the top of play.js)

Takes several minutes. It needs Playwright with Chromium, which is not in `package.json` because Claude's cloud workspace already has it. It runs its own local relay and feeds the page made-up sensor values, so it does not test the public relays, real motion sensors or real phones.

## Publishing

Once this repository is linked in Netlify, **every push or merge to `main` publishes the live site and costs 15 Netlify credits.** So:

1. Work on another branch and batch the changes.
2. Run the test.
3. Ask the owner once, then merge to `main`.

## Status (2026-12-25)

- Real phones: one phone has connected. Another was asked to log in, so testing stopped; the Netlify project was probably still private then. On 2026-12-25 the live site opened without a login, and two browsers on one Pixel joined. Two separate phones are still to be confirmed.
- Simulated: all ten games, the lobby, both languages and Christmas mode pass the test.
- Not yet judged on real phones: speed and power-ups, tennis and golf swing feel, the tank controls, the delay, 3D speed on the laptop, the party games with real people.
- Owner's test devices: Pixel 9 Pro, Windows laptop with Chrome.
