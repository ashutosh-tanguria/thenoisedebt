import type { Role } from '../../../packages/shared/src/round.ts'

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
    <p class="title-kicker"><i></i> A HIDE-AND-SEEK GAME</p>
    <h1>NOISE<br><em>DEBT<span>.</span></em></h1>
    <p class="tagline">Silence is expensive.</p>
    <p class="pitch">Speak naturally to charge and scan. Pass the bill<br class="wide-break"> before the Collector finds you.</p>
    <div class="title-actions"><button id="online" class="primary">PRIVATE ROOMS <b aria-hidden="true">↗</b></button><button id="play" class="secondary">PLAY SOLO</button><button id="practice" class="secondary">FIELD TRAINING</button></div>
    <div class="title-mic-row"><button id="title-microphone" class="mic-pill-btn"><i class="mic-pill-dot" aria-hidden="true"></i><span id="title-mic-label">Set up microphone</span></button><span id="title-mic-hint" class="title-mic-hint">Speak naturally · no push-to-talk</span></div>
  </div>
  <aside class="venue"><span>TONIGHT'S VENUE</span><strong>Midnight Library</strong><i></i></aside>
  <footer class="menu-footer"><span>MIDNIGHT LIBRARY</span><div><button data-panel="help">How to play</button><button data-panel="settings">Settings</button><button data-panel="privacy">Privacy &amp; credits</button></div></footer>
</section>
<section id="hud" class="hud" aria-label="Game controls" hidden>
  <header class="match-head">
    <div class="role"><span class="role-icon" aria-hidden="true"></span><div><span class="micro">YOU ARE THE</span><strong id="role">DEBTOR</strong><small id="mode">SOLO · CLASSIC ESCAPE</small></div></div>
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
  <div id="intro" class="intro" hidden><span class="micro">ROLE ASSIGNMENT</span><canvas id="intro-art" width="128" height="118" aria-hidden="true"></canvas><strong></strong><span></span></div>
  <div id="role-task" class="role-task"><span class="micro">OBJECTIVE</span><strong></strong><span></span></div>
  <div id="game-notice" class="game-notice" hidden role="status"></div>
  <div id="room-connection" class="room-connection" role="status" hidden></div>
  <div class="control-left">
    <div id="joystick" class="joystick" aria-label="Touch movement"><i></i></div>
    <div class="key-guide"><span><kbd>W A S D</kbd> Move</span><span id="desktop-noise"><kbd>Q</kbd> Noise</span><span id="desktop-action"><kbd>SPACE</kbd> <b id="action-key">Charge</b></span><span id="desktop-whisper"><kbd>SHIFT</kbd> Whisper</span></div>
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
    <button id="pass" class="pass" hidden>PASS <kbd>E</kbd></button>
    <div class="touch-actions"><button id="whisper" aria-pressed="false">Whisper</button><button id="noise" aria-pressed="false">Noise</button><button id="action">Charge</button></div>
  </div>
</section>
<dialog id="private-room" class="panel private-room" aria-labelledby="room-title">
  <button id="room-close" class="close" aria-label="Close private rooms">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO.</p>
  <h2 id="room-title">Private rooms</h2>
  <form id="room-entry">
    <div class="room-fields">
      <label>Player name<input id="room-name" maxlength="24" required autocomplete="off"></label>
      <label><span id="room-avatar-label">Avatar</span><select id="room-avatar" aria-labelledby="room-avatar-label"></select></label>
      <label>Room code<input id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
    </div>
    <div class="setting-actions"><button class="primary" id="room-create" type="button">Create room</button><button class="secondary" id="room-join" type="submit">Join room</button></div>
  </form>
  <p id="challenge-note" hidden></p>
  <section id="room-lobby" hidden aria-label="Room lobby">
    <div class="room-ticket"><strong id="invite-code"></strong><div><button id="room-copy" class="secondary">Copy invite link</button> <button id="room-share" class="secondary" hidden>Share invite</button> <a id="room-link" target="_blank" rel="noopener noreferrer">Open invite</a></div></div>
    <ul id="room-roster" class="room-roster" aria-label="Players"></ul>
    <div id="room-rules" class="room-fields">
      <label><span id="room-map-label">Map</span><select id="room-map" aria-labelledby="room-map-label"></select></label>
      <label><span id="room-mode-label">Mode</span><select id="room-mode" aria-labelledby="room-mode-label"><option value="classic">Classic Escape</option><option value="hide">Pure Hide &amp; Seek</option></select></label>
      <label><span id="room-series-label">Match</span><select id="room-series" aria-labelledby="room-series-label"><option value="standard">3 rounds</option><option value="single">1 round</option><option value="rotation">Full role rotation</option></select></label>
    </div>
    <div class="map-preview"><canvas id="room-preview" width="300" height="130" role="img"></canvas>
      <div><p id="room-map-note"></p><small>2–8 players · Classic Escape and Pure Hide &amp; Seek</small></div></div>
    <div class="room-toggles"><label><input type="checkbox" id="room-lock"> Lock room</label><label><input type="checkbox" id="room-transfer" checked> Allow bill passes</label> <label><input type="checkbox" id="streamer-mode"> Streamer view · hide aliases and invite</label> <button id="challenge-copy" class="text-button">Copy challenge link</button></div>
    <div class="setting-actions"><button id="room-ready" class="secondary">Ready</button><button id="room-start" class="primary">Start match</button><button id="room-rematch" class="primary" hidden>Open rematch lobby</button><button id="room-leave" class="text-button">Leave room</button></div>
  </section>
  <p id="room-status" role="status"></p>
  <button id="room-settings" class="text-button" data-panel="settings">Input and accessibility settings</button>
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
    <div class="map-preview"><canvas id="solo-preview" width="300" height="130" role="img"></canvas>
      <div><p id="solo-map-note"></p><small>Offline practice · Both modes</small></div></div>
  </section>
  <div class="selection-footer">
    <button id="start" class="primary">START ROUND <b aria-hidden="true">↗</b></button>
    <button id="selection-mic" type="button" class="text-button">Microphone setup</button>
  </div>
