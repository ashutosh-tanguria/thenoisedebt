import { maps, getMission } from '../../../packages/content/src/catalog.ts'
import type { Role } from '../../../packages/shared/src/round.ts'

const venueGuideCards = maps.map(map => {
  const m = getMission(map.id)
  return `<article class="venue-guide-card">
    <div class="venue-guide-head"><strong>${map.name}</strong><span>${m.title}</span></div>
    <p>${m.story}</p>
    <p class="venue-guide-mech"><b>${m.mechanicTitle}:</b> ${m.mechanicSummary}</p>
  </article>`
}).join('')

export const page = `
<div id="world" class="world" aria-hidden="true"></div>
<div class="title-art" aria-hidden="true"></div>
<div class="title-ambient" aria-hidden="true"></div>
<div class="lens" aria-hidden="true"></div>
<section id="title" class="title-screen" aria-label="Main menu">
  <header class="masthead">
    <span class="wordmark"><i class="mark" aria-hidden="true"></i> QUIETUS <b>& CO.</b></span>
    <span class="edition">AFTER-HOURS DIVISION</span>
  </header>
  <div class="title-body">
    <p class="title-kicker"><i></i> MULTIPLAYER SOUND-DRIVEN PARTY GAME · 2–8 PLAYERS</p>
    <h1>NOISE<br><em>DEBT<span>.</span></em></h1>
    <p class="tagline">Sneak. Make noise. Escape the chaos.</p>
    <p class="pitch">Complete tasks with your voice (or buttons) and escape before the Collector catches you.<br class="wide-break"> Slip on spills, toss distractions, pass your noise alerts, and outplay your friends!</p>
    <div class="title-actions">
      <button id="online" class="primary">PLAY WITH FRIENDS <b aria-hidden="true">↗</b></button>
      <button id="play" class="secondary">PLAY SOLO</button>
      <button id="tutorial-btn" class="secondary tutorial-cta">2-MIN TUTORIAL</button>
      <button id="practice" class="text-button">Quick Drill</button>
    </div>
    <div class="title-mic-row">
      <button id="title-microphone" class="mic-pill-btn"><i class="mic-pill-dot" aria-hidden="true"></i><span id="title-mic-label">Set up microphone</span></button>
      <span id="title-mic-hint" class="title-mic-hint">Speak naturally · no push-to-talk · Button Mode always ready</span>
    </div>
    <aside id="onboarding-strip" class="onboarding-strip" aria-label="First-time tutorial invitation" hidden>
      <div><strong>New to NOISE DEBT?</strong><span>Learn Debtors, Collectors, bills, sonar, and escape in a 2-minute playable tutorial.</span></div>
      <div class="onboarding-actions"><button id="onboarding-start" class="primary">Start tutorial</button><button id="onboarding-skip" class="text-button">Skip</button></div>
    </aside>
  </div>
  <aside class="venue"><span>SIX PLAYABLE VENUES</span><strong>Midnight Library</strong><i></i></aside>
  <footer class="menu-footer"><span>MIDNIGHT LIBRARY · 2–8 PLAYERS</span><div><button data-panel="help">How to play</button><button data-panel="settings">Settings</button><button data-panel="privacy">Privacy &amp; credits</button></div></footer>
</section>
<section id="hud" class="hud" aria-label="Game controls" hidden>
  <header class="match-head">
    <div class="role"><span class="role-icon" aria-hidden="true"></span><div><span class="micro">YOU ARE THE</span><strong id="role">DEBTOR</strong><small id="mode">SOLO · CLASSIC ESCAPE</small><span id="net-badge" class="net-badge" hidden></span></div></div>
    <div class="clock"><div id="phase" class="micro">HIDE START</div><strong id="time">0:10</strong><div id="objectives" class="objectives" aria-label="Objectives"></div></div>
    <div class="match-right">
      <button id="pause" class="icon-button" aria-label="Pause game"><span aria-hidden="true"></span></button>
      <div class="tactical-cluster">
        <span id="radar-mount" role="img" aria-label="Acoustic radar"></span>
        <aside id="mic-hud" class="mic-hud" aria-label="Live acoustic input meter">
          <div class="input-label"><span class="mic-head-left"><i id="mic-live-dot" class="mic-live-dot" aria-hidden="true"></i><span id="input-status">BUTTON MODE</span></span><span id="mic-band" class="mic-band">SILENT</span></div>
          <div class="mic-bar-wrap">
            <span class="mic-end">QUIET</span>
            <div class="noise-meter"><i id="input-fill"></i><em id="input-peak" aria-hidden="true"></em><b aria-hidden="true"></b></div>
            <span class="mic-end">LOUD</span>
          </div>
          <div class="mic-telemetry"><span>LEVEL: <strong id="input-reading">0%</strong></span><span id="input-dbfs">-∞ dBFS</span></div>
          <div id="radar-sonar-bar" class="radar-sonar-bar" hidden><span>SONAR</span><strong id="radar-sonar-state">READY</strong></div>
          <div id="active-mic" class="active-mic" hidden><button id="stop-game-mic">● Live mic · stop</button></div>
        </aside>
      </div>
    </div>
  </header>
  <div id="intro" class="intro" hidden>
    <span class="micro" id="intro-eyebrow">ROLE ASSIGNMENT</span>
    <canvas id="intro-art" width="128" height="118" aria-hidden="true"></canvas>
    <strong id="intro-role"></strong>
    <p id="intro-mission" class="intro-mission"></p>
    <span id="intro-goal"></span>
    <p id="intro-mechanic" class="intro-mechanic"></p>
  </div>
  <div id="role-task" class="role-task">
    <div class="task-head-row">
      <span class="micro" id="mission-name">OBJECTIVE</span>
      <button id="open-briefing" class="task-briefing-btn" type="button" aria-label="Mission briefing">Mission <kbd>M</kbd></button>
    </div>
    <strong></strong>
    <span></span>
    <ul id="mission-checklist" class="mission-checklist" aria-label="Mission objectives"></ul>
    <p id="mission-mechanic" class="mission-mechanic" hidden></p>
  </div>
  <aside id="tutorial-card" class="tutorial-card" aria-label="Interactive tutorial" hidden>
    <div class="tutorial-head">
      <span id="tutorial-act" class="micro">ACT 1 · DEBTOR BASICS</span>
      <span id="tutorial-progress" class="tutorial-progress">STEP 1 OF 9</span>
    </div>
    <div class="tutorial-bar"><i id="tutorial-fill"></i></div>
    <strong id="tutorial-title"></strong>
    <p id="tutorial-instruction"></p>
    <p id="tutorial-why" class="tutorial-why"></p>
    <p id="tutorial-toast" class="tutorial-toast" hidden role="status"></p>
    <div class="tutorial-actions">
      <button id="tutorial-next" class="secondary" type="button">Skip step ›</button>
      <button id="tutorial-help" class="text-button" type="button">How to play</button>
      <button id="tutorial-exit" class="text-button" type="button">Skip tutorial</button>
    </div>
  </aside>
  <div id="game-notice" class="game-notice" hidden role="status"></div>
  <div id="room-connection" class="room-connection" role="status" hidden></div>
  <div class="control-left">
    <div id="joystick" class="joystick" aria-label="Touch movement"><i></i></div>
    <div class="key-guide"><span><kbd>W A S D</kbd> Move</span><span id="desktop-noise"><kbd>Q</kbd> Noise</span><span id="desktop-action"><kbd>SPACE</kbd> <b id="action-key">Charge</b></span><span><kbd>C</kbd> Dash</span><span><kbd>F</kbd> Ability</span><span><kbd>T</kbd> Emote</span><span id="desktop-whisper"><kbd>SHIFT</kbd> Whisper</span></div>
  </div>
  <div class="hud-meter">
    <div id="interaction" class="interaction" hidden></div>
    <aside id="instrument" class="instrument" aria-label="Personal game status">
      <div class="instrument-head"><span id="instrument-label"></span><span id="instrument-value"></span></div>
      <div class="debt-track"><i id="debt-fill"></i></div>
      <div class="instrument-foot"><span id="instrument-caption"></span><span id="tokens"></span></div>
    </aside>
  </div>
  <p id="venue-status" class="venue-status" hidden></p>
  <div class="control-right">
    <div class="ability-bar" aria-label="Party abilities">
      <button id="dash-btn" class="ability-pill" type="button">Dash <kbd>C</kbd></button>
      <button id="ability-btn" class="ability-pill" type="button">Distract <kbd>F</kbd></button>
      <button id="emote-btn" class="ability-pill emote-pill" type="button" title="Cycle party emote (T)">Emote <kbd>T</kbd></button>
    </div>
    <button id="pass" class="pass" hidden>PASS <kbd>E</kbd></button>
    <div class="touch-actions"><button id="whisper" aria-pressed="false">Whisper</button><button id="noise" aria-pressed="false">Noise</button><button id="action">Charge</button></div>
  </div>
</section>
<dialog id="briefing" class="panel briefing-panel" aria-labelledby="briefing-title">
  <button class="close" data-close aria-label="Close mission briefing">×</button>
  <p id="briefing-venue" class="micro eyebrow">MISSION BRIEFING</p>
  <h2 id="briefing-title">Overdue After Closing</h2>
  <p id="briefing-story"></p>
  <div class="briefing-grid">
    <section class="briefing-card" id="briefing-debtor-card">
      <h3>Debtors' Mission</h3>
      <p id="briefing-debtor-goal"></p>
      <ol id="briefing-debtor-steps"></ol>
    </section>
    <section class="briefing-card" id="briefing-collector-card">
      <h3>Collector's Mission</h3>
      <p id="briefing-collector-goal"></p>
      <ol id="briefing-collector-steps"></ol>
    </section>
  </div>
  <section class="briefing-mechanic-box">
    <h3 id="briefing-mechanic-title"></h3>
    <p id="briefing-mechanic-body"></p>
    <p id="briefing-tip" class="briefing-tip"></p>
  </section>
  <section class="briefing-win-box">
    <div><strong>Debtors Win:</strong> <span id="briefing-win-debtor"></span></div>
    <div><strong>Collector Wins:</strong> <span id="briefing-win-collector"></span></div>
  </section>
  <div class="setting-actions"><button class="primary" data-close>Back to match</button><button class="secondary" id="briefing-help" type="button">Full How to Play guide</button></div>
</dialog>
<dialog id="tutorial-done" class="panel tutorial-done" aria-labelledby="tutorial-done-title">
  <button class="close" data-close aria-label="Close tutorial summary">×</button>
  <p class="micro eyebrow">ORIENTATION COMPLETE</p>
  <h2 id="tutorial-done-title">You're ready for the night shift.</h2>
  <p>You practiced charging machines with noise, passing delayed bills, whispering, escaping, placing Ghost decoys, sweeping with Collector sonar, and tagging in the dark.</p>
  <div class="tutorial-done-summary">
    <div><strong>As Debtor</strong><span>Charge machines → Pass bills → Power the exit &amp; escape.</span></div>
    <div><strong>As Collector</strong><span>Speak/Q for sonar → Track echoes &amp; red bills → Tag close.</span></div>
    <div><strong>As Ghost</strong><span>Plant decoys behind cover to pull the Collector off trail.</span></div>
  </div>
  <div class="setting-actions">
    <button id="tutorial-to-rooms" class="primary" type="button">Play Multiplayer (Private Rooms) ↗</button>
    <button id="tutorial-to-solo" class="secondary" type="button">Play Solo Match</button>
    <button id="tutorial-replay" class="secondary" type="button">Replay Tutorial</button>
    <button id="tutorial-home" class="text-button" type="button">Return to title</button>
  </div>
</dialog>
<dialog id="private-room" class="panel private-room" aria-labelledby="room-title">
  <button id="room-close" class="close" aria-label="Close private rooms">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO. · 2–8 PLAYERS</p>
  <h2 id="room-title">Private rooms</h2>
  <form id="room-entry">
    <p class="room-intro">Play live multiplayer with 2–8 friends using a 6-character code or invite link—no account needed. One player is assigned Collector each round and roles rotate fairly.</p>
    <div class="room-profile-bar">
      <canvas id="room-self-preview" width="64" height="68" aria-hidden="true"></canvas>
      <div class="room-profile-inputs">
        <label>Player name<input id="room-name" maxlength="24" required autocomplete="off" placeholder="Enter your name"></label>
        <label><span id="room-avatar-label">Avatar</span><select id="room-avatar" aria-labelledby="room-avatar-label"></select></label>
      </div>
    </div>
    <div class="room-paths">
      <section class="room-path-card">
        <h3>Host a new room</h3>
        <p>Create a private lobby, pick a map &amp; mode, and invite 1–7 friends with a link or code.</p>
        <button class="primary" id="room-create" type="button">Create room</button>
      </section>
      <section class="room-path-card">
        <h3>Join a friend's room</h3>
        <p>Have a 6-character room code from the host? Enter it below to join their lobby.</p>
        <div class="room-join-row">
          <label>Room code<input id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. K7M2XP"></label>
          <button class="secondary" id="room-join" type="submit">Join room</button>
        </div>
      </section>
    </div>
  </form>
  <p id="challenge-note" hidden></p>
  <section id="room-lobby" hidden aria-label="Room lobby">
    <ol id="room-steps" class="room-steps" aria-label="Multiplayer lobby progress">
      <li data-rstep="invite">1. Invite friends</li>
      <li data-rstep="config">2. Pick map &amp; mode</li>
      <li data-rstep="ready">3. Everyone Ready</li>
      <li data-rstep="start">4. Start match</li>
    </ol>
    <div class="room-ticket">
      <div>
        <span class="micro">ROOM CODE</span>
        <strong id="invite-code"></strong>
      </div>
      <div class="room-ticket-actions">
        <button id="room-copy-code" class="secondary" type="button">Copy code</button>
        <button id="room-copy" class="secondary" type="button">Copy invite link</button>
        <button id="room-share" class="secondary" type="button" hidden>Share invite</button>
        <a id="room-link" target="_blank" rel="noopener noreferrer">Open invite</a>
      </div>
    </div>
    <div class="room-roster-head">
      <span id="room-count-badge" class="room-count-badge">1 / 8 PLAYERS · 0 READY</span>
      <span id="room-net-pill" class="room-net-pill">Connected</span>
    </div>
    <ul id="room-roster" class="room-roster" aria-label="Players"></ul>
    <p class="room-role-note">Roles assign automatically when the match starts (1 Collector + remaining Debtors) and rotate fairly across rounds.</p>
    <div id="room-rules" class="room-fields">
      <label><span id="room-map-label">Map</span><select id="room-map" aria-labelledby="room-map-label"></select></label>
      <label><span id="room-mode-label">Mode</span><select id="room-mode" aria-labelledby="room-mode-label"><option value="classic">Classic Escape</option><option value="hide">Pure Hide &amp; Seek</option></select></label>
      <label><span id="room-series-label">Match</span><select id="room-series" aria-labelledby="room-series-label"><option value="standard">3 rounds</option><option value="single">1 round</option><option value="rotation">Full role rotation</option></select></label>
      <label><span id="room-duration-label">Round Length</span><select id="room-duration" aria-labelledby="room-duration-label"><option value="short">Quick (90s)</option><option value="standard" selected>Standard (2.5m)</option><option value="long">Long (3.5m)</option></select></label>
    </div>
    <div class="map-preview">
      <canvas id="room-preview" width="300" height="130" role="img"></canvas>
      <div>
        <strong id="room-mission-title" class="preview-mission-title"></strong>
        <p id="room-map-note"></p>
        <small id="room-mission-mechanic" class="preview-mechanic"></small>
      </div>
    </div>
    <div class="room-toggles"><label><input type="checkbox" id="room-lock"> Lock room</label><label><input type="checkbox" id="room-transfer" checked> Allow bill passes</label> <label><input type="checkbox" id="streamer-mode"> Streamer view · hide aliases and invite</label> <button id="challenge-copy" class="text-button" type="button">Copy challenge link</button></div>
    <div class="setting-actions"><button id="room-ready" class="secondary" type="button">Ready</button><button id="room-start" class="primary" type="button">Start match</button><button id="room-rematch" class="primary" type="button" hidden>Open rematch lobby</button><button id="room-leave" class="text-button" type="button">Leave room</button></div>
  </section>
  <p id="room-status" role="status"></p>
  <div class="room-footer-links">
    <button id="room-settings" class="text-button" data-panel="settings" type="button">Input and accessibility settings</button>
    <button id="room-help" class="text-button" data-panel="help" type="button">How to play</button>
  </div>
</dialog>
<dialog id="selection" class="panel selection" aria-labelledby="selection-title">
  <button class="close" data-close aria-label="Close">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO.</p>
  <h2 id="selection-title">Work the night shift.</h2>
  <p id="selection-copy">One Collector. Two Debtors. Practice offline with marked bots.</p>
  <fieldset><legend>Rule set</legend>
    <label><input type="radio" name="mode" value="classic" checked><strong>Classic Escape</strong><span>Charge the machines. Power the exit.</span></label>
    <label><input type="radio" name="mode" value="hide"><strong>Pure Hide &amp; Seek</strong><span>Survive until closing.</span></label>
  </fieldset>
  <fieldset class="role-choice"><legend>Your role</legend>
    <label><input type="radio" name="role" value="debtor" checked><canvas id="debtor-card" width="150" height="118" aria-hidden="true"></canvas><strong>Debtor</strong><span>Hide, charge by voice &amp; pass bills.</span></label>
    <label><input type="radio" name="role" value="collector"><canvas id="collector-card" width="150" height="118" aria-hidden="true"></canvas><strong>Collector</strong><span><b id="collector-name">The Librarian</b> · Sweep and tag.</span></label>
  </fieldset>
  <section id="solo-venue">
    <div class="cast-header">
      <label class="setting-range">Debtor <select id="solo-avatar"></select></label>
      <p id="solo-avatar-job" class="cast-job"></p>
    </div>
    <div class="cast-gallery"><p class="cast-gallery-title">Meet the Debtors</p><div id="cast-gallery"></div></div>
    <div class="cast-gallery collector-gallery"><p class="cast-gallery-title">Venue Collectors</p><div id="collector-gallery"></div></div>
    <label class="setting-range">Map <select id="solo-map"></select></label>
    <label class="setting-range">Round length <select id="solo-duration"><option value="short">Quick (90s)</option><option value="standard" selected>Standard (2.5m)</option><option value="long">Long (3.5m)</option></select></label>
    <div class="map-preview">
      <canvas id="solo-preview" width="300" height="130" role="img"></canvas>
      <div>
        <strong id="solo-mission-title" class="preview-mission-title"></strong>
        <p id="solo-map-note"></p>
        <small id="solo-mission-mechanic" class="preview-mechanic"></small>
      </div>
    </div>
  </section>
  <div class="selection-footer">
    <button id="start" class="primary">START ROUND <b aria-hidden="true">↗</b></button>
    <button id="selection-mic" type="button" class="text-button">Microphone setup</button>
  </div>
</dialog>
<dialog id="help" class="panel settings help-panel" aria-labelledby="help-title">
  <button class="close" data-close aria-label="Close how to play">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO. · FIELD MANUAL</p><h2 id="help-title">How to play</h2>
  <section class="help-hero">
    <h3>What is NOISE DEBT?</h3>
    <p><strong>NOISE DEBT</strong> is a 2–8 player top-down hide-and-seek game where <strong>sound is both your power source and your biggest risk</strong>. One player is the <strong>Collector</strong> hunting in near-darkness with sonar; everyone else is a <strong>Debtor</strong> trying to power machines and escape before closing.</p>
    <div class="help-loop">
      <div><b>1. Make Noise</b><span>Speak (or hold Q) to charge machines or fire sonar.</span></div>
      <div><b>2. Accrue Debt</b><span>Noise opens a 12s Pending Noise Debt timer on Debtors.</span></div>
      <div><b>3. Pass or Get Billed</b><span>Pass your bill to a nearby Debtor (E), or a red BILL ring exposes your area!</span></div>
    </div>
  </section>
  <section>
    <h3>Roles &amp; How to Win</h3>
    <div class="help-roles">
      <div class="help-role-card debtor">
        <strong>Debtors</strong>
        <p><strong>Classic Escape:</strong> Follow golden waypoints to each machine, make noise to charge all of them (2 machines in 2–4p rooms, 3 in 5–8p rooms), then power the unlocked Exit and step through to win.</p>
        <p><strong>Pure Hide &amp; Seek:</strong> No machines—stay hidden and survive until the match clock reaches 0:00.</p>
        <p><strong>Controls:</strong> Move with <code>WASD</code>/Arrows. In <strong>Microphone Mode</strong>, just speak near a machine or exit to charge automatically. In <strong>Button Mode</strong>, hold <code>Q + SPACE</code>. Hold <code>SHIFT</code> to Whisper quietly. Press <code>E</code> near a teammate to pass your pending bill.</p>
      </div>
      <div class="help-role-card collector">
        <strong>Collector</strong>
        <p><strong>Goal:</strong> Tag every Debtor before anyone escapes—or hold them off until time expires.</p>
        <p><strong>Darkness &amp; Sonar:</strong> You only see a small circle around yourself. Speak naturally (or press <code>Q</code>) to fire a <strong>Sonar Sweep</strong> that reveals walls and freezes a teal <strong>ECHO</strong> where a Debtor was standing.</p>
        <p><strong>Tagging:</strong> Follow echoes, yellow sound blips, and global red <strong>BILL</strong> rings. Get close with line of sight and press <code>SPACE</code> to tag.</p>
      </div>
      <div class="help-role-card ghost">
        <strong>Ghosts</strong>
        <p>After being tagged, you become a Ghost with <strong>2 Decoy charges</strong>. Move behind cover and press <code>SPACE</code> (Decoy) to drop a false sound blip on the Collector’s radar and help surviving teammates escape.</p>
      </div>
    </div>
  </section>
  <section>
    <h3>Radar &amp; Signal Legend</h3>
    <div class="signal-legend">
      <span><i class="sig-dot echo"></i><b>ECHO</b> Frozen spot where sonar hit a Debtor</span>
      <span><i class="sig-dot ambient"></i><b>SOUND</b> Nearby loud noise or Squeaker Pad blip</span>
      <span><i class="sig-dot bill"></i><b>BILL</b> Global ring when Noise Debt timer expires</span>
      <span><i class="sig-dot exit"></i><b>EXIT</b> Exit door being powered open</span>
      <span><i class="sig-dot decoy"></i><b>DECOY</b> False noise placed by a Ghost</span>
      <span><i class="sig-dot sweep"></i><b>SWEEP</b> Direction of Collector’s sonar origin</span>
    </div>
  </section>
  <section>
    <h3>Microphone Mode &amp; Strict Privacy</h3>
    <p>In <strong>Microphone Mode</strong>, speak naturally—no push-to-talk, no <code>Q</code> key, and no Charge button needed. Only a locally calculated loudness number is measured on your device; <strong>zero speech recognition, zero voice classification, zero recording, and zero raw audio ever leaves your browser</strong>. Switch to <strong>Button Mode</strong> anytime in Settings.</p>
  </section>
  <section>
    <h3>Six Venues &amp; Map Mechanics</h3>
    <div class="venue-guide-grid">${venueGuideCards}</div>
  </section>
  <div class="setting-actions help-footer-actions">
    <button id="help-start-tutorial" class="primary" type="button">Play Interactive Tutorial ↗</button>
    <button class="secondary" data-close type="button">Close guide</button>
  </div>
</dialog>
<dialog id="settings" class="panel settings" aria-labelledby="settings-title">
  <button class="close" data-close aria-label="Close settings">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO.</p><h2 id="settings-title">Settings</h2>
  <section class="mic-setup-section"><h3>Microphone setup &amp; noise input</h3>
  <p>Speak naturally during play — no push-to-talk, no Q key, and no Charge key in Microphone Mode. Only a derived loudness number is used; audio is never recorded, transcribed, or sent to servers.</p>
  <ol id="mic-steps" class="mic-steps" aria-label="Microphone setup steps">
    <li data-step="permission">1. Permission</li>
    <li data-step="quiet">2. Room tone</li>
    <li data-step="voice">3. Voice level</li>
    <li data-step="verify">4. Verified</li>
  </ol>
  <label class="setting-range" id="mic-device-label" hidden>Microphone <select id="mic-device"><option value="">System default</option></select></label>
  <div class="setting-actions"><button id="mic-quick" class="primary" type="button">Quick Auto-Calibrate (1s)</button><button id="calibrate" class="secondary" type="button">Manual calibrate</button><button id="mic-test" class="secondary" type="button">Test microphone</button><button id="button-input" class="secondary" type="button">Use button input</button></div>
  <div id="mic-status" aria-live="polite">Button input · hold Q or tap Noise on touch.</div>
  <div class="cal-live-row">
    <div class="cal-meter" role="meter" aria-label="Relative microphone intensity" aria-valuemin="0" aria-valuemax="255" aria-valuenow="0"><i id="cal-fill"></i><em id="cal-peak" aria-hidden="true"></em><b aria-hidden="true"></b></div>
    <div class="cal-metrics"><span id="cal-percent">0%</span><span id="cal-dbfs">-∞ dBFS</span><span id="cal-band">SILENT</span></div>
  </div>
  <div id="mic-preview" class="mic-preview" hidden><canvas id="cal-sweep" width="90" height="78" aria-label="Acoustic sonar preview with a wall and two openings"></canvas><span id="cal-range"></span></div>
  <details id="mic-lab"><summary>Microphone diagnostics</summary><pre id="mic-details"></pre></details>
  <div class="setting-actions"><button id="mic-use" class="primary" hidden>Use microphone</button><button id="mic-resume" class="secondary" hidden>Resume microphone</button><button id="mic-stop" class="secondary" hidden>Stop microphone</button></div>
  <div class="sens-presets" role="group" aria-label="Microphone sensitivity preset">
    <span>Sensitivity:</span>
    <button id="sens-low" class="secondary" type="button" data-sens="low">Low</button>
    <button id="sens-normal" class="secondary active" type="button" data-sens="normal">Normal</button>
    <button id="sens-high" class="secondary" type="button" data-sens="high">High</button>
  </div>
  <label class="setting-range">Fine-tune sensitivity <input id="sensitivity" type="range" min=".5" max="1.8" step=".05" value="1.15"></label></section>
  <section><h3>Local replays</h3>
    <div class="settings-checks"><label><input id="capture-replay" type="checkbox"> Keep recent gameplay for replay after each round</label></div>
    <p>Replay keeps up to 15 seconds of game views in memory, without microphone or camera audio or video.</p>
    <div class="setting-actions"><button id="replay-bookmark" class="secondary" hidden>Bookmark this moment</button></div>
    <label class="setting-range" id="replay-import">Open replay file <input id="replay-file" type="file" accept=".ndreplay,application/json"></label>
    <p id="replay-import-status" role="status"></p>
  </section>
  <section><h3>Sound &amp; display</h3>
    <label class="setting-range">Master volume <input id="volume" type="range" min="0" max="1" step=".05" value=".55"></label>
    <label class="setting-range">Music <input id="volume-music" type="range" min="0" max="1" step=".05" value=".45"></label>
    <label class="setting-range">Sound effects <input id="volume-sfx" type="range" min="0" max="1" step=".05" value=".75"></label>
    <label class="setting-range">Ambient audio <input id="volume-ambient" type="range" min="0" max="1" step=".05" value=".55"></label>
    <label class="setting-range">Graphics <select id="quality"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
    <div class="settings-checks"><label><input type="checkbox" id="mute"> Mute audio</label>
    <label><input type="checkbox" id="reduced"> Reduced motion</label><label><input type="checkbox" id="contrast"> High contrast HUD</label><label><input type="checkbox" id="captions" checked> Event captions</label><label><input type="checkbox" id="large-radar"> Large radar</label></div>
  </section>
  <section><h3>Keyboard controls</h3><div id="bindings" class="settings-checks"></div><button id="reset-controls" class="text-button">Restore default keys</button></section>
  <div class="settings-bottom-links">
    <button id="settings-help" class="text-button" type="button">How to play</button>
    <button id="settings-tutorial" class="text-button" type="button">Replay interactive tutorial</button>
  </div>
  <button id="leave" class="leave text-button" hidden>End round and return to title</button>
</dialog>
<dialog id="privacy" class="panel" aria-labelledby="privacy-title">
  <button class="close" data-close aria-label="Close privacy">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO.</p><h2 id="privacy-title">Privacy &amp; credits</h2>
  <p>Solo rounds run locally. Private rooms share your display name, movement, actions and a small intensity value with the room server. Microphone access starts when you choose Calibrate microphone or Test microphone. The game never records or sends audio and never requests a camera.</p>
  <p>The Library illustration, characters, icons and synthesized game effects were created for NOISE DEBT. Barlow Condensed and Space Grotesk are used under the SIL Open Font License.</p>
</dialog>
<dialog id="replay" class="panel replay-panel" aria-labelledby="replay-title">
  <button class="close" data-close aria-label="Close replay">×</button>
  <p class="micro eyebrow">ROUND REPLAY</p><h2 id="replay-title">Replay</h2>
  <div class="replay-layout">
    <div class="replay-frame"><div class="world" id="replay-stage" aria-label="Replay gameplay" role="img"></div></div>
    <section class="replay-controls">
      <p id="replay-caption" aria-live="off"></p>
      <label>Timeline <input id="replay-timeline" type="range" min="0" step=".05" value="0"></label>
      <div class="setting-actions"><button id="replay-play" class="primary">Play</button><button id="replay-restart" class="secondary">Restart</button></div>
      <label>Playback speed <select id="replay-speed"><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
      <label>Highlight <select id="replay-highlight"></select></label>
      <div class="setting-actions"><button id="replay-save" class="secondary">Save replay file</button><button id="replay-encode" class="secondary">Create vertical clip</button></div>
      <p id="replay-status" role="status"></p>
      <video id="clip-preview" muted playsinline controls hidden></video>
      <div class="setting-actions" id="clip-actions" hidden><button id="clip-save" class="primary">Download clip</button><button id="clip-share" class="secondary">Share clip</button></div>
    </section>
  </div>
</dialog>
<dialog id="receipt" class="panel receipt" aria-labelledby="result-title">
  <p id="receipt-stage" class="micro eyebrow">QUIETUS &amp; CO. / MIDNIGHT LIBRARY</p>
  <div id="result-badge" class="result-badge" hidden></div>
  <h2 id="result-title"></h2><p id="result-copy"></p>
  <section id="receipt-standings" class="receipt-standings" hidden aria-label="Match standings">
    <h3>Match Standings</h3>
    <ul id="receipt-standings-list"></ul>
    <p id="receipt-next-note" class="receipt-next-note"></p>
  </section>
  <hr><dl id="ledger"></dl><hr>
  <p class="receipt-note">Totals displayed in Noise Debt units, rounded to two decimals.</p>
  <div class="receipt-actions"><button id="rematch" class="primary">PLAY AGAIN <b aria-hidden="true">↗</b></button><button id="save-receipt" class="secondary">Save receipt</button><button id="share-receipt" class="secondary" hidden>Share receipt</button><button id="show-replay" class="secondary" hidden>Watch replay</button><button id="home" class="text-button">Return to title</button></div>
</dialog>
<dialog id="pass-select" class="panel pass-select" aria-labelledby="pass-title">
  <button class="close" data-close aria-label="Cancel pass">×</button>
  <p class="micro eyebrow">NOISE DEBT TRANSFER</p><h2 id="pass-title">Pass the bill</h2>
  <p>Select a nearby Debtor. Your entire pending Noise Debt and its countdown timer transfer immediately.</p><div id="pass-targets"></div>
</dialog>
`

export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

export const roleCopy: Record<Role, [string, string]> = {
  debtor: ['Finish tasks. Escape the chaos!', 'Speak (or hold Q+Space) to power tasks, dash [C] past danger, toss distractions [F], and escape!'],
  collector: ['Find the noisy. Catch them all!', 'Speak (or Q) for sonar, lunge [C] into chases, trigger Overdrive Sense [F], and tag with Space!'],
  ghost: ['Prank the Collector!', 'Zip around [C] and drop fake noise Decoys [Space] to help your friends escape.'],
}
