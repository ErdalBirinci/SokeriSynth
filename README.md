# SokeriSynth

**An acoustic glucose monitor that turns CGM trends into calm musical intervals — so you can follow the curve without staring at a screen and without another alarm.**

[![Live demo](https://img.shields.io/badge/live%20demo-erdalbirinci.github.io%2FSokeriSynth-0f6b58)](https://erdalbirinci.github.io/SokeriSynth/)
[![License: MIT](https://img.shields.io/badge/license-MIT-0f6b58)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-0f6b58)](https://react.dev/)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio-API-0f6b58)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![Deploy: GitHub Pages](https://img.shields.io/badge/deploy-GitHub%20Pages-0f6b58)](https://pages.github.com/)

<img src="docs/screenshots/01-hero.png" alt="SokeriSynth landing page: a light, editorial hero with a live monitor preview" width="100%">

---

## Contents

- [Why SokeriSynth](#why-sokerisynth)
- [What it does](#what-it-does)
- [Sound design](#sound-design)
- [The monitor](#the-monitor)
- [Data sources](#data-sources)
- [Architecture](#architecture)
- [How the trend is computed](#how-the-trend-is-computed)
- [Getting started](#getting-started)
- [Using the monitor](#using-the-monitor)
- [Nightscout setup](#nightscout-setup)
- [Privacy and security](#privacy-and-security)
- [Accessibility](#accessibility)
- [Limitations](#limitations)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Scripts and checks](#scripts-and-checks)
- [Roadmap](#roadmap)
- [License and disclaimer](#license-and-disclaimer)

---

## Why SokeriSynth

A continuous glucose monitor is a remarkable instrument. The way most of us consume it is not: a screen to check, a stream of identical high-pitched alarms, and a slow erosion of the signal that was supposed to protect us.

Three problems motivated this project:

| Problem | What it looks like |
| --- | --- |
| **Desensitisation** | An alert repeated twenty times a day stops being information. It becomes weather you learn to ignore. |
| **The screen tax** | Checking a graph every few minutes costs more focus than the readings are worth — and the bill lands on the work you were trying to protect. |
| **The quiet drift** | The slow excursions are the easy ones to miss. They never cross a threshold until they have already crossed your patience. |

SokeriSynth answers with a different channel. It listens to your CGM feed and turns the glucose curve into a quiet musical line:

- **Steady and in range → silence.** No note is scheduled at all.
- **Falling → bass.** The faster the fall, the further down a pentatonic ladder the line sinks.
- **Rising → treble.** The faster the rise, the further up it climbs.
- **Urgent → denser.** The pulse closes in, and a close interval adds a little tension — musical, not shrill.

It is not another alarm. It is a continuous, quiet sense of direction.

---

## What it does

- **Sonifies the trend, not just the number.** Rate of change selects the pitch; glucose position selects urgency.
- **Goes silent while stable.** Silence is a positive signal, not a failure state.
- **Reads Nightscout.** Paste your site URL and an access token; the app reads the last three hours from the official entries endpoint.
- **Ships with a simulator.** Six scripted scenarios generate a plausible three-hour history so you can learn the sound without an account.
- **Accepts manual readings.** Useful for hearing how a single value is voiced.
- **Three synth voices.** Hollow, Warm and Glass, built from additive partials through a shared low-pass filter and a generated reverb.
- **Adjustable target range, smoothing, volume, density and units** (mg/dL or mmol/L).
- **Stays local.** No backend, no account, no analytics. Settings live in `localStorage`; readings live in memory.
- **Keeps the screen awake** with a best-effort Screen Wake Lock while the monitor is playing.
- **Keyboard and reduced-motion aware.** Space toggles the sound; all controls are reachable; all motion respects `prefers-reduced-motion`.

---

## Sound design

<img src="docs/screenshots/02-sound-design.png" alt="Sound design panel with an interactive pitch ladder and the mapping table" width="100%">

Every pitch comes from a single **minor-pentatonic ladder** built on A3 (220 Hz), so any two notes the monitor can play are consonant. There are no wrong notes; the trend decides the register and urgency decides the density.

The interactive ladder on the landing page lets you tap each row and hear the interval. It is generated live, not sampled.

### Mapping

| Input | Musical decision |
| --- | --- |
| **Direction** | Falls descend the ladder; rises climb it |
| **Rate of change** | Signed semitone offset from the tonic, up to 19 semitones (about 1.6 octaves) |
| **Urgency** | Base pulse spacing 1.5 s down to 0.48 s at maximum urgency, scaled by the density slider |
| **Out of range** | A close, slightly detuned interval adds tension; a sub-octave anchors falls, an octave shimmer brightens rises |
| **Steady and in range** | Silence — no note is scheduled |
| **Timbre** | Additive partials, shared low-pass filter, generated plate reverb, gentle compression |

### The ladder

| Note | Frequency | Trend |
| --- | --- | --- |
| E5 | 659 Hz | Rising fast |
| E4 | 330 Hz | Rising |
| A3 | 220 Hz | Tonic / steady |
| D3 | 147 Hz | Falling |
| F♯2 | 93 Hz | Falling fast |

Each pulse is a dyad: the root plus a perfect fifth. Falls add a sub-octave; rises add an octave above; urgency above ~52% adds a semitone neighbour, delayed and detuned by 5 cents, for a tension that reads as "look at this" rather than "panic".

### Voices

| Voice | Character | Partials |
| --- | --- | --- |
| **Hollow** | Open, flute-like; the default for long sessions | 1×, 2×, 3× sine |
| **Warm** | Rounded triangle body, more present on speakers | triangle + 1.5× + 2× sine |
| **Glass** | Bell-like upper partials, easiest to pick up from a distance | 1×, 2.76×, 4.1× sine |

---

## The monitor

<img src="docs/screenshots/03-monitor.png" alt="SokeriSynth monitor with a falling trend, audio running and a full session log" width="100%">

The console is a single screen: the current reading and its rate of change, a three-hour trend with the target band, the sonification controls, targets and smoothing, the data source, and a local session log.

- The **big number** is the latest reading. The tag beside it tells you whether you are in, above or below range.
- **Rate of change** is the smoothed velocity in mg/dL/min (or mmol/L/min).
- **15-min change** compares the latest reading with the closest reading at least fifteen minutes earlier.
- **In range** is the share of readings inside the target band over the last three hours.
- The **chart** shows the last three hours, the target band, threshold lines and the estimated line between readings.

<img src="docs/screenshots/04-sonification.png" alt="Close-up of the sonification panel: note readout, pulse rail, voice selector, volume, density and urgency meter" width="360" align="right">

The dark sonification panel is the part you interact with while listening:

- **Note readout** shows the note that is currently playing (or an em dash when the engine is silent).
- **Pulse rail** visualises the last scheduled notes; taller, amber bars mean more urgency.
- **Start / Stop** opens the master gain and begins the look-ahead scheduler — one click is required by browser autoplay rules.
- **Voice, volume and pulse density** are live controls; changes are applied without restarting the audio context.
- **Urgency meter** exposes the single 0–1 value that drives pulse spacing, timbre tension and the master gain.

<br clear="right">

---

## Data sources

<img src="docs/screenshots/05-data-sources.png" alt="Data source cards: Nightscout, simulator and manual entries" width="100%">

SokeriSynth is a viewer, not a platform. It reads what you already have, keeps the last three hours in memory, and discards everything when you close the tab.

### Nightscout

- **Read-only** access through `GET /api/v1/entries.json`.
- Paste a site URL and, for protected sites, an **access token**. The token is stored in this browser's `localStorage` and is sent only to the URL you enter.
- Poll interval is configurable (30 s to 5 min); the default is one minute.
- The site must send CORS headers for the app's origin. If your Nightscout does not, put it behind a small reverse proxy that adds `Access-Control-Allow-Origin` for the app.
- Use an access token rather than `API_SECRET`: secrets in browser headers are visible to the page and to CORS preflights.

### Simulator

Six scenarios generate an accelerated three-hour history and keep producing readings:

| Scenario | What it demonstrates |
| --- | --- |
| **Steady** | Silence, with a gentle in-range wobble |
| **Slow fall** | The signature case: a long descent into the bass |
| **Slow rise** | A climb into the treble and above range |
| **Rollercoaster** | Fast swings, urgency and pitch jumps |
| **Low** | Out-of-range tension while the velocity is nearly flat |
| **High** | The same tension in the upper register |

Each tick advances three simulated minutes, so you can hear a multi-hour trend in about a minute of real time.

### Manual

Type a value and add it to the chart. Manual entries are timestamped when you add them; velocity is estimated from those timestamps. This mode is for testing the sound, not for treatment.

---

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    NS[Nightscout adapter<br/>entries.json]
    SIM[Demo simulator<br/>6 scenarios]
    MAN[Manual entries]
  end

  NS --> STORE[Reading store<br/>last 3 h, in memory]
  SIM --> STORE
  MAN --> STORE

  STORE --> VEL[Trend estimator<br/>least squares + EMA]
  VEL --> MAP[Sonification mapper<br/>direction → ladder<br/>urgency → density]
  STORE --> MAP

  MAP --> SCHED[Look-ahead scheduler<br/>Web Audio clock]
  SCHED --> SYN[Additive synth + reverb]
  SYN --> OUT[Speakers / headphones]

  SET[Settings<br/>localStorage] --> MAP
  SET --> SYN
  WAKE[Screen Wake Lock] -.-> OUT
```

The signal path is deliberately short:

1. **Sources** normalise every reading into `{ t, g }` — epoch milliseconds and mg/dL.
2. **The store** keeps a rolling window (up to 160 readings) in React state. Nothing is persisted except settings.
3. **The trend estimator** fits a least-squares line over the last twenty minutes and clamps the slope to ±7 mg/dL/min.
4. **The mapper** turns the smoothed slope into a signed semitone offset and an urgency value.
5. **The scheduler** places notes on the `AudioContext` clock with a 300 ms look-ahead, so UI rendering never causes rhythmic jitter.
6. **The synth** renders each note as additive partials through one low-pass filter, a dry path and a generated convolution reverb, into a compressor and the master gain.

A second, slower smoothing pass lives inside the engine (`12%` per 80 ms tick) so the note glides rather than jumps when a single reading is noisy.

The engine checks the silence condition on every tick, **including while silent**, so it notices the moment a steady line begins to move.

---

## How the trend is computed

Given up to the last fourteen readings inside a twenty-minute window:

```text
slope = Σ((x - x̄)(y - ȳ)) / Σ((x - x̄)²)     // mg/dL per minute
velocity = clamp(slope, -7, +7)
```

The UI applies an exponential smoother controlled by the **Trend smoothing** slider:

```text
alpha = max(0.15, 1 - smoothing)             // 0.15 … 1.0
velocity = previous + (raw - previous) * alpha
```

Then the mapper computes:

```text
speed    = min(|velocity| / 2.5, 1) * 0.75
excursion = out-of-range distance, normalised to 0 … 1
urgency  = clamp(max(speed, 0.3 + 0.7 * excursion when out of range), 0, 1)

interval = (1.5 - 1.02 * urgency) / (0.85 + density * 0.55)   // seconds
semitone = sign(velocity) * ladder[clamp(round(|velocity| / 3 * 7), 1, 8)]
frequency = 220 * 2 ^ (semitone / 12)
```

Silence requires both:

```text
|smoothedVelocity| < 0.12 mg/dL/min
glucose within [targetLow + 2, targetHigh - 2]
```

The ladder is `[0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]` semitones above A3 — a little over two octaves of available material, with the trend using the first 19.

---

## Getting started

Requirements: **Node.js 20+** (or Bun) and a modern browser with the Web Audio API.

```bash
git clone https://github.com/ErdalBirinci/SokeriSynth.git
cd SokeriSynth
bun install        # or: npm install
bun run dev        # or: npm run dev
```

Open the printed URL (default: `http://127.0.0.1:5173/`).

Production build:

```bash
bun run build      # typecheck + Vite build into dist/
bun run preview    # serve the built output locally
```

The build uses `base: '/SokeriSynth/'` in production so it works as a GitHub Pages project site. Local development stays at the root.

> **Autoplay:** browsers require a gesture before audio can start. Press **Start sound** once; after that the engine runs until you stop it or close the tab.

---

## Using the monitor

1. **Open the monitor** from the landing page, or go to `#/monitor`.
2. **Pick a source.** The simulator is the default. For Nightscout, switch to the Nightscout tab, paste the URL and token, then choose **Save & connect**.
3. **Set a target range.** Defaults are 70–180 mg/dL, converted automatically to 3.9–10.0 mmol/L. Ranges are clamped to sane bounds (low 50–130, high 90–350 mg/dL) and low is always kept at least 10 mg/dL below high.
4. **Set the feel.** Trend smoothing trades responsiveness for calm. Pulse density changes how often notes are placed without changing the pitch mapping.
5. **Start the sound.** Choose a voice and a volume that disappears into the room. Silence while stable is expected.
6. **Watch the session log** for source changes, audio state and connection errors.

Keyboard: with focus on the page (not in an input), **Space** toggles the sound.

The monitor shows a **live** status pill while the source is producing readings, and a connection error with a diagnostic message when a Nightscout request fails.

### Units

The unit switch affects the reading, velocity, chart labels, target fields and manual entry. Values are always stored internally as mg/dL and converted at display time using **18.0182** (the molar mass of glucose), so switching units never changes the underlying data.

---

## Nightscout setup

SokeriSynth reads a single endpoint:

```text
GET {url}/api/v1/entries.json?count=72[&token=...]
```

It expects Nightscout's standard entries array (`sgv`, `date`), sorts ascending by date, keeps the last three hours, and computes velocity from those readings. It never writes, never fetches treatments or profiles, and never sends the token anywhere else.

**CORS:** the request is issued by your browser, so the Nightscout site must allow the app's origin. Many self-hosted and hosted Nightscout sites already answer with `Access-Control-Allow-Origin: *` for API routes; if yours does not, a small reverse proxy in front of Nightscout that adds the header is the least invasive fix.

**Tokens:** create a dedicated read-only access token for SokeriSynth and use that. Do not paste `API_SECRET` into a browser field; it is the key to your site.

**Privacy reminder:** the token is kept in `localStorage` in clear text. Do not use the monitor on a shared or public computer with a sensitive token.

---

## Privacy and security

- **No backend.** GitHub Pages serves static files. There is no server component in this repository.
- **No account.** No sign-up, no email, no user identifier.
- **No analytics.** No tracking scripts, no third-party pixels, no cookies.
- **Local settings.** Targets, units, voice, volume, density, smoothing, source choice and the Nightscout token live in `localStorage` under `sokerisynth.settings.v1`.
- **In-memory readings.** Readings are discarded on reload. Nothing is cached in the browser.
- **Direct requests.** Nightscout requests go from your browser to the URL you entered. The app's own origin never receives them.
- **Fonts.** Google Fonts are loaded from `fonts.googleapis.com`; the app works without them using system fallbacks. Self-host the fonts if you need a fully offline build.

---

## Accessibility

- Every control is a native button, input, select, slider or tab, reachable by keyboard.
- The page has a skip link, a single `h1`, labelled sections and visible focus rings.
- The reading is presented as text plus a trend chip, not colour alone. Range tags carry words ("In range", "Below range", "Above range").
- The pulse rail is decorative (`aria-hidden`); the urgency meter exposes `role="meter"` with a numeric value.
- `prefers-reduced-motion: reduce` disables the hero animations, halo and all transitions.
- The layout has no horizontal overflow down to 375 px and stacks the monitor into one column below 1000 px.
- Screen-reader behaviour is intentionally quiet: the large reading does not announce on every update. If you need periodic announcements, that is a good candidate for a contribution (see Roadmap).

<img src="docs/screenshots/06-mobile.png" alt="SokeriSynth landing page at 375 px wide" width="375">

---

## Limitations

SokeriSynth is honest about what a static browser app can and cannot do.

- **Not a medical device.** It is an experimental sonification tool, not a CGM, not a treatment, and not a substitute for your device's alarms. Keep every alarm your CGM and pump already provide, and never make a treatment decision from a musical tone.
- **Keep the tab open and visible.** Audio continues in a background tab on most browsers, but hidden tabs are throttled and the look-ahead scheduler can stop placing notes. There is no native or OS-level background service.
- **CGM latency is inherited.** A trend is only as fresh as the source. The simulator advances in accelerated time; Nightscout is polled at the interval you choose.
- **A single dictionary of readings.** There is no historical database, export or long-term storage.
- **Nightscout CORS is outside this project's control.** The error panel explains the failure rather than hiding it.
- **Sonification is a supplement.** It cannot detect sensor compression lows, missed readings or calibration problems. It only plays the numbers it is given.
- **No automated test suite yet.** Typechecking and the production build are the current automated gates; the sound engine is verified by playing it. See Roadmap.

---

## Deployment

The live site is built and published by GitHub Actions to GitHub Pages:

**https://erdalbirinci.github.io/SokeriSynth/**

The workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on every push to `main`:

1. Checkout, install Bun, `bun install --frozen-lockfile`.
2. `bun run build` (TypeScript check + Vite build).
3. Upload `dist/` as a Pages artifact.
4. Deploy with `actions/deploy-pages`.

To enable it on a fork:

1. Push the repository to GitHub.
2. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Push to `main`, or run the workflow manually.

The Vite base path is `/SokeriSynth/`. If you rename the repository, update `base` in [`vite.config.ts`](vite.config.ts) to match (or set it to `'/'` for a user site).

---

## Project structure

```text
SokeriSynth/
├── .github/workflows/deploy.yml   # GitHub Pages deployment
├── docs/screenshots/              # README images
├── public/
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── Icons.tsx
│   │   ├── landing/
│   │   │   ├── DemoPlayer.tsx     # guided 16 s listen
│   │   │   ├── Landing.tsx        # light editorial landing page
│   │   │   └── PitchLadder.tsx    # interactive note ladder
│   │   └── monitor/
│   │       ├── Monitor.tsx        # session shell, audio + wake lock
│   │       ├── ReadingPanel.tsx   # current value and trend stats
│   │       ├── SessionLog.tsx
│   │       ├── SonifyPanel.tsx    # voice, volume, density, pulse rail
│   │       ├── SourcePanel.tsx    # Nightscout / simulator / manual
│   │       ├── TargetsPanel.tsx   # units, range, smoothing
│   │       └── TrendChart.tsx     # hand-drawn SVG chart
│   ├── lib/
│   │   ├── audio/
│   │   │   ├── scale.ts           # pentatonic ladder, urgency, intervals
│   │   │   ├── sonifier.ts        # Web Audio engine and scheduler
│   │   │   └── voices.ts          # Hollow / Warm / Glass
│   │   ├── cgm/
│   │   │   ├── demo.ts            # scenario generator
│   │   │   ├── nightscout.ts      # read-only entries adapter
│   │   │   └── useMonitor.ts      # source orchestration and velocity
│   │   ├── glucose.ts             # units, trend arrows, time in range
│   │   ├── settings.ts            # persisted settings
│   │   └── wakeLock.ts            # best-effort Screen Wake Lock
│   ├── styles/
│   │   ├── tokens.css             # palette, type, spacing
│   │   ├── base.css
│   │   ├── landing.css
│   │   └── monitor.css
│   ├── App.tsx                    # hash router + persisted settings
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Scripts and checks

| Command | What it does |
| --- | --- |
| `bun run dev` | Vite dev server with HMR on `127.0.0.1` |
| `bun run build` | `tsc --noEmit` then `vite build` |
| `bun run typecheck` | TypeScript only |
| `bun run preview` | Serve the production build locally |

The production bundle is a static `dist/` directory: HTML, one CSS file, one JS file and the favicon. No server, no environment variables, no runtime configuration.

### Manual verification checklist

Because the project has no automated audio tests yet, a useful manual pass is:

- [ ] Landing page renders at 1440 px and 375 px with no horizontal scroll.
- [ ] "Hear a 16-second demo" plays: silence, a fall, a rise, silence.
- [ ] A pitch ladder row plays its note.
- [ ] The simulator's **Slow fall** produces a descending line and bass notes.
- [ ] **Steady** goes silent after the trend settles.
- [ ] **Low** and **High** add tension and keep sounding at a flat velocity.
- [ ] Switching to mmol/L converts the reading, chart labels, targets and manual input, and back again.
- [ ] Nightscout with a bad URL shows a diagnostic error instead of failing silently.
- [ ] Space toggles sound when focus is not in an input.
- [ ] Stopping the sound releases the wake lock and suspends the audio context.

---

## Roadmap

Ideas that fit the architecture, roughly in order of value:

1. **Move the scheduler into a Web Worker** so the pulse survives a hidden tab more gracefully (still best effort — browsers throttle workers too).
2. **Spotify-style session summary**: time in range, notes played, longest stable stretch, all local.
3. **More source adapters**: Dexcom Share, LibreLinkUp and a generic CSV import behind the same `{ t, g }` normalisation.
4. **A second voice layer** for long sessions: an optional slow ambient pad that follows the tonic without masking the trend.
5. **Accessible announcement mode** with a user-chosen cadence and plain-language trend summaries.
6. **Automated tests** for the scale/urgency math, the velocity estimator and the Nightscout parser, plus a deterministic scheduler test with an `OfflineAudioContext`.
7. **Self-hosted fonts and a fully offline build** for privacy-sensitive deployments.
8. **A native wrapper** (Tauri or Capacitor) for real background operation and OS-level audio session handling.

Contributions that respect the core idea — sound as information, silence as success — are welcome.

---

## Contributing

1. Fork the repository and create a branch.
2. Keep the project in English: UI copy, comments, commit messages and documentation.
3. Run `bun run typecheck` and `bun run build` before opening a pull request.
4. Describe the listening behaviour you changed, not just the code. For audio changes, include a short recording or exact parameters (voice, urgency, velocity).
5. Do not add analytics, trackers or a backend without discussing the privacy trade-off first.

---

## License and disclaimer

Released under the [MIT License](LICENSE). © 2026 Erdal Birinci.

**SokeriSynth is not a medical device.** It is an experimental sonification project for educational and personal use. It is not intended to diagnose, treat, cure or prevent any condition, and it must not replace the alarms, instructions or advice of your CGM, insulin pump or clinician. Use it at your own risk, keep your existing safety alarms enabled, and never make a treatment decision from a musical tone.