</dialog>
<dialog id="help" class="panel settings" aria-labelledby="help-title">
  <button class="close" data-close aria-label="Close how to play">×</button>
  <p class="micro eyebrow">QUIETUS &amp; CO.</p><h2 id="help-title">How to play</h2>
  <section><h3>Debtors</h3><p>Move with WASD or the touch stick. In Microphone Mode, simply speak near a charging machine or unlocked exit to charge automatically — no Charge or Noise button required. In Button Mode, hold Charge + Noise. In Pure Hide &amp; Seek, survive the timer.</p><p>Noise opens a delayed bill. With three or more players and transfers enabled, pass it to a nearby Debtor before it exposes your approximate location.</p></section>
  <section><h3>Collector</h3><p>Speak naturally in Microphone Mode to trigger sonar automatically — no Q key needed. In Button Mode, use Q or Noise. Contacts show where a Debtor was. Get close enough for line of sight and Tag with Space or the touch control.</p></section>
  <section><h3>Ghosts</h3><p>After a tag, use Decoy to leave a short false contact. Your original Debtor appearance carries over.</p></section>
  <section><h3>Noise input</h3><p>Microphone Mode measures relative loudness on this device only. No speech recognition, no recording, no audio upload. Select Button Mode in Settings at any time for keyboard or touch play.</p></section>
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
  <div class="setting-actions"><button id="calibrate" class="primary">Calibrate microphone</button><button id="mic-test" class="secondary">Test microphone</button><button id="button-input" class="secondary">Use button input</button></div>
  <div id="mic-status" aria-live="polite">Button input · hold Q or tap Noise on touch.</div>
  <div class="cal-live-row">
    <div class="cal-meter" role="meter" aria-label="Relative microphone intensity" aria-valuemin="0" aria-valuemax="255" aria-valuenow="0"><i id="cal-fill"></i><em id="cal-peak" aria-hidden="true"></em><b aria-hidden="true"></b></div>
    <div class="cal-metrics"><span id="cal-percent">0%</span><span id="cal-dbfs">-∞ dBFS</span><span id="cal-band">SILENT</span></div>
  </div>
  <div id="mic-preview" class="mic-preview" hidden><canvas id="cal-sweep" width="90" height="78" aria-label="Acoustic sonar preview with a wall and two openings"></canvas><span id="cal-range"></span></div>
  <details id="mic-lab"><summary>Microphone diagnostics</summary><pre id="mic-details"></pre></details>
  <div class="setting-actions"><button id="mic-use" class="primary" hidden>Use microphone</button><button id="mic-resume" class="secondary" hidden>Resume microphone</button><button id="mic-stop" class="secondary" hidden>Stop microphone</button></div>
  <label class="setting-range">Mic sensitivity <input id="sensitivity" type="range" min=".5" max="1.8" step=".05" value="1"></label></section>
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
  <h2 id="result-title"></h2><p id="result-copy"></p>
  <hr><dl id="ledger"></dl><hr>
  <p class="receipt-note">Totals displayed in Noise Debt units, rounded to two decimals.</p>
  <div class="receipt-actions"><button id="rematch" class="primary">PLAY AGAIN <b aria-hidden="true">↗</b></button><button id="save-receipt" class="secondary">Save receipt</button><button id="share-receipt" class="secondary" hidden>Share receipt</button><button id="show-replay" class="secondary" hidden>Watch replay</button><button id="home" class="text-button">Return to title</button></div>
</dialog>
<dialog id="pass-select" class="panel pass-select" aria-labelledby="pass-title">
  <button class="close" data-close aria-label="Cancel pass">×</button>
  <p class="micro eyebrow">NOISE DEBT TRANSFER</p><h2 id="pass-title">Pass the bill</h2>
  <p>Select a nearby Debtor. The bill travels with its deadline.</p><div id="pass-targets"></div>
</dialog>
`

export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

export const roleCopy: Record<Role, [string, string]> = {
  debtor: ['Make noise. Make it out.', 'Keep cover between you and the Collector.'],
  collector: ['Sweep the dark.', 'Use sonar, then get close and tag manually.'],
  ghost: ['Leave a false trail.', 'Drop a decoy to draw the Collector away.'],
}
