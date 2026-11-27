/* KidCurator AI — Production Mobile-First PWA Controller (Hostinger PHP/MySQL + YouTube IFrame API) */

(function () {
  const STORAGE_KEY = 'kidcurator_state_v2';
  const IS_HTTP = location.protocol.startsWith('http');

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.skillPacks && saved.family) return saved;
    } catch (_) {}
    const fresh = JSON.parse(JSON.stringify(window.KIDCURATOR_DATA));
    fresh.activePackId = 'taking-turns';
    fresh.activeBeat = 1;
    fresh.beatDone = { 'taking-turns': { 1: false, 2: false, 3: false } };
    fresh.communityFilter = 'all';
    return fresh;
  }

  let state = loadState();
  let backend = {
    mode: 'local_preview',
    systemStatus: { dbConnected: false, geminiConfigured: false, youtubeConfigured: false },
    user: null
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getActivePack() {
    return state.skillPacks.find((p) => p.id === state.activePackId) || state.skillPacks[0];
  }

  function ensureBeatStatus(packId) {
    if (!state.beatDone[packId]) {
      state.beatDone[packId] = { 1: false, 2: false, 3: false };
    }
    return state.beatDone[packId];
  }

  async function apiPost(path, payload) {
    if (!IS_HTTP) return null;
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function bootstrapFromHostinger() {
    if (!IS_HTTP) return;
    try {
      const res = await fetch('./api/bootstrap.php', { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.ok) return;

      backend.mode = data.mode || 'local_fallback';
      backend.systemStatus = data.systemStatus || backend.systemStatus;
      backend.user = data.user || null;

      if (data.user) {
        state.family.parentName = data.user.displayName || state.family.parentName;
        state.family.adBufferEnabled = data.user.adBufferEnabled;
        state.family.curtainGuardEnabled = data.user.curtainGuardEnabled;
      }
      if (data.child) {
        state.family.childName = data.child.name || state.family.childName;
        state.family.childAge = data.child.age || state.family.childAge;
      }
      if (Array.isArray(data.fieldNotes) && data.fieldNotes.length) {
        state.fieldNotes = data.fieldNotes;
      }
      if (Array.isArray(data.checkins) && data.checkins.length) {
        state.family.checkinLog = data.checkins;
        state.family.momentsPracticed = data.checkins.length;
      }
      if (data.curatedScenes && typeof data.curatedScenes === 'object') {
        state.skillPacks.forEach((p) => {
          const override = data.curatedScenes[p.slug];
          if (override && override.youtubeId) {
            p.scene.youtubeId = override.youtubeId;
            p.scene.startSec = override.startSec;
            p.scene.endSec = override.endSec;
            p.scene.channel = override.channel || p.scene.channel;
            p.scene.title = override.title || p.scene.title;
          }
        });
      }
      if (Array.isArray(data.userPlans) && data.userPlans.length) {
        const existingIds = new Set(state.skillPacks.map((p) => p.id));
        data.userPlans.reverse().forEach((up) => {
          if (up && up.id && !existingIds.has(up.id)) {
            state.skillPacks.unshift(up);
          }
        });
      }

      saveState();
      updateHeader();
      if (currentView === 'today') renderToday();
      if (currentView === 'community') renderCommunity();
      if (currentView === 'family') renderFamily();
    } catch (_) {}
  }

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2900);
  }

  function renderIllustration(type, size = 110) {
    if (type === 'blocks') {
      return `
        <svg width="${size}" height="${Math.round(size * 0.72)}" viewBox="0 0 180 128" fill="none" aria-hidden="true">
          <rect x="18" y="72" width="46" height="42" rx="10" fill="#D96B43"/>
          <rect x="70" y="72" width="46" height="42" rx="10" fill="#F4C95D"/>
          <rect x="44" y="28" width="46" height="42" rx="10" fill="#45735F"/>
          <circle cx="142" cy="54" r="24" fill="#FCECE5" stroke="#D96B43" stroke-width="4"/>
          <path d="M132 54h20M144 45l8 9-8 9" stroke="#D96B43" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="67" cy="49" r="5" fill="#FAF7F2"/>
          <circle cx="41" cy="93" r="5" fill="#FAF7F2"/>
          <circle cx="93" cy="93" r="5" fill="#243038"/>
        </svg>`;
    }
    if (type === 'timer') {
      return `
        <svg width="${size}" height="${Math.round(size * 0.72)}" viewBox="0 0 180 128" fill="none" aria-hidden="true">
          <circle cx="90" cy="68" r="44" fill="#E6F2EC" stroke="#45735F" stroke-width="6"/>
          <path d="M90 68V40" stroke="#D96B43" stroke-width="6" stroke-linecap="round"/>
          <path d="M90 68L112 78" stroke="#45735F" stroke-width="6" stroke-linecap="round"/>
          <rect x="76" y="12" width="28" height="10" rx="5" fill="#45735F"/>
          <circle cx="90" cy="68" r="6" fill="#243038"/>
        </svg>`;
    }
    if (type === 'breath') {
      return `
        <svg width="${size}" height="${Math.round(size * 0.72)}" viewBox="0 0 180 128" fill="none" aria-hidden="true">
          <rect x="52" y="54" width="66" height="54" rx="14" fill="#D96B43"/>
          <path d="M118 66h12a12 12 0 0 1 0 24h-12" stroke="#D96B43" stroke-width="7" stroke-linecap="round"/>
          <path d="M68 42c0-10 10-10 10-20M86 42c0-10 10-10 10-20M104 42c0-10 10-10 10-20" stroke="#F4C95D" stroke-width="5" stroke-linecap="round"/>
        </svg>`;
    }
    return `
      <svg width="${size}" height="${Math.round(size * 0.72)}" viewBox="0 0 180 128" fill="none" aria-hidden="true">
        <rect x="34" y="48" width="112" height="62" rx="14" fill="#6F5685"/>
        <circle cx="64" cy="36" r="14" fill="#F4C95D"/>
        <rect x="86" y="24" width="28" height="28" rx="7" fill="#D96B43"/>
        <polygon points="134,20 148,46 120,46" fill="#45735F"/>
      </svg>`;
  }

  function pCopy(text) {
    return String(text || '').replace(/Maya/g, state.family.childName);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== NAVIGATION ====================
  let currentView = 'today';

  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (viewName === 'today') renderToday();
    if (viewName === 'plan') renderPlan();
    if (viewName === 'kids') renderKidsHome();
    if (viewName === 'community') renderCommunity();
    if (viewName === 'family') renderFamily();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateHeader() {
    document.getElementById('headerChildLabel').textContent =
      `${state.family.childName} · Age ${state.family.childAge}`;
  }

  // ==================== VIEW 1: TODAY ====================
  function renderToday() {
    const pack = getActivePack();
    const done = ensureBeatStatus(pack.id);
    const nextBeatLabel = !done[1]
      ? 'Start Beat 1: Watch Scene ▶'
      : !done[2]
      ? 'Continue Beat 2: Play Offline'
      : 'Finish Beat 3: Tomorrow’s Cue';

    document.getElementById('tonightHero').innerHTML = `
      <div class="eyebrow">Tonight’s 10-Minute Moment · For ${escapeHtml(state.family.childName)} (Age ${state.family.childAge})</div>
      <h1 class="hero-title">${escapeHtml(pack.title)}</h1>
      <p class="hero-sub">Concern: “${escapeHtml(pCopy(pack.concern))}”</p>
      <div class="beat-mini-strip">
        <div class="beat-chip">
          <strong>${done[1] ? '✓ ' : '1. '}Watch Together</strong>
          <span>${escapeHtml(pack.scene.durationLabel)} + 1 pause prompt</span>
        </div>
        <div class="beat-chip">
          <strong>${done[2] ? '✓ ' : '2. '}Play Offline</strong>
          <span>${escapeHtml(pack.activity.title)} (${escapeHtml(pack.activity.duration)})</span>
        </div>
        <div class="beat-chip">
          <strong>${done[3] ? '✓ ' : '3. '}Spot Tomorrow</strong>
          <span>1 magic phrase + next-day check-in</span>
        </div>
      </div>
      <div class="action-row">
        <button type="button" class="btn btn-primary" id="heroPrimaryBtn">${nextBeatLabel}</button>
        <button type="button" class="btn btn-secondary" id="heroOpenPlanBtn">Open Full Guided Plan</button>
      </div>
    `;

    document.getElementById('heroPrimaryBtn').onclick = () => {
      if (!done[1]) {
        openTheater(pack);
      } else if (!done[2]) {
        state.activeBeat = 2;
        saveState();
        switchView('plan');
      } else {
        state.activeBeat = 3;
        saveState();
        switchView('plan');
      }
    };

    document.getElementById('heroOpenPlanBtn').onclick = () => switchView('plan');

    const grid = document.getElementById('packsGrid');
    grid.innerHTML = state.skillPacks.map((p) => `
      <article class="pack-card ${p.id === pack.id ? 'is-active' : ''}">
        <div>
          <span class="tag tag-${p.colorTheme || 'terracotta'}">${escapeHtml(p.category)} · ${escapeHtml(p.ageRange)}</span>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(pCopy(p.concern))}</p>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
          <span style="font-size:0.78rem;color:var(--ink-muted);font-weight:600;">${escapeHtml(p.totalTime)}</span>
          <button type="button" class="btn btn-sm ${p.id === pack.id ? 'btn-primary' : 'btn-secondary'}" data-select-pack="${escapeHtml(p.id)}">
            ${p.id === pack.id ? 'Active Plan' : 'Use This Pack'}
          </button>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-select-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activePackId = btn.dataset.selectPack;
        state.activeBeat = 1;
        saveState();
        showToast('Switched Tonight’s Moment!');
        switchView('plan');
      });
    });
  }

  async function generateCustomPlan(concernText) {
    const clean = concernText.trim();
    if (!clean) return;

    const submitBtn = document.querySelector('#concernForm button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Building plan…';

    try {
      // Call live Hostinger PHP + Gemini 2.5 Flash endpoint when available
      if (IS_HTTP) {
        const res = await apiPost('./api/plan.php', {
          concern: clean,
          childName: state.family.childName,
          childAge: state.family.childAge
        });
        if (res && res.ok && res.plan) {
          state.skillPacks.unshift(res.plan);
          state.activePackId = res.plan.id;
          state.activeBeat = 1;
          saveState();
          showToast(res.source === 'gemini_live'
            ? 'Built live with Gemini AI + quota-safe scene!'
            : 'Built a tailored 3-beat + 7-step plan!');
          switchView('plan');
          return;
        }
      }

      // Clean client-side fallback for local file:// preview or offline mode
      const lower = clean.toLowerCase();
      if (lower.includes('turn') || lower.includes('share')) {
        state.activePackId = 'taking-turns';
        state.activeBeat = 1;
        saveState();
        showToast('Matched curated “Taking Turns” pack (0 YouTube quota used!)');
        switchView('plan');
        return;
      }

      const id = 'custom-' + Date.now();
      let title = 'Practicing Calm Cooperation';
      let sceneTitle = 'Pip Practices Trying Again';
      let activityTitle = 'The 2-Minute Rehearsal Game';
      let magicPhrase = '“That felt hard, and we can practice it together!”';
      let illustrationType = 'blocks';

      if (lower.includes('playground') || lower.includes('leave') || lower.includes('transition')) {
        title = 'Leaving the Playground Calmly';
        sceneTitle = 'Bear Says “See You Next Time” to the Slide';
        activityTitle = 'Say Goodbye to 3 Things';
        magicPhrase = '“Two more slides, then we wave goodbye to the swings!”';
        illustrationType = 'timer';
      } else if (lower.includes('food') || lower.includes('eat') || lower.includes('veggie') || lower.includes('bite')) {
        title = 'Curious Explorer Bites';
        sceneTitle = 'Sunny Becomes a Food Scientist';
        activityTitle = 'Smell, Lick, or Tiny Mouse-Bite';
        magicPhrase = '“You don’t have to finish it—just investigate like a scientist!”';
        illustrationType = 'tidy';
      } else if (lower.includes('los') || lower.includes('game') || lower.includes('mad') || lower.includes('frustrat')) {
        title = 'Being a Good Sport When Losing';
        sceneTitle = 'Milo’s “Good Game!” High-Five';
        activityTitle = '30-Second Silly Coin-Flip Rematch';
        magicPhrase = '“Ooh, bumpy feeling! High-five and want a rematch?”';
        illustrationType = 'breath';
      }

      const customPack = {
        id,
        slug: 'custom',
        badge: `AI Custom Plan · Age ${state.family.childAge}`,
        category: 'Custom AI Plan',
        title,
        concern: clean,
        ageRange: `Age ${state.family.childAge}`,
        totalTime: '10 min total',
        approvedForKidsHome: true,
        colorTheme: 'terracotta',
        illustrationType,
        scene: {
          title: sceneTitle,
          channel: 'Curated Cache / Gemini Match',
          youtubeId: '',
          startSec: 35,
          endSec: 160,
          startLabel: '0:35',
          endLabel: '2:40',
          durationLabel: '2 min 05 sec scene',
          whyItWorks: `Matched to your exact concern for a ${state.family.childAge}-year-old using a short, concrete story arc.`,
          parentPrepTip: 'Keep the phone in hand past any pre-roll ad, then watch side-by-side.',
          beforeLine: '“Let’s watch how they handle this tricky moment—see if you spot their trick!”',
          pauseAtPercent: 50,
          pausePrompt: `Pause & ask ${state.family.childName}: “What’s making that moment hard right now? What would you try?”`,
          afterQuestion: '“Want to try their exact trick in a quick 3-minute game right now?”'
        },
        activity: {
          title: activityTitle,
          duration: '5 min offline',
          materials: ['Everyday items already in the room', 'Built-in practice timer below'],
          summary: `Rehearse “${title}” in low-stakes play while ${state.family.childName} is calm and smiling.`,
          steps: [
            `Set up a playful pretend version of “${clean}” for 20 seconds.`,
            `Play the silly parent role first so ${state.family.childName} can coach YOU using the magic phrase.`,
            'Swap roles for 2 fast rounds with the timer below and celebrate effort over perfection.'
          ],
          turnSeconds: 20,
          playCueA: `${state.family.childName}’s Practice`,
          playCueB: 'Parent Rehearsal'
        },
        worksheet: {
          title: `${title} — Fridge Cue Sheet`,
          subtitle: `Tailored for ${state.family.childName} (Age ${state.family.childAge})`,
          magicPhrase,
          visualCards: [
            { label: '1. Notice', hint: 'Name the tricky moment calmly' },
            { label: '2. Cue', hint: 'Use our magic phrase' },
            { label: '3. Celebrate', hint: 'High-five even a tiny try' }
          ],
          starsGoal: 4
        },
        tomorrow: {
          magicPhrase,
          cues: [
            'Give a calm 1-minute heads-up right before this moment happens tomorrow.',
            `Praise the very first micro-step ${state.family.childName} gets right out loud.`
          ],
          ifItGetsHard: 'Stay calm and shrink the goal in half—rehearsal works across 2–3 gentle tries.'
        },
        sevenSteps: [
          { step: 1, label: 'Skill Focus', detail: `Reframe “${clean}” into one concrete, teachable micro-skill.` },
          { step: 2, label: 'Curated Scene', detail: `2m 05s trimmed video scene (${sceneTitle}).` },
          { step: 3, label: 'Pre-Watch Framing', detail: '1-sentence curiosity opener to focus attention.' },
          { step: 4, label: 'Mid-Scene Pause & Talk', detail: 'One empathetic question during the story peak.' },
          { step: 5, label: 'Screen-Off Transition & Game', detail: `Curtain-down handoff into “${activityTitle}”.` },
          { step: 6, label: 'Printable Reinforcement', detail: '3-step visual fridge cues + 4-star win tracker.' },
          { step: 7, label: 'Next-Day Cue & Reflection', detail: 'Magic phrase + tomorrow’s 1-tap check-in.' }
        ]
      };

      state.skillPacks.unshift(customPack);
      state.activePackId = id;
      state.activeBeat = 1;
      saveState();
      showToast('Built a tailored 3-beat + 7-step plan!');
      switchView('plan');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  }

  // ==================== VIEW 2: GUIDED 3-BEAT PLAN ====================
  let timerInterval = null;
  let timerState = { running: false, remaining: 20, isTurnA: true, rounds: 0 };

  function stopTurnTimer() {
    clearInterval(timerInterval);
    timerState.running = false;
  }

  function renderPlan() {
    stopTurnTimer();
    const pack = getActivePack();
    const done = ensureBeatStatus(pack.id);
    const beat = state.activeBeat || 1;
    timerState.remaining = pack.activity.turnSeconds;
    timerState.isTurnA = true;
    timerState.rounds = 0;

    const savedTweaksForSkill = state.family.savedTweaks.filter((t) => t.skillSlug === pack.slug);
    let beatBodyHtml = '';

    if (beat === 1) {
      beatBodyHtml = `
        <div class="card">
          <span class="tag tag-terracotta">Beat 1 of 3 · Decide What to Show</span>
          <h2 style="font-family:var(--font-serif);margin:8px 0 6px;">Watch Together (${escapeHtml(pack.scene.durationLabel)})</h2>
          <p style="margin:0 0 12px;color:var(--ink-muted);">${escapeHtml(pCopy(pack.scene.whyItWorks))}</p>

          <div class="scene-preview-box">
            <div class="scene-thumb">
              ${renderIllustration(pack.illustrationType, 86)}
              <span class="scene-badge">${escapeHtml(pack.scene.startLabel)}–${escapeHtml(pack.scene.endLabel)}</span>
            </div>
            <div>
              <div style="font-size:0.76rem;color:#F4C95D;font-weight:700;">SELECTED SCENE SLICE</div>
              <strong style="font-size:1.05rem;display:block;margin:2px 0 4px;">${escapeHtml(pack.scene.title)}</strong>
              <div style="font-size:0.82rem;color:#B8C7CF;">${escapeHtml(pack.scene.channel)}</div>
            </div>
          </div>

          <div class="callout">
            <span class="callout-label">Say before pressing play</span>
            ${escapeHtml(pCopy(pack.scene.beforeLine))}
          </div>

          <div class="callout amber">
            <span class="callout-label">Mid-scene pause prompt (auto-pops in Theater Mode)</span>
            ${escapeHtml(pCopy(pack.scene.pausePrompt))}
          </div>

          <div class="action-row" style="margin-top:16px;">
            <button type="button" class="btn btn-primary" id="launchTheaterFromPlanBtn">Launch Theater Mode ▶</button>
            <button type="button" class="btn btn-secondary" id="toggleKidsHomeApproveBtn">
              ${pack.approvedForKidsHome ? '✓ On Kids Home Shelf' : '+ Approve for Kids Home'}
            </button>
            <button type="button" class="btn btn-ghost" id="skipToBeat2Btn">Already watched → Beat 2</button>
          </div>
        </div>
      `;
    } else if (beat === 2) {
      beatBodyHtml = `
        <div class="card">
          <span class="tag tag-sage">Beat 2 of 3 · Try It Offline Right After</span>
          <h2 style="font-family:var(--font-serif);margin:8px 0 6px;">${escapeHtml(pack.activity.title)}</h2>
          <p style="margin:0 0 14px;color:var(--ink-muted);">${escapeHtml(pCopy(pack.activity.summary))}</p>

          <div class="illustration-stage">
            ${renderIllustration(pack.illustrationType, 140)}
            <div style="font-size:0.82rem;color:var(--ink-muted);margin-top:6px;">
              <strong>Materials:</strong> ${pack.activity.materials.map(escapeHtml).join(' · ')}
            </div>
          </div>

          <ol class="step-list">
            ${pack.activity.steps.map((s) => `<li>${escapeHtml(pCopy(s))}</li>`).join('')}
          </ol>

          <div class="turn-timer-widget">
            <div class="turn-banner" id="turnBanner">${escapeHtml(pCopy(pack.activity.playCueA))}</div>
            <div class="timer-ring-wrap">
              <svg width="126" height="126" viewBox="0 0 120 120" style="position:absolute;transform:rotate(-90deg);">
                <circle cx="60" cy="60" r="52" stroke="#E5DDD0" stroke-width="10" fill="none"/>
                <circle id="timerArc" cx="60" cy="60" r="52" stroke="#D96B43" stroke-width="10" fill="none"
                  stroke-dasharray="326.7" stroke-dashoffset="0" stroke-linecap="round"/>
              </svg>
              <div class="timer-count" id="timerCount">${pack.activity.turnSeconds}s</div>
            </div>
            <div style="font-size:0.82rem;color:var(--ink-muted);margin-bottom:12px;" id="timerRoundsLabel">
              Rounds practiced: 0 · Tip: Let ${escapeHtml(state.family.childName)} tap “Switch Turn” when it chimes!
            </div>
            <div class="action-row" style="justify-content:center;">
              <button type="button" class="btn btn-primary btn-sm" id="timerStartPauseBtn">Start Timer</button>
              <button type="button" class="btn btn-secondary btn-sm" id="timerFlipBtn">Switch Turn Now</button>
            </div>
          </div>

          ${savedTweaksForSkill.length ? `
            <div class="callout sage">
              <span class="callout-label">Parent Tweak You Saved from Field Notes</span>
              ${savedTweaksForSkill.map((t) => `<div style="margin-top:4px;">“${escapeHtml(t.tweak)}” — <em>${escapeHtml(t.parentName)}</em></div>`).join('')}
            </div>
          ` : ''}

          <div class="action-row" style="margin-top:16px;">
            <button type="button" class="btn btn-sage" id="markPracticedBtn">We Tried It! → Tomorrow’s Cue</button>
            <button type="button" class="btn btn-secondary" id="openWorksheetBtn">🖨 Printable Worksheet</button>
          </div>
        </div>
      `;
    } else {
      beatBodyHtml = `
        <div class="card">
          <span class="tag tag-amber">Beat 3 of 3 · What to Look For Next Time</span>
          <h2 style="font-family:var(--font-serif);margin:8px 0 6px;">Spot It Tomorrow</h2>

          <div class="callout sage">
            <span class="callout-label">Reuse this 1 magic phrase tomorrow</span>
            <strong style="font-size:1.05rem;">${escapeHtml(pCopy(pack.tomorrow.magicPhrase))}</strong>
          </div>

          <h4 style="margin:14px 0 8px;">2 Moments to Watch For:</h4>
          <ul class="step-list">
            ${pack.tomorrow.cues.map((c) => `<li>${escapeHtml(pCopy(c))}</li>`).join('')}
          </ul>

          <div class="callout">
            <span class="callout-label">If it still gets bumpy</span>
            ${escapeHtml(pCopy(pack.tomorrow.ifItGetsHard))}
          </div>

          <hr style="border:none;border-top:1px solid var(--border);margin:18px 0;" />

          <h3 style="margin:0 0 8px;">Quick Check-In: How did it go?</h3>
          <p style="margin:0 0 12px;font-size:0.86rem;color:var(--ink-muted);">
            Logging takes 5 seconds and helps tailor your next moment.
          </p>
          <div class="action-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-sage btn-sm" data-outcome="clicked">✨ It clicked!</button>
            <button type="button" class="btn btn-secondary btn-sm" data-outcome="needs_retry">🌱 Needs another try</button>
            <button type="button" class="btn btn-secondary btn-sm" data-outcome="adapted">💡 We tweaked it</button>
          </div>
          <div id="checkinFollowup"></div>
        </div>
      `;
    }

    document.getElementById('activePlanContainer').innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
        <div>
          <span class="tag tag-${pack.colorTheme || 'terracotta'}">${escapeHtml(pack.badge)}</span>
          <h1 style="font-family:var(--font-serif);font-size:1.45rem;margin:6px 0 0;">${escapeHtml(pack.title)}</h1>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" id="backToPacksBtn">Switch Pack</button>
      </div>

      <div class="beat-tabs">
        <button type="button" class="beat-tab ${beat === 1 ? 'active' : ''} ${done[1] ? 'done' : ''}" data-beat="1">
          <span class="beat-num">${done[1] ? '✓' : '1'}</span>
          <strong>Watch</strong>
          <small>${escapeHtml(pack.scene.durationLabel)}</small>
        </button>
        <button type="button" class="beat-tab ${beat === 2 ? 'active' : ''} ${done[2] ? 'done' : ''}" data-beat="2">
          <span class="beat-num">${done[2] ? '✓' : '2'}</span>
          <strong>Play Offline</strong>
          <small>${escapeHtml(pack.activity.duration)}</small>
        </button>
        <button type="button" class="beat-tab ${beat === 3 ? 'active' : ''} ${done[3] ? 'done' : ''}" data-beat="3">
          <span class="beat-num">${done[3] ? '✓' : '3'}</span>
          <strong>Spot It</strong>
          <small>Tomorrow’s cue</small>
        </button>
      </div>

      ${beatBodyHtml}

      <details class="seven-step-drawer">
        <summary>
          <span>View Full 7-Step Pedagogical Plan</span>
          <span style="font-size:0.8rem;color:var(--ink-muted);">All 7 steps mapped ▾</span>
        </summary>
        <div class="seven-step-list">
          ${pack.sevenSteps.map((s) => `
            <div class="seven-step-item">
              <div class="step-circle">${s.step}</div>
              <div>
                <strong>${escapeHtml(s.label)}</strong>
                <div style="font-size:0.87rem;color:var(--ink-muted);">${escapeHtml(pCopy(s.detail))}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </details>
    `;

    document.getElementById('backToPacksBtn').onclick = () => switchView('today');
    document.querySelectorAll('.beat-tab').forEach((tab) => {
      tab.onclick = () => {
        state.activeBeat = Number(tab.dataset.beat);
        saveState();
        renderPlan();
      };
    });

    if (beat === 1) {
      document.getElementById('launchTheaterFromPlanBtn').onclick = () => openTheater(pack);
      document.getElementById('toggleKidsHomeApproveBtn').onclick = () => {
        pack.approvedForKidsHome = !pack.approvedForKidsHome;
        saveState();
        apiPost('./api/checkin.php', {
          action: 'toggle_approve',
          planDbId: pack.dbId || 0,
          approved: pack.approvedForKidsHome
        });
        showToast(pack.approvedForKidsHome ? `Added to ${state.family.childName}’s Kids Home!` : 'Removed from Kids Home');
        renderPlan();
      };
      document.getElementById('skipToBeat2Btn').onclick = () => {
        done[1] = true;
        state.activeBeat = 2;
        saveState();
        renderPlan();
      };
    }

    if (beat === 2) {
      bindTurnTimer(pack);
      document.getElementById('markPracticedBtn').onclick = () => {
        stopTurnTimer();
        done[2] = true;
        state.activeBeat = 3;
        saveState();
        showToast('Awesome practice! Here’s what to look for tomorrow.');
        renderPlan();
      };
      document.getElementById('openWorksheetBtn').onclick = () => openWorksheet(pack);
    }

    if (beat === 3) {
      document.querySelectorAll('[data-outcome]').forEach((btn) => {
        btn.onclick = () => {
          const outcome = btn.dataset.outcome;
          const noteText = outcome === 'clicked'
            ? `Great progress with ${state.family.childName} using the offline practice game!`
            : outcome === 'adapted'
            ? 'We tweaked the timing to fit our routine.'
            : 'Scheduled a gentle 2-minute replay tomorrow.';

          done[3] = true;
          state.family.momentsPracticed += 1;
          state.family.checkinLog.unshift({
            date: 'Just now',
            skillTitle: pack.title,
            outcome,
            note: noteText
          });
          saveState();
          apiPost('./api/checkin.php', {
            action: 'checkin',
            planDbId: pack.dbId || null,
            outcome,
            note: noteText
          });
          showToast('Moment logged in your Family Journal!');
          document.getElementById('checkinFollowup').innerHTML = `
            <div class="callout sage">
              <span class="callout-label">Saved!</span>
              ${outcome === 'needs_retry'
                ? 'Totally normal for a 4-year-old — try 10-second silly speed turns tomorrow!'
                : 'Want to help another parent facing this exact challenge?'}
              <div style="margin-top:8px;">
                <button type="button" class="btn btn-sm btn-primary" id="shareToCommunityBtn">Share 2-Sentence Tip to Field Notes</button>
              </div>
            </div>
          `;
          document.getElementById('shareToCommunityBtn').onclick = () => switchView('community');
        };
      });
    }
  }

  function bindTurnTimer(pack) {
    const total = pack.activity.turnSeconds;
    const countEl = document.getElementById('timerCount');
    const arcEl = document.getElementById('timerArc');
    const bannerEl = document.getElementById('turnBanner');
    const roundsEl = document.getElementById('timerRoundsLabel');
    const startBtn = document.getElementById('timerStartPauseBtn');
    const flipBtn = document.getElementById('timerFlipBtn');
    const circumference = 326.7;

    function refreshTimerUI() {
      countEl.textContent = `${timerState.remaining}s`;
      const ratio = timerState.remaining / total;
      arcEl.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
      arcEl.setAttribute('stroke', timerState.isTurnA ? '#D96B43' : '#45735F');
      bannerEl.textContent = pCopy(timerState.isTurnA ? pack.activity.playCueA : pack.activity.playCueB);
      bannerEl.classList.toggle('turn-b', !timerState.isTurnA);
      roundsEl.textContent = `Rounds practiced: ${timerState.rounds} · Tip: Let ${state.family.childName} tap “Switch Turn” when it chimes!`;
      startBtn.textContent = timerState.running ? 'Pause Timer' : 'Start Timer';
    }

    function flipTurn() {
      timerState.isTurnA = !timerState.isTurnA;
      timerState.remaining = total;
      timerState.rounds += 1;
      showToast(`Ding! ${pCopy(timerState.isTurnA ? pack.activity.playCueA : pack.activity.playCueB)}`);
      refreshTimerUI();
    }

    startBtn.onclick = () => {
      if (timerState.running) {
        stopTurnTimer();
        refreshTimerUI();
        return;
      }
      timerState.running = true;
      refreshTimerUI();
      timerInterval = setInterval(() => {
        timerState.remaining -= 1;
        if (timerState.remaining <= 0) {
          flipTurn();
        } else {
          refreshTimerUI();
        }
      }, 1000);
    };

    flipBtn.onclick = () => flipTurn();
    refreshTimerUI();
  }

  // ==================== VIEW 3: KIDS HOME ====================
  function renderKidsHome() {
    document.getElementById('kidsGreeting').textContent = `${state.family.childName}’s Story Shelf`;
    const approved = state.skillPacks.filter((p) => p.approvedForKidsHome);
    const shelf = document.getElementById('kidsShelf');

    if (!approved.length) {
      shelf.innerHTML = `<div class="card">No stories approved yet. Open any Skill Pack in Parent Mode and tap “Approve for Kids Home”.</div>`;
      return;
    }

    const bgMap = { terracotta: '#FCECE5', sage: '#E6F2EC', amber: '#FDF3DF', plum: '#F1ECF6' };
    shelf.innerHTML = approved.map((p) => `
      <div class="kids-video-card" data-kids-play="${escapeHtml(p.id)}">
        <div class="kids-card-art" style="background:${bgMap[p.colorTheme] || '#FCECE5'};">
          ${renderIllustration(p.illustrationType, 128)}
        </div>
        <h3>${escapeHtml(p.scene.title)}</h3>
        <div style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(p.scene.durationLabel)}</div>
        <div class="kids-play-pill">▶ Watch Story</div>
      </div>
    `).join('');

    shelf.querySelectorAll('[data-kids-play]').forEach((card) => {
      card.onclick = () => {
        const pack = state.skillPacks.find((p) => p.id === card.dataset.kidsPlay);
        if (pack) {
          state.activePackId = pack.id;
          saveState();
          openTheater(pack);
        }
      };
    });
  }

  function setupParentHoldGate() {
    const btn = document.getElementById('holdExitBtn');
    const fill = document.getElementById('holdExitFill');
    let holdTimer = null;
    let progress = 0;

    function startHold(e) {
      e.preventDefault();
      progress = 0;
      clearInterval(holdTimer);
      holdTimer = setInterval(() => {
        progress += 5;
        fill.style.width = `${progress}%`;
        if (progress >= 100) {
          clearInterval(holdTimer);
          fill.style.width = '0%';
          showToast('Returned to Parent Mode');
          switchView('today');
        }
      }, 65);
    }

    function cancelHold() {
      clearInterval(holdTimer);
      fill.style.width = '0%';
    }

    btn.addEventListener('mousedown', startHold);
    btn.addEventListener('touchstart', startHold, { passive: false });
    ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach((evt) =>
      btn.addEventListener(evt, cancelHold)
    );
  }

  // ==================== THEATER MODE + YOUTUBE IFRAME API CURTAIN GUARD ====================
  let theaterInterval = null;
  let ytPollInterval = null;
  let ytPlayer = null;
  let ytApiLoaded = false;
  let theaterPack = null;
  let theaterPct = 0;
  let pausedOnce = false;

  const theaterStoryCaptions = [
    '“Bear really wants the red truck right now…”',
    '“Waiting makes Bear’s tummy feel wiggly!”',
    '“Pip sets the little sun timer so Bear knows his turn is coming.”',
    '“Ding! Pip hands the truck over with two hands. Bear beams!”'
  ];

  function ensureYouTubeApi(callback) {
    if (window.YT && window.YT.Player) {
      callback();
      return;
    }
    window.onYouTubeIframeAPIReady = () => {
      ytApiLoaded = true;
      callback();
    };
    if (!ytApiLoaded && !document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }

  function destroyYouTubePlayer() {
    clearInterval(ytPollInterval);
    if (ytPlayer && typeof ytPlayer.destroy === 'function') {
      try { ytPlayer.destroy(); } catch (_) {}
    }
    ytPlayer = null;
  }

  function mountYouTubeScene(videoId, startSec, endSec) {
    destroyYouTubePlayer();
    clearInterval(theaterInterval);
    showTheaterOverlay('none');

    document.getElementById('theaterSimCanvas').style.display = 'none';
    const mount = document.getElementById('youtubeIframeMount');
    mount.style.display = 'block';
    mount.innerHTML = '<div id="ytPlayerContainer" style="width:100%;height:100%;"></div>';

    const sliceStart = Number(startSec) || 0;
    const sliceEnd = Math.max(sliceStart + 20, Number(endSec) || (sliceStart + 120));
    const midPointSec = sliceStart + Math.round((sliceEnd - sliceStart) * 0.5);

    ensureYouTubeApi(() => {
      ytPlayer = new window.YT.Player('ytPlayerContainer', {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId,
        playerVars: {
          autoplay: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          start: sliceStart,
          end: sliceEnd
        },
        events: {
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.ENDED && state.family.curtainGuardEnabled) {
              triggerCurtainDown();
            }
          }
        }
      });

      // Poll every 300ms to drop Curtain 1.5s before endSec (blocking YouTube related videos!)
      ytPollInterval = setInterval(() => {
        if (!ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
        const t = ytPlayer.getCurrentTime();
        const pct = Math.max(0, Math.min(100, Math.round(((t - sliceStart) / (sliceEnd - sliceStart)) * 100)));
        document.getElementById('theaterProgressFill').style.width = `${pct}%`;
        document.getElementById('theaterTimeReadout').textContent = `YouTube Scene · ${Math.floor(t)}s / ${sliceEnd}s`;

        if (!pausedOnce && t >= midPointSec) {
          pausedOnce = true;
          try { ytPlayer.pauseVideo(); } catch (_) {}
          showTheaterOverlay('pause');
          return;
        }

        if (state.family.curtainGuardEnabled && t >= sliceEnd - 1.5) {
          try { ytPlayer.pauseVideo(); } catch (_) {}
          triggerCurtainDown();
        }
      }, 300);
    });
  }

  function openTheater(pack) {
    theaterPack = pack;
    theaterPct = 0;
    pausedOnce = false;
    clearInterval(theaterInterval);
    destroyYouTubePlayer();

    document.getElementById('theaterSliceTag').textContent = `Scene ${pack.scene.startLabel} – ${pack.scene.endLabel}`;
    document.getElementById('theaterTitle').textContent = pack.scene.title;
    document.getElementById('theaterBeforeLine').textContent = pCopy(pack.scene.beforeLine);
    document.getElementById('theaterAdTip').textContent = state.family.adBufferEnabled
      ? `Ad Guard: ${pack.scene.parentPrepTip}`
      : 'Ready to play selected scene.';
    document.getElementById('theaterPausePrompt').textContent = pCopy(pack.scene.pausePrompt);
    document.getElementById('theaterAfterQuestion').textContent = pCopy(pack.scene.afterQuestion);
    document.getElementById('theaterSceneArt').innerHTML = renderIllustration(pack.illustrationType, 165);
    document.getElementById('theaterSubtitle').textContent = theaterStoryCaptions[0];
    document.getElementById('theaterProgressFill').style.width = '0%';
    document.getElementById('theaterPauseMarker').style.left = `${pack.scene.pauseAtPercent || 50}%`;
    document.getElementById('theaterTimeReadout').textContent = `Ready · ${pack.scene.durationLabel}`;

    document.getElementById('youtubeIframeMount').style.display = 'none';
    document.getElementById('youtubeIframeMount').innerHTML = '';
    document.getElementById('theaterSimCanvas').style.display = 'flex';

    showTheaterOverlay(state.family.adBufferEnabled ? 'prep' : 'none');
    document.getElementById('theaterModal').classList.add('open');

    if (!state.family.adBufferEnabled) {
      startActiveScene();
    }
  }

  function showTheaterOverlay(which) {
    document.getElementById('theaterPrepOverlay').classList.toggle('visible', which === 'prep');
    document.getElementById('theaterPauseOverlay').classList.toggle('visible', which === 'pause');
    document.getElementById('theaterCurtainOverlay').classList.toggle('visible', which === 'curtain');
  }

  function startActiveScene() {
    if (theaterPack && theaterPack.scene.youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(theaterPack.scene.youtubeId)) {
      mountYouTubeScene(theaterPack.scene.youtubeId, theaterPack.scene.startSec || 0, theaterPack.scene.endSec || 130);
      return;
    }
    startSimulatedScene();
  }

  function startSimulatedScene() {
    showTheaterOverlay('none');
    clearInterval(theaterInterval);
    theaterInterval = setInterval(() => {
      theaterPct += 4;
      if (theaterPct > 100) theaterPct = 100;
      document.getElementById('theaterProgressFill').style.width = `${theaterPct}%`;
      const captionIdx = Math.min(3, Math.floor(theaterPct / 26));
      document.getElementById('theaterSubtitle').textContent = theaterStoryCaptions[captionIdx];
      document.getElementById('theaterTimeReadout').textContent = `Playing selected scene · ${theaterPct}%`;

      if (!pausedOnce && theaterPct >= (theaterPack.scene.pauseAtPercent || 50)) {
        pausedOnce = true;
        clearInterval(theaterInterval);
        showTheaterOverlay('pause');
        return;
      }

      if (theaterPct >= 96) {
        clearInterval(theaterInterval);
        triggerCurtainDown();
      }
    }, 320);
  }

  function triggerCurtainDown() {
    clearInterval(theaterInterval);
    clearInterval(ytPollInterval);
    if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
      try { ytPlayer.pauseVideo(); } catch (_) {}
    }
    document.getElementById('theaterProgressFill').style.width = '100%';
    document.getElementById('theaterTimeReadout').textContent = 'Curtain dropped 1.5s before end · Related videos hidden';
    if (theaterPack) {
      ensureBeatStatus(theaterPack.id)[1] = true;
      saveState();
    }
    showTheaterOverlay('curtain');
  }

  function closeTheater() {
    clearInterval(theaterInterval);
    destroyYouTubePlayer();
    document.getElementById('youtubeIframeMount').innerHTML = '';
    document.getElementById('theaterModal').classList.remove('open');
  }

  // ==================== PRINTABLE WORKSHEET ====================
  function openWorksheet(pack) {
    const ws = pack.worksheet;
    document.getElementById('worksheetContent').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--border);padding-bottom:10px;margin-bottom:14px;">
        <div>
          <div style="font-size:0.75rem;font-weight:800;color:var(--terracotta-dark);text-transform:uppercase;">KidCurator AI · Offline Practice Sheet</div>
          <h2 style="font-family:var(--font-serif);margin:2px 0 0;">${escapeHtml(ws.title)}</h2>
        </div>
        <div style="text-align:right;font-size:0.82rem;color:var(--ink-muted);">
          <strong>${escapeHtml(state.family.childName)}</strong> (Age ${state.family.childAge})
        </div>
      </div>

      <p style="margin:0 0 10px;color:var(--ink-muted);">${escapeHtml(ws.subtitle)}</p>
      <div class="callout sage">
        <span class="callout-label">Our Family Magic Phrase</span>
        <strong>${escapeHtml(pCopy(ws.magicPhrase))}</strong>
      </div>

      <h4 style="margin:16px 0 6px;">Cut-Out Visual Cue Cards (Tape to Fridge or Play Bin)</h4>
      <div class="ws-cards-grid">
        ${ws.visualCards.map((c) => `
          <div class="ws-card">
            <strong style="display:block;font-size:1rem;margin-bottom:4px;">${escapeHtml(c.label)}</strong>
            <span style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(c.hint)}</span>
          </div>
        `).join('')}
      </div>

      <div style="text-align:center;margin-top:18px;padding-top:14px;border-top:1px dashed var(--border);">
        <strong>Color or Sticker 1 Star Each Time We Practice!</strong>
        <div class="ws-stars">
          ${Array.from({ length: ws.starsGoal || 4 }).map(() => `<div class="ws-star">★</div>`).join('')}
        </div>
      </div>
    `;
    document.getElementById('worksheetModal').classList.add('open');
  }

  // ==================== VIEW 4: COMMUNITY FIELD NOTES ====================
  function renderCommunity() {
    const filters = [
      { key: 'all', label: 'All Skills' },
      { key: 'taking-turns', label: 'Taking Turns' },
      { key: 'waiting-calmly', label: 'Waiting Calmly' },
      { key: 'big-feelings', label: 'Big Feelings' },
      { key: 'helping-tidy', label: 'Toy Cleanup' }
    ];

    const filterRow = document.getElementById('communityFilters');
    filterRow.innerHTML = filters.map((f) => `
      <button type="button" class="filter-pill ${state.communityFilter === f.key ? 'active' : ''}" data-filter="${f.key}">${f.label}</button>
    `).join('');

    filterRow.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.onclick = () => {
        state.communityFilter = btn.dataset.filter;
        renderCommunity();
      };
    });

    const notes = state.fieldNotes.filter((n) =>
      state.communityFilter === 'all' || n.skillSlug === state.communityFilter
    );

    const listEl = document.getElementById('fieldNotesList');
    listEl.innerHTML = notes.map((n) => {
      const isSaved = state.family.savedTweaks.some((t) => t.id === n.id);
      return `
        <article class="field-note-card">
          <div class="note-meta">
            <div><strong>${escapeHtml(n.parentName)}</strong> · Parent of a ${n.childAge}-year-old</div>
            <div style="display:flex;gap:6px;">
              <span class="tag tag-terracotta">${escapeHtml(n.skillLabel)}</span>
              <span class="tag tag-sage">${escapeHtml(n.outcomeTag)}</span>
            </div>
          </div>
          <div style="font-size:0.86rem;color:var(--ink-muted);"><strong>Situation:</strong> ${escapeHtml(n.situation)}</div>
          <div class="note-tweak"><strong>What worked:</strong> ${escapeHtml(n.tweak)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" data-helpful="${escapeHtml(n.id)}">
              ${n.helpfulClicked ? '♥' : '♡'} Helpful (${n.helpful})
            </button>
            <button type="button" class="btn btn-sm ${isSaved ? 'btn-sage' : 'btn-secondary'}" data-save-tweak="${escapeHtml(n.id)}">
              ${isSaved ? '✓ Saved to My Plan' : '+ Save Tweak to Plan'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('[data-helpful]').forEach((btn) => {
      btn.onclick = () => {
        const note = state.fieldNotes.find((n) => n.id === btn.dataset.helpful);
        if (!note) return;
        note.helpfulClicked = !note.helpfulClicked;
        note.helpful += note.helpfulClicked ? 1 : -1;
        saveState();
        if (note.dbId && note.helpfulClicked) {
          apiPost('./api/notes.php', { action: 'helpful', noteId: note.dbId });
        }
        renderCommunity();
      };
    });

    listEl.querySelectorAll('[data-save-tweak]').forEach((btn) => {
      btn.onclick = () => {
        const note = state.fieldNotes.find((n) => n.id === btn.dataset.saveTweak);
        if (!note) return;
        const exists = state.family.savedTweaks.some((t) => t.id === note.id);
        if (!exists) {
          state.family.savedTweaks.push(note);
          saveState();
          showToast('Saved tweak into Beat 2 of your matching Skill Pack!');
        } else {
          state.family.savedTweaks = state.family.savedTweaks.filter((t) => t.id !== note.id);
          saveState();
          showToast('Removed tweak from plan.');
        }
        renderCommunity();
      };
    });
  }

  // ==================== VIEW 5: FAMILY, AUTH & SYSTEM HEALTH ====================
  let authMode = 'login';

  function renderFamily() {
    document.getElementById('childNameInput').value = state.family.childName;
    document.getElementById('childAgeInput').value = String(state.family.childAge);
    document.getElementById('toggleAdBuffer').checked = state.family.adBufferEnabled;
    document.getElementById('toggleCurtainGuard').checked = state.family.curtainGuardEnabled;
    document.getElementById('momentsCountBadge').textContent = `${state.family.momentsPracticed} moments`;

    const statusPill = document.getElementById('backendStatusPill');
    if (backend.systemStatus.dbConnected) {
      statusPill.textContent = 'Hostinger Live';
      statusPill.className = 'tag tag-sage';
    } else {
      statusPill.textContent = IS_HTTP ? 'Needs config.php' : 'Local Preview';
      statusPill.className = 'tag tag-amber';
    }

    const signedIn = !!backend.user;
    document.getElementById('accountSignedOut').style.display = signedIn ? 'none' : 'block';
    document.getElementById('accountSignedIn').style.display = signedIn ? 'block' : 'none';
    if (signedIn) {
      document.getElementById('signedInName').textContent = backend.user.displayName;
      document.getElementById('signedInEmail').textContent = backend.user.email;
    }

    const s = backend.systemStatus;
    document.getElementById('systemHealthBar').innerHTML = `
      <span class="tag ${s.dbConnected ? 'tag-sage' : ''}">${s.dbConnected ? '✓' : '○'} MySQL</span>
      <span class="tag ${s.geminiConfigured ? 'tag-sage' : ''}">${s.geminiConfigured ? '✓' : '○'} Gemini AI</span>
      <span class="tag ${s.youtubeConfigured ? 'tag-sage' : ''}">${s.youtubeConfigured ? '✓' : '○'} YouTube API</span>
    `;

    const logEl = document.getElementById('checkinLogList');
    logEl.innerHTML = state.family.checkinLog.map((item) => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border);font-size:0.89rem;">
        <div style="display:flex;justify-content:space-between;">
          <strong>${escapeHtml(item.skillTitle)}</strong>
          <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(item.date)}</span>
        </div>
        <div style="color:var(--ink-muted);margin-top:2px;">${escapeHtml(item.note)}</div>
      </div>
    `).join('');
  }

  // ==================== INIT ====================
  function init() {
    updateHeader();
    renderToday();
    setupParentHoldGate();
    bootstrapFromHostinger();

    if ('serviceWorker' in navigator && IS_HTTP) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('headerChildPill').addEventListener('click', () => switchView('family'));

    document.getElementById('concernForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('concernInput');
      const val = input.value;
      input.value = '';
      generateCustomPlan(val);
    });

    document.querySelectorAll('[data-prompt]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('concernInput').value = chip.dataset.prompt;
        generateCustomPlan(chip.dataset.prompt);
      });
    });

    // Theater Mode buttons
    document.getElementById('closeTheaterBtn').onclick = closeTheater;
    document.getElementById('startSceneBtn').onclick = startActiveScene;
    document.getElementById('resumeSceneBtn').onclick = () => {
      showTheaterOverlay('none');
      if (ytPlayer && typeof ytPlayer.playVideo === 'function') {
        try { ytPlayer.playVideo(); } catch (_) {}
      } else {
        startSimulatedScene();
      }
    };
    document.getElementById('jumpToPauseBtn').onclick = () => {
      clearInterval(theaterInterval);
      if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
        try { ytPlayer.pauseVideo(); } catch (_) {}
      }
      pausedOnce = true;
      theaterPct = theaterPack ? (theaterPack.scene.pauseAtPercent || 50) : 50;
      document.getElementById('theaterProgressFill').style.width = `${theaterPct}%`;
      showTheaterOverlay('pause');
    };
    document.getElementById('jumpToCurtainBtn').onclick = triggerCurtainDown;
    document.getElementById('replaySceneBtn').onclick = () => {
      theaterPct = 0;
      pausedOnce = false;
      startActiveScene();
    };
    document.getElementById('handoffToOfflineBtn').onclick = () => {
      closeTheater();
      state.activeBeat = 2;
      saveState();
      showToast('Screen closed! Starting your 5-minute offline game.');
      switchView('plan');
    };

    document.getElementById('loadYoutubeIdBtn').onclick = () => {
      const id = document.getElementById('customYoutubeIdInput').value.trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
        showToast('Enter a valid 11-character YouTube video ID');
        return;
      }
      pausedOnce = false;
      mountYouTubeScene(id, 10, 45);
      showToast('Loaded live YouTube IFrame API with 1.5s Curtain Guard!');
    };

    // Worksheet modal
    document.getElementById('closeWorksheetBtn').onclick = () =>
      document.getElementById('worksheetModal').classList.remove('open');
    document.getElementById('printWorksheetBtn').onclick = () => window.print();

    // Community Field Note posting
    document.getElementById('fieldNoteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const slug = document.getElementById('noteSkillSelect').value;
      const skillText = document.getElementById('noteSkillSelect').selectedOptions[0].textContent;
      const outcomeTag = document.getElementById('noteOutcomeSelect').value;
      const situation = document.getElementById('noteSituationInput').value.trim();
      const tweak = document.getElementById('noteTweakInput').value.trim();
      if (!situation || !tweak) return;

      const res = await apiPost('./api/notes.php', {
        action: 'create',
        skillSlug: slug,
        skillLabel: skillText,
        childAge: state.family.childAge,
        outcomeTag,
        situation,
        tweak,
        parentName: state.family.parentName
      });

      state.fieldNotes.unshift({
        id: res && res.dbId ? `db-${res.dbId}` : `fn-${Date.now()}`,
        dbId: res && res.dbId ? res.dbId : null,
        skillSlug: slug,
        skillLabel: skillText,
        parentName: `${state.family.parentName} (You)`,
        childAge: state.family.childAge,
        outcomeTag,
        situation,
        tweak,
        helpful: 1,
        helpfulClicked: true
      });
      saveState();
      e.target.reset();
      showToast('Field Note shared with other parents!');
      renderCommunity();
    });

    // Parent Auth toggles & submit
    function setAuthMode(mode) {
      authMode = mode;
      document.getElementById('authModeLoginBtn').classList.toggle('active', mode === 'login');
      document.getElementById('authModeRegisterBtn').classList.toggle('active', mode === 'register');
      document.getElementById('authDisplayName').style.display = mode === 'register' ? 'block' : 'none';
      document.getElementById('authSubmitBtn').textContent = mode === 'register' ? 'Create Free Account' : 'Sign In';
    }
    document.getElementById('authModeLoginBtn').onclick = () => setAuthMode('login');
    document.getElementById('authModeRegisterBtn').onclick = () => setAuthMode('register');

    document.getElementById('authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('authEmail').value.trim();
      const password = document.getElementById('authPassword').value;
      const displayName = document.getElementById('authDisplayName').value.trim() || state.family.parentName;
      const res = await apiPost('./api/auth.php', {
        action: authMode,
        email,
        password,
        displayName,
        childName: state.family.childName,
        childAge: state.family.childAge
      });
      if (!res) {
        showToast('Connect Hostinger MySQL (config.php) to enable live parent accounts.');
        return;
      }
      if (!res.ok) {
        showToast(res.error || 'Could not sign in.');
        return;
      }
      backend.user = res.user;
      state.family.parentName = res.user.displayName;
      saveState();
      e.target.reset();
      showToast(authMode === 'register' ? 'Parent account created!' : 'Signed in!');
      await bootstrapFromHostinger();
      renderFamily();
    });

    document.getElementById('logoutBtn').onclick = async () => {
      await apiPost('./api/auth.php', { action: 'logout' });
      backend.user = null;
      showToast('Signed out');
      renderFamily();
    };

    // Family profile & guardrails
    function persistProfile() {
      apiPost('./api/profile.php', {
        childName: state.family.childName,
        childAge: state.family.childAge,
        adBufferEnabled: state.family.adBufferEnabled,
        curtainGuardEnabled: state.family.curtainGuardEnabled
      });
    }

    document.getElementById('familyProfileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.family.childName = document.getElementById('childNameInput').value.trim() || 'Maya';
      state.family.childAge = Number(document.getElementById('childAgeInput').value) || 4;
      saveState();
      updateHeader();
      persistProfile();
      showToast(`Updated profile for ${state.family.childName} (Age ${state.family.childAge})`);
    });

    document.getElementById('toggleAdBuffer').addEventListener('change', (e) => {
      state.family.adBufferEnabled = e.target.checked;
      saveState();
      persistProfile();
      showToast('Saved YouTube Ad Buffer setting');
    });

    document.getElementById('toggleCurtainGuard').addEventListener('change', (e) => {
      state.family.curtainGuardEnabled = e.target.checked;
      saveState();
      persistProfile();
      showToast('Saved Scene-End Curtain setting');
    });

    document.getElementById('previewPlusBtn').addEventListener('click', () => {
      showToast('KidCurator Plus unlocks multi-child profiles, 30+ Skill Packs & custom printables.');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
