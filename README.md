# Sofa Club

A browser party game. A laptop or TV shows the game; players scan a QR code and use their phones as controllers. No app, no account.

Live: https://glistening-cheesecake-95da9b.netlify.app (Netlify; keep this address)

## Files

| Path | What it is |
|---|---|
| `site/index.html` | Big screen, phone controller, 2D games and styles; no build step |
| `site/games3d.js` | The two 3D games (Rally 3D, Mini Golf 3D); loaded by the big screen only |
| `site/vendor/three.min.js` | three.js 0.188.0 (MIT), the 3D library, bundled into one file with esbuild |
| `netlify.toml` | Tells Netlify to publish the `site` folder |
| `test/play.js` | Plays all games with one simulated screen and three simulated phones |

In `site/index.html`, the first script is a third-party QR code library (MIT). The game is the second script: `relay()` is the connection, `hostApp()` is the big screen, `phoneApp()` is the phone.

## How it works

- The page is the big screen by default. With a 12-letter room code after `#` in the address (what the QR code holds), it is a phone.
- Phones and big screen talk through public MQTT relays listed in `BROKERS`: HiveMQ first, Mosquitto as backup. The big screen listens on both; a phone uses one and switches if it fails.
- Messages are encrypted with a key derived from the room code. The part after `#` is not sent to the web server.
- **Do not go back to direct phone-to-laptop links (WebRTC/PeerJS).** They failed on the owner's Wi-Fi.
- Phones only share motion data on https pages, so real phone tests need the published site or a Netlify preview.

## Lobby

- The first player (or the big screen) picks the game and its options. Options are in each game's `opts` and are remembered on the laptop.
- Everyone taps Ready; then Start appears on every phone and the big screen, and anyone can press it. A 3 second countdown follows.
- If someone walked away, click their name on the big screen to mark them ready.
- Quick reactions and typed chat show on the big screen. Christmas mode is the button at the top right.

## Games

Each game is an entry in `GAMES` with `start`, `step(dt)`, `draw`, `view(p)` (what a phone shows), `msg(p,m)` (what a phone sent), and optional `join` / `leave`. Phone screens are in `V`. 3D games have `d3: true`; their menu text is in `index.html` and the rest in `games3d.js`.

| Game | Phone is | Players |
|---|---|---|
| Coin Rush (co-op) | tilt or on-screen joystick | 1+ |
| Paint Party | tilt or on-screen joystick | 1+ |
| Rally 3D (tennis) | racket: swing or swipe | 2 at a time, others wait; alone against the computer |
| Mini Golf 3D | club: hold the button and swing, or pull down and flick up | 1+, in turns |
| Sketchy | drawing pad and keyboard; guesses in English, Polish or Portuguese | 2+ |

Motion or touch is one choice for all games, kept on each phone. A phone without a motion sensor switches to touch by itself.

Numbers most likely to need tuning on real phones: in `V.golf`, the line that turns degrees per second into power (`(w-90)/620`, putts `(w-10)/260`); in the `devicemotion` listener, the swing threshold `13` m/s²; in `rally.swing`, the timing window (0.4 s).

## Test

    cd test && npm install && npm test
    npm test -- golf rally        (only some parts; see the top of play.js)

Takes several minutes. It needs Playwright with Chromium, which is not in `package.json` because Claude's cloud workspace already has it. It runs its own local relay and feeds the page made-up sensor values, so it does not test the public relays, real motion sensors or real phones.

## Publishing

Once this repository is linked in Netlify, **every push or merge to `main` publishes the live site and costs 15 Netlify credits.** So:

1. Work on another branch and batch the changes.
2. Run the test.
3. Ask the owner once, then merge to `main`.

## Status (2026-12-25)

- Real phones: one phone has connected. Another was asked to log in, so testing stopped; the Netlify project was probably still private then. On 2026-12-25 the live site opened without a login and served the first version (three games), not this update. Joining with two real phones is still to be confirmed.
- Simulated: all five games, the lobby and Christmas mode pass the test.
- Not yet judged on real phones: tilt and joystick feel, racket and club swing sensitivity, 3D speed on the laptop.
- Owner's test devices: Pixel 9 Pro, Windows laptop with Chrome.
