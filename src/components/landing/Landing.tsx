import DemoPlayer from './DemoPlayer';
import PitchLadder from './PitchLadder';
import {
  ArrowRight,
  Focus,
  Github,
  Key,
  Link,
  Moon,
  Pulse,
  Shield,
  Sliders,
  WaveMark,
} from '../Icons';

interface LandingProps {
  onOpenMonitor: () => void;
}

const GITHUB_URL = 'https://github.com/ErdalBirinci/SokeriSynth';

const ladderHeights = [
  9, 12, 15, 18, 21, 25, 29, 33, 36, 39, 41, 43, 40, 34, 27, 20,
];

function DevicePreview() {
  return (
    <div className="device" aria-hidden>
      <div className="device-top">
        <span className="device-title">
          <WaveMark size={16} />
          SokeriSynth
        </span>
        <span className="device-status">
          <span className="live-dot" />
          listening
        </span>
      </div>

      <div className="device-reading">
        <div>
          <span className="device-value">112</span>
          <span className="device-unit">mg/dL</span>
        </div>
        <span className="device-trend">→ Steady</span>
      </div>

      <div className="device-chart">
        <svg viewBox="0 0 356 88" role="presentation">
          <defs>
            <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f6b58" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0f6b58" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="0" y="27" width="356" height="34" fill="#0f6b58" opacity="0.07" rx="3" />
          <line x1="0" y1="27" x2="356" y2="27" stroke="#0f6b58" strokeOpacity="0.25" strokeDasharray="3 4" />
          <line x1="0" y1="61" x2="356" y2="61" stroke="#0f6b58" strokeOpacity="0.25" strokeDasharray="3 4" />
          <path
            d="M0 65 C 18 65, 24 60, 36 58 C 52 55, 60 63, 74 57 C 88 51, 96 43, 110 45 C 124 47, 132 55, 146 50 C 162 45, 168 34, 184 36 C 200 38, 206 46, 220 44 C 236 41, 244 32, 260 34 C 276 36, 286 42, 300 36 C 316 30, 326 24, 344 26 L 344 88 L 0 88 Z"
            fill="url(#heroFill)"
          />
          <path
            d="M0 65 C 18 65, 24 60, 36 58 C 52 55, 60 63, 74 57 C 88 51, 96 43, 110 45 C 124 47, 132 55, 146 50 C 162 45, 168 34, 184 36 C 200 38, 206 46, 220 44 C 236 41, 244 32, 260 34 C 276 36, 286 42, 300 36 C 316 30, 326 24, 344 26"
            fill="none"
            stroke="#0f6b58"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="344" cy="26" r="6" fill="#0f6b58" opacity="0.14" />
          <circle cx="344" cy="26" r="3.2" fill="#fff" stroke="#0f6b58" strokeWidth="2" />
        </svg>
      </div>

      <div className="device-ladder">
        {ladderHeights.map((height, index) => (
          <span
            key={index}
            className={index === 11 ? 'on' : index === 12 ? 'hot' : undefined}
            style={{ ['--h' as string]: `${height}px` }}
          />
        ))}
      </div>
      <div className="device-scale">
        <span>bass</span>
        <span>silence</span>
        <span>treble</span>
      </div>

      <div className="device-wave">
        {Array.from({ length: 34 }, (_, index) => (
          <span
            key={index}
            style={{
              ['--h' as string]: `${6 + Math.abs(Math.sin(index * 1.63)) * 24}px`,
              ['--d' as string]: `${(index % 7) * 0.18}s`,
            }}
          />
        ))}
      </div>

      <div className="device-foot">
        <span>
          <strong>Silent</strong> while steady
        </span>
        <span className="mono">A3 · fifth</span>
      </div>
    </div>
  );
}

