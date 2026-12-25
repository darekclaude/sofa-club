# Sofa Club

A browser party game. A laptop or TV shows the game; players scan a QR code and use their phones as controllers. No app, no account.

Live: https://glistening-cheesecake-95da9b.netlify.app (Netlify; keep this address)

## Files

| Path | What it is |
|---|---|
| `site/index.html` | The whole game: big screen, phone controller and styles in one file, no build step |
| `netlify.toml` | Tells Netlify to publish the `site` folder |
| `test/play.js` | Plays all games with one simulated screen and three simulated phones |

In `site/index.html`, the first script is a third-party QR code library (MIT). The game is the second script: `relay()` is the connection, `hostApp()` is the big screen, `phoneApp()` is the phone.

## How it works

- The page is the big screen by default. With a 12-letter room code after `#` in the address (what the QR code holds), it is a phone.
- Phones and big screen talk through public MQTT relays listed in `BROKERS`: HiveMQ first, Mosquitto as backup. The big screen listens on both; a phone uses one and switches if it fails.
- Messages are encrypted with a key derived from the room code. The part after `#` is not sent to the web server.
- **Do not go back to direct phone-to-laptop links (WebRTC/PeerJS).** They failed on the owner's Wi-Fi.
- Phones only share motion data on https pages, so real phone tests need the published site or a Netlify preview.

## Games

Each game is an entry in `GAMES` with `start`, `step(dt)`, `draw`, `view(p)` (what a phone shows), `msg(p,m)` (what a phone sent), and optional `join` / `leave`. Phone screens are in `V`.

| Game | Phone is | Players |
|---|---|---|
| Coin Rush (co-op) | tilt controller, or drag a finger | 1+ |
| Rally (co-op) | racket: swing or tap | 1+ |
| Sketchy | drawing pad and keyboard; guesses in English, Polish or Portuguese | 2+ |

## Test

    cd test && npm install && npm test

Takes about two and a half minutes. It needs Playwright with Chromium, which is not in `package.json` because Claude's cloud workspace already has it. It runs its own local relay, so it does not test the public relays, motion sensors or real phones.

## Publishing

Once this repository is linked in Netlify, **every push or merge to `main` publishes the live site and costs 15 Netlify credits.** So:

1. Work on another branch and batch the changes.
2. Run the test.
3. Ask the owner once, then merge to `main`.

## Status (2026-12-25)

- Real phones: one phone has connected. Another was asked to log in, so testing stopped; the Netlify project was probably still private then. On 2026-12-25 the live site opened without a login and served the same game as `site/index.html`. Joining with two real phones is still to be confirmed.
- Simulated: all three games pass the test.
- Not yet judged on real phones: tilt direction and speed, swing sensitivity.
- Known small issue: in Sketchy, the drawer sees the pad during the countdown, but strokes made before it ends do not reach the big screen.
- Owner's test devices: Pixel 9 Pro, Windows laptop with Chrome.