export default function Landing({ onOpenMonitor }: LandingProps) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="landing">
      <a className="skip-link" href="#landing-main">
        Skip to content
      </a>

      <header className="nav">
        <div className="shell nav-inner">
          <a
            className="brand"
            href="#/"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="brand-mark">
              <WaveMark size={21} />
            </span>
            <span className="brand-name">
              Sokeri<em>Synth</em>
            </span>
          </a>
          <nav className="nav-links" aria-label="Landing sections">
            <button type="button" onClick={() => scrollTo('how')}>
              How it works
            </button>
            <button type="button" onClick={() => scrollTo('sound')}>
              Sound design
            </button>
            <button type="button" onClick={() => scrollTo('sources')}>
              Data sources
            </button>
            <button type="button" onClick={() => scrollTo('faq')}>
              FAQ
            </button>
          </nav>
          <button type="button" className="nav-cta" onClick={onOpenMonitor}>
            Open monitor
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      <main id="landing-main">
        <section className="hero">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="dot" />
                Acoustic glucose monitor
              </p>
              <h1>
                Hear the trend.
                <em>Skip the alarm.</em>
              </h1>
              <p className="lede">
                SokeriSynth listens to your CGM and turns the glucose curve into a quiet musical
                line. Steady and in range, it goes silent. A slow fall sinks into the bass; a climb
                rises through the treble. You keep your eyes on the work and your ears on the
                trend.
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={onOpenMonitor}>
                  Open the monitor
                  <ArrowRight size={17} />
                </button>
                <DemoPlayer />
              </div>
              <ul className="hero-meta">
                <li>
                  <Shield size={14} /> No account, no cloud
                </li>
                <li>
                  <Pulse size={14} /> Synthesized in your browser
                </li>
                <li>
                  <Link size={14} /> Nightscout ready
                </li>
              </ul>
            </div>

            <div className="hero-visual">
              <DevicePreview />
              <div className="float-note" aria-hidden>
                <span className="fn-icon">
                  <WaveMark size={17} />
                </span>
                <div>
                  <small>Now sounding</small>
                  <strong>D3 · fifth · 147 Hz</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section section--tint" id="problem" style={{ scrollMarginTop: 84 }}>
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                The problem
              </p>
              <h2>
                Alerts are loud.
                <br />
                <em>Attention is limited.</em>
              </h2>
              <p className="section-lede">
                A continuous glucose monitor is a remarkable instrument. The way most of us consume
                it is not: a screen to check, a stream of identical high-pitched alarms, and a slow
                erosion of the signal that was supposed to protect us.
              </p>
            </div>

            <div className="problem-grid">
              <article className="p-card">
                <span className="p-index">01</span>
                <h3>Desensitisation</h3>
                <p>
                  An alert repeated twenty times a day stops being information. It becomes weather
                  you learn to ignore — exactly when you should not.
                </p>
              </article>
              <article className="p-card">
                <span className="p-index">02</span>
                <h3>The screen tax</h3>
                <p>
                  Checking a graph every few minutes costs more focus than the readings are worth.
                  The bill lands on the work you were trying to protect.
                </p>
              </article>
              <article className="p-card">
                <span className="p-index">03</span>
                <h3>The quiet drift</h3>
                <p>
                  The slow excursions are the easy ones to miss. They never cross a threshold until
                  they have already crossed your patience.
                </p>
              </article>
            </div>

            <blockquote className="pullquote">
              <p>
                SokeriSynth is not another thing that beeps. It is a continuous, quiet sense of
                direction — <em>a second channel for a number you already track.</em>
              </p>
              <span>Design principle · sound as information, not interruption</span>
            </blockquote>
          </div>
        </section>

        <section className="section" id="how" style={{ scrollMarginTop: 84 }}>
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                How it works
              </p>
              <h2>
                From sensor to sound, <em>in three steps.</em>
              </h2>
              <p className="section-lede">
                No models are trained on your data, and no readings leave the page. The signal path
                is short enough to explain in a sentence: read the trend, estimate the slope, pick a
                note.
              </p>
            </div>

            <div className="steps">
              <article className="step">
                <span className="step-num">01</span>
                <h3>Listen</h3>
                <p>
                  SokeriSynth polls your Nightscout site, drives the built-in simulator, or accepts
                  manual entries. It only ever reads — there is no write access and no server of
                  its own.
                </p>
                <span className="step-detail">GET /entries.json · 3 h</span>
              </article>
              <article className="step">
                <span className="step-num">02</span>
                <h3>Interpret</h3>
                <p>
                  A least-squares fit over the last twenty minutes estimates the rate of change. An
                  exponential smoother keeps the line from twitching at every sensor hiccup.
                </p>
                <span className="step-detail">velocity · mg/dL per min</span>
              </article>
              <article className="step">
                <span className="step-num">03</span>
                <h3>Sound</h3>
                <p>
                  Direction selects a note on one pentatonic ladder. Urgency sets the spacing of the
                  pulse. When you are steady and inside your range, the engine is silent.
                </p>
                <span className="step-detail">220 Hz tonic · 0.48–1.5 s</span>
              </article>
            </div>
          </div>
        </section>

        <section className="section section--tint" id="sound" style={{ scrollMarginTop: 84 }}>
          <div className="shell">
            <div className="sound-panel">
              <div>
                <p className="eyebrow">
                  <span className="dot" />
                  Sound design
                </p>
                <h2>
                  A scale with no wrong notes.
                  <br />
                  <em>And a silence that means good.</em>
                </h2>
                <p>
                  Every pitch comes from a single minor-pentatonic ladder, so even a fast swing
                  resolves musically. Register carries direction, spacing carries urgency, and the
                  absence of sound carries the best news of all.
                </p>
                <PitchLadder />
              </div>

              <div>
                <div className="map-title">
                  <span>Mapping</span>
                  <span>Decision</span>
                </div>
                <dl style={{ margin: 0 }}>
                  <div className="map-row">
                    <dt>Direction</dt>
                    <dd>Falls descend the ladder, rises climb it</dd>
                  </div>
                  <div className="map-row">
                    <dt>Rate of change</dt>
                    <dd>Distance from the tonic, up to 19 semitones</dd>
                  </div>
                  <div className="map-row">
                    <dt>Urgency</dt>
                    <dd>Base spacing 1.5 s to 0.48 s, scaled by density</dd>
                  </div>
                  <div className="map-row">
                    <dt>Out of range</dt>
                    <dd>A close, slightly detuned interval for tension</dd>
                  </div>
                  <div className="map-row">
                    <dt>Steady, in range</dt>
                    <dd>Silence — no note is scheduled at all</dd>
                  </div>
                  <div className="map-row">
                    <dt>Timbre</dt>
                    <dd>Additive partials, shared low-pass, generated reverb</dd>
                  </div>
                </dl>
                <div className="sound-foot">
                  <WaveMark size={16} />
                  No samples and no playlists. Every note is generated live by the Web Audio API.
                </div>
                <div className="signal-path" aria-label="Signal path">
                  <span>entries</span>
                  <i aria-hidden>→</i>
                  <span>slope</span>
                  <i aria-hidden>→</i>
                  <span>ladder</span>
                  <i aria-hidden>→</i>
                  <span>oscillator</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="features">
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                Built for the desk, not the app store
              </p>
              <h2>
                Small surface.
                <em> Considered details.</em>
              </h2>
            </div>

            <div className="feature-grid">
              <article className="feature">
                <span className="f-icon">
                  <Shield size={19} />
                </span>
                <h3>Local by default</h3>
                <p>
                  Settings and tokens stay in your browser&apos;s storage. There is no backend, no
                  account, and no analytics SDK in this project.
                </p>
              </article>
              <article className="feature">
                <span className="f-icon">
                  <Link size={19} />
                </span>
                <h3>Nightscout native</h3>
                <p>
                  Point it at your site and it reads the last three hours. Works with any CGM that
                  Nightscout already accepts.
                </p>
              </article>
              <article className="feature">
                <span className="f-icon">
                  <Sliders size={19} />
                </span>
                <h3>Three synth voices</h3>
                <p>
                  Hollow, Warm and Glass. Match the timbre to your room, your speakers or a pair of
                  open headphones.
                </p>
              </article>
              <article className="feature">
                <span className="f-icon">
                  <Moon size={19} />
                </span>
                <h3>Silence as a signal</h3>
                <p>
                  No sound means steady and in range. The absence of sound is the design, not a
                  failure state to troubleshoot.
                </p>
              </article>
              <article className="feature">
                <span className="f-icon">
                  <Focus size={19} />
                </span>
                <h3>Keeps the screen awake</h3>
                <p>
                  While the monitor plays, it requests a Screen Wake Lock so a desk phone does not
                  doze off in the middle of a session.
                </p>
              </article>
              <article className="feature">
                <span className="f-icon">
                  <Key size={19} />
                </span>
                <h3>Keyboard and motion aware</h3>
                <p>
                  Press Space to toggle sound. Every control is reachable, and all motion respects
                  your reduced-motion setting.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section section--tint" id="sources" style={{ scrollMarginTop: 84 }}>
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                Data sources
              </p>
              <h2>
                Bring your own feed. <em>Or borrow ours.</em>
              </h2>
              <p className="section-lede">
                The monitor is a viewer, not a platform. It reads what you already have, keeps the
                last three hours in memory, and discards everything when you close the tab.
              </p>
            </div>

            <div className="source-grid">
              <article className="source-card source-card--featured">
                <span className="tag tag--brand">
                  <Link size={12} /> Read-only
                </span>
                <h3>Nightscout</h3>
                <p>
                  Paste your site URL and an access token. SokeriSynth reads the official entries
                  endpoint — nothing is written back.
                </p>
                <code>https://your-site.nightscout.cloud</code>
                <span className="source-foot">
                  Your Nightscout must allow this origin in its CORS settings.
                </span>
              </article>
              <article className="source-card">
                <span className="tag">Offline</span>
                <h3>Simulator</h3>
                <p>
                  Six scripted scenarios — steady, slow fall, slow rise, rollercoaster, low and high
                  — generate a plausible three-hour history so you can learn the sound.
                </p>
                <div style={{ marginTop: 16 }}>
                  <span className="tag tag--brand">No account</span>
                </div>
                <span className="source-foot">The default. Nothing leaves the page.</span>
              </article>
              <article className="source-card">
                <span className="tag">Testing</span>
                <h3>Manual entries</h3>
                <p>
                  Type a value and add it to the chart. Useful for hearing how a single reading and
                  its trend are voiced.
                </p>
                <div style={{ marginTop: 16 }}>
                  <span className="tag tag--amber">Not for treatment</span>
                </div>
                <span className="source-foot">No automatic polling, no history import.</span>
              </article>
            </div>
          </div>
        </section>

        <section className="section" id="start">
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                Quick start
              </p>
              <h2>
                Running in <em>about a minute.</em>
              </h2>
            </div>

            <div className="quick-grid">
              <article className="quick-step">
                <span className="quick-num">1</span>
                <h3>Open the monitor</h3>
                <p>
                  Nothing to install. The whole app is a static build that runs in the browser, and
                  the source is on GitHub.
                </p>
                <span className="inline-code">#/monitor</span>
              </article>
              <article className="quick-step">
                <span className="quick-num">2</span>
                <h3>Pick a source</h3>
                <p>
                  Leave the simulator on to explore, or paste your Nightscout URL and access token
                  under Data source.
                </p>
                <span className="inline-code">Simulator · Nightscout · Manual</span>
              </article>
              <article className="quick-step">
                <span className="quick-num">3</span>
                <h3>Start the sound</h3>
                <p>
                  Browsers require one gesture before audio can play. Press Start sound, then set a
                  volume that disappears into the room.
                </p>
                <span className="inline-code">Space to toggle</span>
              </article>
            </div>
          </div>
        </section>

        <section className="section section--tint" id="faq" style={{ scrollMarginTop: 84 }}>
          <div className="shell">
            <div className="section-head section-head--center">
              <p className="eyebrow eyebrow--muted">
                <span className="dot" />
                Questions
              </p>
              <h2>
                The honest <em>fine print.</em>
              </h2>
            </div>

            <div className="faq-list">
              <details className="faq-item">
                <summary>Is SokeriSynth a medical device?</summary>
                <p>
                  No. It is an experimental sonification tool: not a CGM, not a treatment, and not a
                  substitute for your device&apos;s alerts. Keep every alarm your CGM and pump
                  already provide, and never make a treatment decision from a musical tone.
                </p>
              </details>
              <details className="faq-item">
                <summary>Will it replace my CGM alarms?</summary>
                <p>
                  It should not. SokeriSynth is a complementary channel for the trend you are
                  already watching — quieter, slower and continuous. Its whole point is to reduce
                  the number of alarms that demand a reaction, not to remove the ones that exist for
                  safety.
                </p>
              </details>
              <details className="faq-item">
                <summary>Does it work in the background?</summary>
                <p>
                  This is a browser tool, so keep the tab open and visible. Audio itself continues
                  when a tab is in the background on most browsers, but hidden tabs are throttled
                  and the look-ahead scheduler can stop placing notes. There is no native or
                  OS-level background service.
                </p>
              </details>
              <details className="faq-item">
                <summary>Where do my readings go?</summary>
                <p>
                  Nowhere. Nightscout requests go directly from your browser to the URL you enter.
                  The access token is kept in <code>localStorage</code> on this device. Readings live
                  in memory only and are discarded when the page closes. There is no server
                  component in this project.
                </p>
              </details>
              <details className="faq-item">
                <summary>Which sensors and CGMs work?</summary>
                <p>
                  Anything Nightscout already ingests — Dexcom, Libre, Medtronic, Eversense, xDrip+
                  uploads and similar. SokeriSynth only reads the entries endpoint; if Nightscout
                  has it, the monitor can play it.
                </p>
              </details>
              <details className="faq-item">
                <summary>Why did it stop making sound?</summary>
                <p>
                  Probably because nothing needs your attention. Silence is the steady, in-range
                  state. If you expect a trend and hear nothing, check that the source is live, the
                  audio is unmuted, and the tab is still visible.
                </p>
              </details>
              <details className="faq-item">
                <summary>How loud should it be?</summary>
                <p>
                  Quiet enough that you forget it is there until it changes. Start around
                  30&ndash;40% on speakers, or lower on headphones. The master chain is gentle, but
                  long sessions deserve a comfortable level.
                </p>
              </details>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="shell">
            <div className="cta-band">
              <div>
                <h2>
                  Put your ears <em>on the trend.</em>
                </h2>
                <p>Open the monitor, press play, and let the graph go quiet for a while.</p>
              </div>
              <div className="cta-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={onOpenMonitor}>
                  Open the monitor
                  <ArrowRight size={17} />
                </button>
                <a className="btn btn-ghost btn-lg" href={GITHUB_URL} target="_blank" rel="noreferrer">
                  <Github size={17} />
                  Source
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="shell">
          <div className="footer-top">
            <div className="footer-brand">
              <a className="brand" href="#/" onClick={(event) => event.preventDefault()}>
                <span className="brand-mark">
                  <WaveMark size={21} />
                </span>
                <span className="brand-name">
                  Sokeri<em>Synth</em>
                </span>
              </a>
              <p>
                An acoustic monitor for glucose trends. Built with the Web Audio API, no backend,
                and a deliberate amount of silence.
              </p>
            </div>
            <div className="footer-links">
              <div className="footer-col">
                <h4>Explore</h4>
                <ul>
                  <li>
                    <button type="button" onClick={() => scrollTo('how')}>
                      How it works
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollTo('sound')}>
                      Sound design
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollTo('sources')}>
                      Data sources
                    </button>
                  </li>
                </ul>
              </div>
              <div className="footer-col">
                <h4>Project</h4>
                <ul>
                  <li>
                    <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                      GitHub repository
                    </a>
                  </li>
                  <li>
                    <button type="button" onClick={onOpenMonitor}>
                      Open the monitor
                    </button>
                  </li>
                  <li>
                    <a href={`${GITHUB_URL}#readme`} target="_blank" rel="noreferrer">
                      Documentation
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <p className="footer-disclaimer">
            <strong>Not a medical device.</strong> SokeriSynth is an experimental sonification
            project for educational and personal use. It is not intended to diagnose, treat, cure or
            prevent any condition, and it must not replace the alarms or instructions of your CGM,
            pump or clinician.
          </p>

          <div className="footer-bottom">
            <span>
              © 2026 SokeriSynth · MIT licensed ·{' '}
              <a href="https://erdalbirinci.github.io/SokeriLabs/">Sokeri Labs</a> ·{' '}
              <a href="https://erdalbirinci.github.io/SokeriLabs/privacy.html">Privacy</a>
            </span>
            <span className="mono">Web Audio API · React · Static build</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
