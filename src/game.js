/**
 * ============================================================================
 * MOTOR PRINCIPAL DO JOGO — OETR: MISSÃO MODERNIZA (RPG 2D Top-Down)
 * ============================================================================
 */
(function () {
  const { CONFIG, Audio, QR, Sprites, Maps, Dialogues, Minigames, Leaderboard, Arcade, Viewport } = window.OETR;
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // ==================== ELEMENTOS DE INTERFACE ====================
  const el = {
    appShell:      document.getElementById('app-shell'),
    stage:         document.getElementById('stage'),
    hudBar:        document.getElementById('hud-bar'),
    hudLocal:      document.getElementById('hud-local'),
    hudStatus:     document.getElementById('hud-status'),
    hudLevel:      document.getElementById('hud-level'),
    hudXpFill:     document.getElementById('hud-xp-fill'),
    hudObjective:  document.getElementById('hud-objective'),
    btnInventory:  document.getElementById('btn-inventory'),
    btnOverworld:  document.getElementById('btn-overworld'),
    btnTouchTog:   document.getElementById('btn-touch-toggle'),
    btnMute:       document.getElementById('btn-mute'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    barkBanner:    document.getElementById('bark-banner'),
    barkPortrait:  document.getElementById('bark-portrait'),
    barkText:      document.getElementById('bark-text'),
    owBar:         document.getElementById('overworld-bar'),
    owName:        document.getElementById('ow-name'),
    owDesc:        document.getElementById('ow-desc'),
    btnEnterReg:   document.getElementById('btn-enter-region'),
    dlgBox:        document.getElementById('dialogue-box'),
    dlgPortrait:   document.getElementById('dlg-portrait'),
    dlgSpeaker:    document.getElementById('dlg-speaker'),
    dlgText:       document.getElementById('dlg-text'),
    titleOverlay:  document.getElementById('title-overlay'),
    titleMain:     document.getElementById('title-main'),
    titleSub:      document.getElementById('title-sub'),
    titlePortraits:document.getElementById('title-portraits'),
    btnStart:      document.getElementById('btn-start-game'),
    modOverlay:    document.getElementById('moderniza-overlay'),
    btnModOk:      document.getElementById('btn-moderniza-ok'),
    tlOverlay:     document.getElementById('timelapse-overlay'),
    btnTlGo:       document.getElementById('btn-timelapse-go'),
    achOverlay:    document.getElementById('achievement-overlay'),
    achIcon:       document.getElementById('ach-icon'),
    achKicker:     document.getElementById('ach-kicker'),
    achTitle:      document.getElementById('ach-title'),
    achMeta:       document.getElementById('ach-meta'),
    achItem:       document.getElementById('ach-item'),
    achLevelup:    document.getElementById('ach-levelup'),
    btnAchCont:    document.getElementById('btn-ach-continue'),
    invOverlay:    document.getElementById('inventory-overlay'),
    invLevelText:  document.getElementById('inv-level-text'),
    invList:       document.getElementById('inv-list'),
    btnInvClose:   document.getElementById('btn-inv-close'),
    epOverlay:     document.getElementById('epilogue-overlay'),
    epQuote:       document.getElementById('ep-quote'),
    epResultsList: document.getElementById('ep-results-list'),
    epConsolidated:document.getElementById('ep-consolidated'),
    epMedalsList:  document.getElementById('ep-medals-list'),
    btnGoCredits:  document.getElementById('btn-go-credits'),
    credOverlay:   document.getElementById('credits-overlay'),
    credSpeech:    document.getElementById('credits-speech'),
    credThanks:    document.getElementById('credits-thanks-text'),
    credFooter:    document.getElementById('credits-footer'),
    btnReplay:     document.getElementById('btn-replay'),
    qrCanvas:      document.getElementById('qr-canvas'),
    qrCaption:     document.getElementById('qr-caption'),
    touchDeck:     document.getElementById('touch-deck'),
    joyBase:       document.getElementById('joystick-base'),
    joyKnob:       document.getElementById('joystick-knob'),
    btnAction:     document.getElementById('btn-action'),
    bossControls:  document.getElementById('boss-controls'),
    btnBossAction: document.getElementById('btn-boss-action'),
    fedControls:   document.getElementById('federacao-controls'),
    desktopTopBand:    document.getElementById('desktop-top-band'),
    desktopBottomBand: document.getElementById('desktop-bottom-band'),
    dtbBadge:          document.getElementById('dtb-badge'),
    dtbTitle:          document.getElementById('dtb-title'),
    dtbHint:           document.getElementById('dtb-hint'),
    dtbProgressWrap:   document.getElementById('dtb-progress-wrap'),
    dtbMetric:         document.getElementById('dtb-metric'),
    dtbFill:           document.getElementById('dtb-fill'),

    // Elementos do Modo Arcade
    storyHudLeft:       document.getElementById('story-hud-left'),
    storyHudSeals:      document.getElementById('story-hud-seals'),
    storyTrainingBadge: document.getElementById('story-training-badge'),
    arcadeHud:          document.getElementById('arcade-hud'),
    arcTimer:           document.getElementById('arc-timer'),
    arcScore:           document.getElementById('arc-score'),
    arcCombo:           document.getElementById('arc-combo'),
    arcLives:           document.getElementById('arc-lives'),
    arcTrainingBadge:   document.getElementById('arc-training-badge'),
    arcStage:           document.getElementById('arc-stage'),
    arcGoal:            document.getElementById('arc-goal'),
    arcAntistallWrap:   document.getElementById('arc-antistall-wrap'),
    arcAntistallFill:   document.getElementById('arc-antistall-fill'),
    btnStartArcade:     document.getElementById('btn-start-arcade'),
    arcadeCtaLabel:     document.getElementById('arcade-cta-label'),
    arcadeChancesBadge: document.getElementById('arcade-chances-badge'),
    btnOpenRanking:     document.getElementById('btn-open-ranking'),
    titleReceiptBar:    document.getElementById('title-receipt-bar'),
    titleReceiptCode:   document.getElementById('title-receipt-code'),
    titleReceiptNick:   document.getElementById('title-receipt-nick'),
    btnTitleCopyReceipt:document.getElementById('btn-title-copy-receipt'),
    titleTrainingNotice:document.getElementById('title-training-notice'),
    titleRemoteError:   document.getElementById('title-remote-error'),
    titleRemoteErrorMsg:document.getElementById('title-remote-error-msg'),
    btnTitleRetryRemote:document.getElementById('btn-title-retry-remote'),
    btnTitlePlayTraining:document.getElementById('btn-title-play-training'),
    arcFlashOverlay:    document.getElementById('arcade-flash-overlay'),
    arcFlashStatus:     document.getElementById('arc-flash-status'),
    arcFlashBonus:      document.getElementById('arc-flash-bonus'),
    arcFlashNextTitle:  document.getElementById('arc-flash-next-title'),
    arcFlashNextGoal:   document.getElementById('arc-flash-next-goal'),
    arcResultOverlay:   document.getElementById('arcade-result-overlay'),
    arcResHeader:       document.getElementById('arc-res-header'),
    arcResTrainingBanner: document.getElementById('arc-res-training-banner'),
    arcResStats:        document.getElementById('arc-res-stats'),
    arcNicknameForm:    document.getElementById('arc-nickname-form'),
    arcNicknameInput:   document.getElementById('arc-nickname-input'),
    btnArcSubmitScore:  document.getElementById('btn-arc-submit-score'),
    arcSaveErrorBox:    document.getElementById('arc-save-error-box'),
    arcSaveErrorMsg:    document.getElementById('arc-save-error-msg'),
    btnArcRetrySave:    document.getElementById('btn-arc-retry-save'),
    arcReceiptBox:      document.getElementById('arc-receipt-box'),
    arcReceiptCode:     document.getElementById('arc-receipt-code'),
    arcReceiptNick:     document.getElementById('arc-receipt-nick'),
    btnCopyReceipt:     document.getElementById('btn-copy-receipt'),
    arcReceiptRank:     document.getElementById('arc-receipt-rank'),
    arcLeaderboardList: document.getElementById('arc-leaderboard-list'),
    btnArcReplay:       document.getElementById('btn-arc-replay'),
    btnArcMenu:         document.getElementById('btn-arc-menu'),
  };

  // ==================== INVENTÁRIO & NÍVEIS RPG ====================
  const INVENTORY_CATALOG = [
    { id: 'cafe',       icon: '☕', name: 'Café da RAC',                    desc: 'Item inicial. Mantém o foco para conduzir a RAC OETR 2026.' },
    { id: 'plano',      icon: '📋', name: 'Plano Pós-DL (Mai/2026)',        desc: 'Virada pós-1º sem: novos contratos e gestão no ProcessFlow.' },
    { id: 'bolandeira', icon: '🌊', name: 'Selo OETR-1 (Cons. Bolandeira)', desc: 'Evidência 1/4: 72,92 km lavados (182,3%) e IRE 23,6 h/SS.' },
    { id: 'piraja',     icon: '🔧', name: 'Selo OETR-3 (Hydrossistem)',     desc: 'Evidência 2/4: 93,96 km (234,9%), IVRE 4,86 e EEE Pedrinhas.' },
    { id: 'federacao',  icon: '🏘️', name: 'Selo OETR-2 (Consórcio EL)',     desc: 'Evidência 3/4: ISE 6,74, SRP 96,1%, IRE 13,6h e 48,99 km.' },
    { id: 'cabula',     icon: '⏱️', name: 'Selo OETR-4 (Consórcio EL)',     desc: 'Evidência 4/4: IRE 7,7 h/SS, SRP 99,2%, Ribeira e Grade PVC.' },
    { id: 'nota',       icon: '📜', name: 'Nota Técnica RAC OETR 2026',     desc: 'Consolidado: 247,8 km, IRE 17,8h, SRP 99,4% e SLA 82%.' },
  ];

  const LEVELS = [
    'Lv. 1 — 1º Semestre: Efeito Dominó',
    'Lv. 2 — Saída da DL em Tração',
    'Lv. 3 — Fluxo & IVRE em Alta',
    'Lv. 4 — Sintonia Rede & Ramal',
    'Lv. 5 — Pronta p/ Nota Técnica',
    'Lv. MAX — RAC OETR 2026 Aprovada! 🏆',
  ];

  const MEDAL_INFO = [
    { key: 'hidrojato',  label: '💧 Hidrojato 247,8 km' },
    { key: 'fluxo',      label: '🔧 Fluxo & IVRE' },
    { key: 'retrabalho', label: '🎯 Rede & Ramal' },
    { key: 'relampago',  label: '⚡ Líder IRE 7,7h' },
    { key: 'imune',      label: '🛡️ Dados Rastreáveis' },
  ];

  const MISSION_ORDER = ['bolandeira', 'piraja', 'federacao', 'cabula'];

  function getCharShort(id, fallback) {
    const c = typeof CONFIG !== 'undefined' && CONFIG && CONFIG.characters && CONFIG.characters[id];
    return (c && c.short) || fallback || id;
  }

  // ==================== ESTADO GLOBAL DO JOGO ====================
  function createInitialState() {
    return {
      scene: 'TITLE',
      modernizaAlert: false,
      racDone: false,
      completed: { bolandeira: false, piraja: false, federacao: false, cabula: false },
      hasNotaTecnica: false,
      bossDefeated: false,
      racClosingPlayed: false,
      inventory: { cafe: true },
      medals: { hidrojato: false, fluxo: false, retrabalho: false, relampago: false, imune: false },
      overworldSelected: 'bolandeira',
      get completedCount() {
        return MISSION_ORDER.filter(k => this.completed[k]).length;
      },
      get allMissionsDone() {
        return this.completedCount === 4;
      },
      get nextMissionId() {
        return MISSION_ORDER.find(k => !this.completed[k]) || 'rio_vermelho';
      },
      get levelIndex() {
        if (this.bossDefeated) return 5;
        return this.completedCount;
      },
    };
  }

  let state = createInitialState();
  let activeMinigame = null;
  let time = 0;

  // Estado da corrida Arcade
  let arcadeRun = null;
  let arcadeBgTimer = null;
  let arcadeSummary = null;
  let arcadeSavedEntryId = null;
  let arcadeLastReceiptCode = null;
  let arcadeStarting = false;
  let openedWithSceneParam = false;
  let arcadeLastWallMs = 0;
  let arcadeHiddenStartMs = 0;
  let lastBlurRecordedAt = 0;

  function isCoarseTouchDevice() {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      return true;
    }
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      return false;
    }
    return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  }

  function detectPlatform() {
    return (isCoarseTouchDevice() || window.innerWidth <= 540) ? 'mobile' : 'desktop';
  }

  function bindTap(target, handler) {
    if (!target) return () => {};
    let lastPointerTs = 0;
    const onPointerDown = (e) => {
      lastPointerTs = performance.now();
      handler(e);
    };
    const onTouchStart = (e) => {
      if (performance.now() - lastPointerTs < 80) {
        return;
      }
      handler(e);
    };
    target.addEventListener('pointerdown', onPointerDown);
    target.addEventListener('touchstart', onTouchStart, { passive: true });
    return () => {
      target.removeEventListener('pointerdown', onPointerDown);
      target.removeEventListener('touchstart', onTouchStart);
    };
  }

  // Constantes de ritmo calibradas (~20-25% mais calmas mantendo fluidez)
  const TYPEWRITER_CHAR_SEC = 0.024;
  const CELEBRATION_CREDIT_SEC = 4.2;
  const BARK_DEFAULT_SEC = 4.6;
  const FLOATING_TEXT_LIFE_SEC = 1.65;

  // Jogadora (Gerente da OETR) com suavização de velocidade, caminhada e corrida (Shift / Cabula / Boss)
  const player = {
    x: 112, y: 245, vx: 0, vy: 0, dir: 'right',
    frame: 0, walkTimer: 0, lastStepCol: 0, speed: 138, running: false, celebrating: false,
  };

  // Câmera adaptativa & viewport (Desktop 800x450 preservado; Mobile com zoom 1:1)
  const camera = { x: 0, y: 0 };
  const initialTouch = isCoarseTouchDevice();
  let vpLayout = Viewport
    ? Viewport.computeViewportLayout({ cssW: 800, cssH: 450, innerW: 1280, innerH: 720, scene: 'TITLE', dpr: 1, isTouchDevice: initialTouch })
    : { mode: 'desktop', sceneKind: 'celebration', isPortrait: false, isLandscapeMobile: false, isDesktop: true, isTouchDevice: initialTouch, dpr: 1, screenW: 800, screenH: 450, canvasW: 800, canvasH: 450, renderScaleX: 1, renderScaleY: 1, viewW: 800, viewH: 450, worldScale: 1 };

  let lastDesktopBandW = 0;
  let lastBandsLayoutKey = '';
  let lastTopBandCache = { badge: null, title: null, hint: null, showProgress: null, metric: null, pct: null, tone: null };
  let lastActionLabelCache = { label: null, bossText: null };
  let lastShowBossControl = null;

  function syncBossControlsVisibility(showBoss) {
    if (!el.bossControls) return;
    const next = !!showBoss;
    if (lastShowBossControl !== next) {
      el.bossControls.classList.toggle('hidden', !next);
      lastShowBossControl = next;
    }
  }
  let lastArcadeHudCache = {
    clock: null, danger: null, score: null, combo: null, hot: null,
    lives: null, trainingHidden: null, stage: null, goal: null,
    antiStallHidden: null, antiStallPct: null,
  };
  let lastHudCache = {
    inTitle: null, isArcadeUI: null, storyTrainingHidden: null,
    showTouch: null, mgActive: null, showBoss: null, canBackMap: null,
    loc: null, status: null, cls: null, obj: null, level: null, xpPct: null,
    seals: { bolandeira: null, piraja: null, federacao: null, cabula: null },
  };
  let vpSyncRafId = 0;
  let vpSyncSnapPending = false;

  function scheduleViewportSync(snapCamera = false) {
    if (snapCamera) vpSyncSnapPending = true;
    if (vpSyncRafId) return;
    vpSyncRafId = requestAnimationFrame(() => {
      vpSyncRafId = 0;
      const snap = vpSyncSnapPending;
      vpSyncSnapPending = false;
      syncViewport(snap);
    });
  }

  function updateDesktopBandWidth() {
    if (!el.appShell || !vpLayout || !vpLayout.isDesktop || !el.stage) return;
    const isShort = window.innerHeight <= 580;
    const availW = Math.max(320, window.innerWidth - (isShort ? 16 : 20));
    const stageRect = el.stage.getBoundingClientRect();
    const stageW = stageRect.width > 0 ? Math.round(stageRect.width) : availW;
    const targetCap = Math.min(availW, 1360);
    const bandW = Math.min(availW, Math.max(stageW, targetCap));
    if (bandW !== lastDesktopBandW) {
      lastDesktopBandW = bandW;
      el.appShell.style.setProperty('--desktop-band-w', `${bandW}px`);
    }
  }

  function syncDesktopBandsLayout(layout) {
    if (!el.appShell) return false;
    const isDesktop = !!(layout && layout.isDesktop);
    const inTitle = state.scene === 'TITLE';
    const showBands = isDesktop && !inTitle;
    const compact = isDesktop && window.innerHeight <= 820;
    const short = isDesktop && window.innerHeight <= 580;
    const layoutKey = `${isDesktop ? 1 : 0}|${showBands ? 1 : 0}|${compact ? 1 : 0}|${short ? 1 : 0}`;
    if (layoutKey === lastBandsLayoutKey) {
      return false;
    }
    lastBandsLayoutKey = layoutKey;

    el.appShell.classList.toggle('desktop-mode', isDesktop);
    el.appShell.classList.toggle('mobile-mode', !isDesktop);
    el.appShell.classList.toggle('desktop-compact', compact);
    el.appShell.classList.toggle('desktop-short', short);

    if (el.desktopTopBand) el.desktopTopBand.classList.toggle('hidden', !showBands);
    if (el.desktopBottomBand) el.desktopBottomBand.classList.toggle('hidden', !showBands);

    const targetParent = (isDesktop && el.desktopBottomBand) ? el.desktopBottomBand : el.stage;
    if (targetParent) {
      [el.barkBanner, el.owBar, el.dlgBox, el.fedControls, el.bossControls].forEach(node => {
        if (node && node.parentElement !== targetParent) {
          targetParent.appendChild(node);
        }
      });
    }

    if (isDesktop) {
      updateDesktopBandWidth();
    }
    return true;
  }

  function updateDesktopTopBand() {
    if (!el.desktopTopBand || !vpLayout || !vpLayout.isDesktop || state.scene === 'TITLE') return;

    const barkVisible = !!(el.barkBanner && !el.barkBanner.classList.contains('hidden'));
    const dlgVisible = !!(el.dlgBox && !el.dlgBox.classList.contains('hidden'));
    const bottomHasMessage = barkVisible || dlgVisible;

    let badge = 'MISSÃO';
    let title = '';
    let hint = '';
    let showProgress = false;
    let metric = '';
    let pct = 0;
    let tone = 'info';

    const mg = activeMinigame && activeMinigame.state ? activeMinigame.state : null;
    if (mg && mg.name === 'bolandeira') {
      const doneVal = mg.isArcade ? mg.perfectHits : mg.cleanedCount;
      pct = Math.round((doneVal / mg.pvs.length) * 100);
      badge = mg.isArcade ? '💧 HIDROJATO ARCADE' : '💧 REDES LAVADAS';
      title = mg.isArcade ? 'ACERTOS VERDES • BOLANDEIRA' : 'REDES LAVADAS • BOLANDEIRA';
      hint = bottomHasMessage
        ? ''
        : (mg.activePv
          ? '[ESPAÇO] ou clique na faixa verde!'
          : 'Aproxime-se ou clique em um PV');
      showProgress = true;
      metric = `${doneVal}/${mg.pvs.length} (${pct}%)`;
      tone = pct >= 100 ? 'ok' : 'info';
    } else if (mg && mg.name === 'piraja') {
      const pPct = Math.min(100, Math.round(mg.pressure));
      badge = mg.isArcade ? '🔧 PIRAJÁ ARCADE' : '🔧 IVRE — PIRAJÁ';
      title = `CIRCUITO ${mg.circuitIdx + 1}/2 • HYDROSSISTEM`;
      hint = bottomHasMessage ? '' : 'Clique ou Setas + [ESPAÇO] nos canos';
      showProgress = true;
      metric = `Pressão ${pPct}% · IVRE ${mg.ivreScore}%`;
      pct = pPct;
      tone = pPct >= 75 ? 'danger' : (pPct >= 45 ? 'warn' : 'ok');
    } else if (mg && mg.name === 'federacao') {
      const sel = mg.selectedCall;
      const hasOpen = mg.calls.some(c => !c.resolved);
      badge = mg.isArcade ? '🏘️ FEDERAÇÃO ARCADE' : '🏘️ INDICADOR ISE';
      title = mg.isArcade
        ? `CHAMADOS: ${mg.resolvedTotal}/${mg.totalQuota} • ONDA ${mg.waveIdx + 1}/3`
        : `ONDA ${mg.waveIdx + 1}/3 • REDES & RAMAIS`;
      if (bottomHasMessage) {
        hint = '';
      } else if (sel && !sel.resolved) {
        hint = `📢 "${sel.label}"`;
      } else {
        hint = hasOpen ? 'Clique no chamado ou [ESPAÇO]' : '✅ Onda concluída!';
      }
      showProgress = true;
      metric = `ISE ${mg.iseLevel}%`;
      pct = Math.max(0, Math.min(100, mg.iseLevel));
      tone = mg.iseLevel <= 25 ? 'ok' : 'warn';
    } else if (mg && mg.name === 'cabula') {
      const stepNames = ['1. TERMINAL', '2. PROGRAMAÇÃO', '3. ENTREGA SS'];
      if (mg.isArcade) {
        badge = '⏱️ CABULA ARCADE';
        title = `PASSO ${mg.step + 1}/3: ${stepNames[mg.step]}`;
        hint = bottomHasMessage ? '' : 'Desvie e use ⚡ DASH [ESPAÇO]';
        showProgress = true;
        metric = `🏁 ROTA: ${mg.step}/3`;
        pct = Math.round((mg.step / 3) * 100);
        tone = 'ok';
      } else {
        const ratio = Math.min(1, mg.timer / mg.targetLimit);
        badge = '⏱️ INDICADOR IRE';
        title = `SS #0${mg.ssIndex + 1}/3 • ${stepNames[mg.step]}`;
        hint = bottomHasMessage ? '' : 'Terminal → Prog. → Entrega SS!';
        showProgress = true;
        metric = `⏱️ IRE: ${mg.timer.toFixed(1)}s`;
        pct = Math.round(ratio * 100);
        tone = ratio < 0.72 ? 'ok' : (ratio < 1 ? 'warn' : 'danger');
      }
    } else if (mg && mg.name === 'boss') {
      const prog = Math.max(0, Math.min(1, (player.x - 60) / (580 - 60)));
      const atDesk = player.x >= 578 && Math.abs(player.y - 242) < 92;
      badge = mg.isArcade ? '📜 BOSS ARCADE' : '📜 BOSS FINAL';
      title = mg.isArcade
        ? `PROTOCOLO ${mg.protocolsDone}/3 NA MESA`
        : 'PROTOCOLE A NOTA TÉCNICA!';
      hint = bottomHasMessage
        ? ''
        : (atDesk
          ? 'Na mesa! [ESPAÇO] para carimbar'
          : 'WASD/Setas • 🛡️ ESCUDO [ESPAÇO]');
      showProgress = true;
      metric = mg.isArcade ? `${mg.protocolsDone}/3 carimbos` : `${Math.round(prog * 100)}%`;
      pct = Math.round(prog * 100);
      tone = atDesk ? 'ok' : 'gold';
    } else if (state.scene === 'OVERWORLD') {
      badge = '🗺️ SALVADOR';
      title = 'MAPA OPERACIONAL — 4 OETRs';
      hint = bottomHasMessage ? '' : 'Clique na região ou Setas + [ENTER]';
      showProgress = true;
      metric = `${state.completedCount}/4 OETRs`;
      pct = Math.round((state.completedCount / 4) * 100);
      tone = state.allMissionsDone ? 'ok' : 'info';
    } else if (state.scene === 'RIO_VERMELHO') {
      badge = '🏢 SALA DA RAC';
      title = !state.racDone
        ? 'Reunião RAC OETR 2026'
        : (state.hasNotaTecnica ? 'Porta da Assessoria Liberada!' : (state.allMissionsDone ? '4/4 OETRs Concluídas!' : 'Rio Vermelho'));
      hint = bottomHasMessage
        ? ''
        : (!state.racDone
          ? 'Fale com a equipe ou vá à Mesa [ESPAÇO]'
          : (state.hasNotaTecnica ? 'Entre pela porta dourada à direita →' : 'Vá à Mesa da RAC gerar a Nota'));
    } else if (state.scene === 'BOLANDEIRA') {
      badge = '💧 OETR-1 BOLANDEIRA';
      title = 'Consórcio Bolandeira · Redes Lavadas';
      hint = bottomHasMessage ? '' : (state.completed.bolandeira ? 'Missão concluída! Volte ao Mapa 🗺️' : 'Fale com o Supervisor [ESPAÇO]');
    } else if (state.scene === 'PIRAJA') {
      badge = '🔧 OETR-3 PIRAJÁ';
      title = 'Hydrossistem · Fluxo da Rede (IVRE)';
      hint = bottomHasMessage ? '' : (state.completed.piraja ? 'Missão concluída! Volte ao Mapa 🗺️' : 'Fale com o Supervisor junto ao Painel');
    } else if (state.scene === 'FEDERACAO') {
      badge = '🏘️ OETR-2 FEDERAÇÃO';
      title = 'Consórcio EL · Redes & Ramais (ISE)';
      hint = bottomHasMessage ? '' : (state.completed.federacao ? 'Missão concluída! Volte ao Mapa 🗺️' : 'Fale com o Supervisor perto da base');
    } else if (state.scene === 'CABULA') {
      badge = '⏱️ OETR-4 CABULA';
      title = 'Consórcio EL · Linha Expressa (IRE)';
      hint = bottomHasMessage ? '' : (state.completed.cabula ? 'Missão concluída! Volte ao Mapa 🗺️' : 'Fale com o Supervisor no Terminal');
    } else if (state.scene === 'ASSESSORIA') {
      badge = '📜 ASSESSORIA';
      title = state.bossDefeated ? 'Nota Técnica Aprovada! ✅' : 'Sala da Assessoria Técnica';
      hint = bottomHasMessage ? '' : 'Avance até a mesa do Assessor';
    } else {
      badge = '🏆 RAC OETR 2026';
      title = state.scene === 'EPILOGUE' ? 'Balanço Final & Nota Técnica ✅' : 'Encerramento no Rio Vermelho 🎉';
      hint = bottomHasMessage ? '' : '247,8 km · IRE 17,8h · SRP 99,4% · SLA 82%';
    }

    if (lastTopBandCache.badge !== badge && el.dtbBadge) {
      el.dtbBadge.textContent = badge;
      lastTopBandCache.badge = badge;
    }
    if (lastTopBandCache.title !== title && el.dtbTitle) {
      el.dtbTitle.textContent = title;
      lastTopBandCache.title = title;
    }
    if (lastTopBandCache.hint !== hint && el.dtbHint) {
      el.dtbHint.textContent = hint;
      el.dtbHint.classList.toggle('hidden', !hint);
      lastTopBandCache.hint = hint;
    }
    if (lastTopBandCache.showProgress !== showProgress && el.dtbProgressWrap) {
      el.dtbProgressWrap.classList.toggle('hidden', !showProgress);
      lastTopBandCache.showProgress = showProgress;
    }
    if (showProgress) {
      if (lastTopBandCache.metric !== metric && el.dtbMetric) {
        el.dtbMetric.textContent = metric;
        lastTopBandCache.metric = metric;
      }
      const pctStr = `${pct}%`;
      if (lastTopBandCache.pct !== pctStr && el.dtbFill) {
        el.dtbFill.style.width = pctStr;
        lastTopBandCache.pct = pctStr;
      }
      if (lastTopBandCache.tone !== tone && el.dtbFill) {
        el.dtbFill.dataset.tone = tone;
        lastTopBandCache.tone = tone;
      }
    }
  }

  function syncViewport(snapCamera = false) {
    if (!Viewport) return;
    const isTouch = isCoarseTouchDevice();
    const innerW = window.innerWidth;
    const innerH = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    let rect = canvas.getBoundingClientRect();
    let next = Viewport.computeViewportLayout({
      cssW: rect.width >= 1 ? rect.width : 800,
      cssH: rect.height >= 1 ? rect.height : 450,
      innerW,
      innerH,
      scene: state.scene,
      dpr,
      isTouchDevice: isTouch,
    });
    const bandsChanged = syncDesktopBandsLayout(next);

    if (bandsChanged) {
      rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) {
        vpLayout = next;
        return;
      }
      next = Viewport.computeViewportLayout({
        cssW: rect.width,
        cssH: rect.height,
        innerW,
        innerH,
        scene: state.scene,
        dpr,
        isTouchDevice: isTouch,
      });
    } else if (rect.width < 1 || rect.height < 1) {
      vpLayout = next;
      return;
    }

    vpLayout = next;
    if (canvas.width !== next.canvasW || canvas.height !== next.canvasH) {
      canvas.width = next.canvasW;
      canvas.height = next.canvasH;
      ctx.imageSmoothingEnabled = false;
    }
    if (next.isDesktop) {
      updateDesktopBandWidth();
    }
    if (snapCamera) {
      const target = Viewport.computeCameraTarget(vpLayout, player.x, player.y);
      camera.x = target.x;
      camera.y = target.y;
      Viewport.clampCameraToWorld(camera, vpLayout);
    }
  }

  window.OETR.getViewportDebug = () => ({
    scene: state.scene,
    layout: vpLayout,
    camera: { x: camera.x, y: camera.y },
    player: { x: player.x, y: player.y },
    joyVec: { x: joyVec.x, y: joyVec.y },
    walkTarget: walkTarget ? { x: walkTarget.x, y: walkTarget.y } : null,
    dialogueOpen: !!dlgCurrent,
    activeMinigame: (activeMinigame && activeMinigame.state && activeMinigame.state.name) || null,
    gaugeRect: (activeMinigame && activeMinigame.state && activeMinigame.state.lastGaugeRect) || null,
  });

  // Efeitos de Juice (Screen Shake, Partículas, Textos Flutuantes, Barks)
  let shakeMag = 0;
  let shakeTime = 0;
  let particles = [];
  let floatingTexts = [];
  let barkTimer = 0;
  let stepSfxTimer = 0;

  // Sistema de Diálogos com efeito máquina de escrever
  let dlgQueue = [];
  let dlgCurrent = null;
  let dlgCharIdx = 0;
  let dlgTextTimer = 0;
  let dlgOnComplete = null;
  let achOnContinue = null;

  // Créditos animados
  let creditIdx = 0;
  let creditTimer = 0;

  // Entradas (Teclado + Joystick Virtual + Clique/Toque para caminhar)
  const keys = {};
  const joyVec = { x: 0, y: 0 };
  let walkTarget = null;
  let joyPointerId = null;
  let touchVisible = isCoarseTouchDevice();

  function resetTouchInputState({ clearWalkTarget = true } = {}) {
    joyPointerId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    if (el.joyKnob) el.joyKnob.style.transform = 'translate(0px, 0px)';
    if (clearWalkTarget) walkTarget = null;
  }

  function stopPlayerMotion() {
    player.vx = 0;
    player.vy = 0;
    player.frame = 0;
    player.running = false;
  }

  // ==================== API COMPARTILHADA COM OS MINIGAMES ====================
  const gameAPI = {
    get state() { return state; },
    get arcadeRun() { return arcadeRun; },
    bindTap,
    player,
    getMoveVector() {
      let vx = joyVec.x;
      let vy = joyVec.y;
      if (keys['ArrowLeft'] || keys['KeyA']) vx -= 1;
      if (keys['ArrowRight'] || keys['KeyD']) vx += 1;
      if (keys['ArrowUp'] || keys['KeyW']) vy -= 1;
      if (keys['ArrowDown'] || keys['KeyS']) vy += 1;
      if (Math.hypot(vx, vy) > 0.08) {
        walkTarget = null;
      } else if (walkTarget) {
        const dx = walkTarget.x - player.x;
        const dy = walkTarget.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          walkTarget = null;
        } else {
          vx = dx / dist;
          vy = dy / dist;
        }
      }
      const len = Math.hypot(vx, vy);
      if (len > 1) { vx /= len; vy /= len; }
      return { x: vx, y: vy };
    },
    movePlayer(dt, speedMult = 1) {
      const v = this.getMoveVector();
      const mag = Math.hypot(v.x, v.y);
      const isSprintMode = !!(keys['ShiftLeft'] || keys['ShiftRight'] || (activeMinigame && ['cabula', 'boss'].includes(activeMinigame.state.name) && speedMult >= 1));
      const finalMult = speedMult * (keys['ShiftLeft'] || keys['ShiftRight'] ? 1.22 : 1);
      const targetVx = mag > 0.06 ? v.x * player.speed * finalMult : 0;
      const targetVy = mag > 0.06 ? v.y * player.speed * finalMult : 0;

      // Aceleração e frenagem suaves independentes de FPS
      const accel = mag > 0.06 ? 13 : 16;
      const blend = 1 - Math.exp(-accel * dt);
      player.vx += (targetVx - player.vx) * blend;
      player.vy += (targetVy - player.vy) * blend;

      const curSpeed = Math.hypot(player.vx, player.vy);
      if (curSpeed > 8) {
        player.celebrating = false;
        const nx = player.x + player.vx * dt;
        const ny = player.y + player.vy * dt;
        const movedX = !isBlocked(nx, player.y);
        const movedY = !isBlocked(player.x, ny);
        if (movedX) player.x = nx; else player.vx = 0;
        if (movedY) player.y = ny; else player.vy = 0;

        if (walkTarget && ((!movedX && !movedY) || (!movedX && Math.abs(ny - player.y) < 0.25) || (!movedY && Math.abs(nx - player.x) < 0.25))) {
          walkTarget = null;
        }

        if (mag > 0.06) {
          if (Math.abs(v.x) >= Math.abs(v.y)) {
            player.dir = v.x > 0 ? 'right' : 'left';
          } else {
            player.dir = v.y > 0 ? 'down' : 'up';
          }
        }

        player.running = isSprintMode && curSpeed > player.speed * 0.9;
        // Ritmo da animação sincronizado à velocidade (8 quadros contínuos!)
        const fps = player.running ? 12 : (8.0 + (curSpeed / player.speed) * 2.5);
        player.walkTimer += dt * fps;
        const cycleLen = 8;
        const stepCol = 1 + (Math.floor(player.walkTimer) % cycleLen);
        player.frame = stepCol;

        // Poeirinha sutil + som suave no momento exato do contato do pé no chão
        const isFootContact = (stepCol === 1 || stepCol === 5);
        if (isFootContact && player.lastStepCol !== stepCol) {
          Audio.sfx.step();
          this.spawnFootDust(player.x, player.y, player.dir);
        }
        player.lastStepCol = stepCol;
      } else {
        player.vx = 0;
        player.vy = 0;
        player.frame = 0;
        player.running = false;
        player.walkTimer = 0;
        player.lastStepCol = 0;
      }
    },
    spawnFootDust(x, y, dir) {
      const bx = dir === 'right' ? -8 : (dir === 'left' ? 8 : (Math.random() - 0.5) * 8);
      const by = dir === 'down' ? -4 : (dir === 'up' ? 3 : 0);
      for (let i = 0; i < 3; i++) {
        particles.push({
          x: x + bx + (Math.random() - 0.5) * 6,
          y: y + by + (Math.random() - 0.5) * 3,
          vx: -bx * (1.6 + Math.random()) + (Math.random() - 0.5) * 14,
          vy: -14 - Math.random() * 14,
          life: 0.24 + Math.random() * 0.14,
          color: i === 0 ? 'rgba(241, 245, 249, 0.78)' : 'rgba(203, 213, 225, 0.65)',
          size: 2.5 + Math.random() * 2,
          noGravity: true,
        });
      }
    },
    showBark(text, speaker = 'gerente', duration = BARK_DEFAULT_SEC) {
      Sprites.setPortraitImg(el.barkPortrait, speaker, 'confiante');
      el.barkText.textContent = text;
      el.barkBanner.classList.remove('hidden');
      barkTimer = duration;
      updateDesktopTopBand();
    },
    hideBark() {
      if (!el.barkBanner.classList.contains('hidden')) {
        el.barkBanner.classList.add('hidden');
        updateDesktopTopBand();
      }
      barkTimer = 0;
    },
    clearWalkTarget() {
      walkTarget = null;
    },
    setWalkTarget(x, y) {
      walkTarget = { x, y };
    },
    setActionLabel(lbl) {
      const nextLbl = lbl || 'AÇÃO';
      if (lastActionLabelCache.label !== nextLbl) {
        el.btnAction.textContent = nextLbl;
        lastActionLabelCache.label = nextLbl;
      }
      if (el.bossControls && el.btnBossAction) {
        const showBoss = !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'boss' && !activeMinigame.state.delivered && !touchVisible && !!lbl);
        syncBossControlsVisibility(showBoss);
        if (lbl) {
          const bossTxt = `${lbl} [ESPAÇO]`;
          if (lastActionLabelCache.bossText !== bossTxt) {
            el.btnBossAction.textContent = bossTxt;
            lastActionLabelCache.bossText = bossTxt;
          }
        }
      }
    },
    shake(mag, dur) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, dur);
    },
    spawnWaterBurst(x, y, count = 20) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
          life: 0.45 + Math.random() * 0.3,
          color: i % 2 === 0 ? '#38bdf8' : '#e0f2fe',
          size: 3 + Math.random() * 4,
        });
      }
    },
    spawnSparkles(x, y, color = '#4ade80', count = 18) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 120;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
          life: 0.5 + Math.random() * 0.35,
          color: i % 3 === 0 ? '#fef08a' : color,
          size: 3 + Math.random() * 3.5,
        });
      }
    },
    addFloatingText(x, y, text, color = '#4ade80') {
      floatingTexts.push({ x, y, text, color, life: FLOATING_TEXT_LIFE_SEC });
    },
    finishMinigame(id) {
      onMinigameFinished(id);
    },
  };

  // ==================== COLISÕES COM HITBOX CORPORAL POR CENÁRIO ====================
  function rectsOverlap(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
    return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
  }

  function getSceneObstacles() {
    if (state.scene === 'RIO_VERMELHO') {
      return [
        // Mesa central da RAC
        { x1: 158, y1: 170, x2: 446, y2: 294 },
        // Parede divisória do corredor (aberta entre y=200 e y=288)
        { x1: 586, y1: 82, x2: 608, y2: 200 },
        { x1: 586, y1: 288, x2: 608, y2: 450 },
        // Balcão da cafeteira
        { x1: 26, y1: 82, x2: 94, y2: 126 },
        // Supervisores ao redor da mesa
        { x1: 185, y1: 146, x2: 207, y2: 160 },
        { x1: 399, y1: 146, x2: 421, y2: 160 },
        { x1: 185, y1: 308, x2: 207, y2: 322 },
        { x1: 399, y1: 308, x2: 421, y2: 322 },
        // Gerente Rafael (OE/OET) em ponto livre à direita inferior da sala (fora da rota da mesa e da porta)
        { x1: 504, y1: 310, x2: 526, y2: 324 },
      ];
    }
    if (state.scene === 'ASSESSORIA') {
      return [
        // Mesa do Assessor
        { x1: 642, y1: 168, x2: 740, y2: 320 },
      ];
    }
    if (state.scene === 'FEDERACAO') {
      return [
        // Casas do topo
        { x1: 0, y1: 0, x2: Maps.W, y2: 98 },
        // Base operacional inferior esquerda
        { x1: 0, y1: 344, x2: 314, y2: Maps.H },
        // Casas 201 e 202
        { x1: 400, y1: 356, x2: 522, y2: 440 },
        { x1: 585, y1: 356, x2: 707, y2: 440 },
      ];
    }
    if (state.scene === 'BOLANDEIRA') {
      return [
        { x1: 0, y1: 0, x2: Maps.W, y2: 96 },
        { x1: 0, y1: 345, x2: 170, y2: Maps.H },
      ];
    }
    if (state.scene === 'CABULA') {
      return [
        // Prédio moderno à direita
        { x1: 694, y1: 20, x2: 786, y2: 168 },
        // Coqueiros da praça inferior esquerda
        { x1: 42, y1: 382, x2: 70, y2: 412 },
        { x1: 198, y1: 386, x2: 226, y2: 416 },
      ];
    }
    return [];
  }

  function isBlocked(x, y) {
    // Hitbox corporal centrada nos pés da Marília (20x12px)
    const hx1 = x - 10;
    const hx2 = x + 10;
    const hy1 = y - 10;
    const hy2 = y + 2;
    if (hx1 < 18 || hx2 > Maps.W - 18 || hy1 < 86 || hy2 > Maps.H - 20) return true;
    const obstacles = getSceneObstacles();
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (rectsOverlap(hx1, hy1, hx2, hy2, o.x1, o.y1, o.x2, o.y2)) return true;
    }
    return false;
  }

  // ==================== ENTIDADES E OBJETOS INTERATIVOS POR MAPA ====================
  function getSceneInteractables() {
    if (state.scene === 'RIO_VERMELHO') {
      const list = [
        {
          id: 'cafeteira', x: 58, y: 128, r: 50, prompt: '☕ Café',
          action: () => {
            Audio.sfx.coffee();
            gameAPI.spawnSparkles(58, 96, '#fde047', 14);
            startDialogue(Dialogues.objects.cafeteira);
          },
        },
        {
          id: 'quadro', x: 495, y: 98, r: 52, prompt: '📊 Quadro',
          action: () => {
            const lines = state.allMissionsDone
              ? Dialogues.objects.quadroFinal
              : (state.modernizaAlert ? Dialogues.objects.quadroDepois : Dialogues.objects.quadroAntes);
            startDialogue(lines);
          },
        },
        {
          id: 'mesa_rac', x: 304, y: 230, r: 75,
          box: { x1: 146, y1: 158, x2: 460, y2: 308, pad: 44 },
          prompt: !state.racDone ? '📋 Iniciar RAC' : (state.allMissionsDone && !state.hasNotaTecnica ? '📜 Gerar Nota Técnica' : null),
          action: () => {
            if (!state.racDone) {
              triggerRacCutscene();
            } else if (state.allMissionsDone && !state.hasNotaTecnica) {
              forgeNotaTecnica();
            }
          },
        },
        {
          id: 'porta_assessoria', x: 755, y: 244, r: 58,
          prompt: state.hasNotaTecnica ? '🚪 Sala da Assessoria' : '🔒 Assessoria',
          action: () => {
            if (state.hasNotaTecnica) {
              enterScene('ASSESSORIA');
            } else {
              Audio.sfx.error();
              startDialogue(Dialogues.objects.portaTrancada);
            }
          },
        },
      ];

      // Supervisores ao redor da mesa (diálogo opcional pré-RAC ou comemoração final)
      const sups = [
        { role: 'bolandeira', x: 196, y: 156, dir: 'down', celebrate: state.allMissionsDone, tag: getCharShort('bolandeira', 'José Souza') },
        { role: 'piraja',     x: 410, y: 156, dir: 'down', celebrate: state.allMissionsDone, tag: getCharShort('piraja', 'João') },
        { role: 'federacao',  x: 196, y: 318, dir: state.allMissionsDone ? 'down' : 'up', celebrate: state.allMissionsDone, tag: getCharShort('federacao', 'Leonardo') },
        { role: 'cabula',     x: 410, y: 318, dir: state.allMissionsDone ? 'down' : 'up', celebrate: state.allMissionsDone, tag: getCharShort('cabula', 'Exuperio') },
      ];
      sups.forEach(s => {
        list.push({
          id: `sup_${s.role}`, x: s.x, y: s.y, r: 46, npc: s,
          prompt: !state.racDone ? `💬 ${s.tag}` : null,
          action: () => {
            if (!state.racDone) {
              startDialogue(Dialogues.preRacNpcs[s.role]);
            } else if (state.allMissionsDone) {
              const msgs = {
                bolandeira: [{ speaker: 'bolandeira', expr: 'sorrindo', text: 'OETR-1 (Cons. Bolandeira): 72,92 km lavados (182,3%) e IRE em 23,6 h/SS! Bora gerar a Nota!' }],
                piraja:     [{ speaker: 'piraja',     expr: 'sorrindo', text: 'OETR-3 (Hydrossistem): 93,96 km (234,9%), IVRE 4,86 nov/26 e EEE Pedrinhas! Mesa pronta!' }],
                federacao:  [{ speaker: 'federacao',  expr: 'sorrindo', text: 'OETR-2 (Consórcio EL): SRP 96,1%, IRE 13,6h, 48,99 km e ISE 6,74 nov/26! Hora de consolidar!' }],
                cabula:     [{ speaker: 'cabula',     expr: 'sorrindo', text: 'OETR-4 (Consórcio EL): IRE líder 7,7 h/SS, SRP 99,2% e Grade de PVC! Só falta o Assessor!' }],
              };
              startDialogue(msgs[s.role]);
            }
          },
        });
      });

      // Gerente Rafael (OE/OET) — diálogo opcional antes da RAC e pós-4/4 (sem bloquear mesa ou corredor)
      list.push({
        id: 'npc_rafael', x: 515, y: 320, r: 46,
        npc: { role: 'rafael', x: 515, y: 320, dir: 'down', celebrate: state.allMissionsDone, tag: getCharShort('rafael', 'Rafael') },
        prompt: (!state.racDone || state.allMissionsDone) ? '💬 Ger. Rafael' : null,
        action: () => {
          if (!state.racDone) {
            startDialogue(Dialogues.preRacNpcs.rafael);
          } else if (state.allMissionsDone) {
            startDialogue(Dialogues.postRacNpcs.rafael);
          }
        },
      });
      return list;
    }

    if (state.scene === 'BOLANDEIRA') {
      const bolDone = !!state.completed.bolandeira;
      const bolCelebrate = bolDone || !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'bolandeira' && activeMinigame.state.done);
      const list = [
        {
          id: 'sup_bol', x: 480, y: 122, r: 56,
          npc: { role: 'bolandeira', x: 480, y: 122, dir: 'down', celebrate: bolCelebrate, tag: getCharShort('bolandeira', 'José Souza') },
          prompt: bolDone ? `💬 ${getCharShort('bolandeira', 'José Souza')}` : '💧 Iniciar Missão',
          action: () => {
            if (!state.completed.bolandeira) {
              startDialogue(Dialogues.bolandeiraIntro, () => startMinigame('bolandeira'));
            } else {
              startDialogue(Dialogues.bolandeiraOutro);
            }
          },
        },
        {
          id: 'npc_barcino', x: 205, y: 375, r: 48,
          npc: { role: 'barcino', x: 205, y: 375, dir: 'right', tag: 'Cons. Bolandeira' },
          prompt: '💬 Cons. Bolandeira',
          action: () => startDialogue(Dialogues.fieldNpcs.barcino),
        },
      ];
      if (state.completed.bolandeira) {
        list.push({
          id: 'npc_morador', x: 590, y: 372, r: 48,
          npc: { role: 'morador1', x: 590, y: 372, dir: 'left', tag: 'Morador', celebrate: true },
          prompt: '💬 Morador',
          action: () => startDialogue(Dialogues.fieldNpcs.morador),
        });
      }
      return list;
    }

    if (state.scene === 'PIRAJA') {
      const pirDone = !!state.completed.piraja;
      const pirCelebrate = pirDone || !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'piraja' && activeMinigame.state.done);
      const list = [
        {
          id: 'sup_pir', x: 525, y: 168, r: 62,
          npc: { role: 'piraja', x: 525, y: 168, dir: 'down', celebrate: pirCelebrate, tag: getCharShort('piraja', 'João') },
          prompt: pirDone ? `💬 ${getCharShort('piraja', 'João')}` : '🔧 Abrir Gira-Canos',
          action: () => {
            if (!state.completed.piraja) {
              startDialogue(Dialogues.pirajaIntro, () => startMinigame('piraja'));
            } else {
              startDialogue(Dialogues.pirajaOutro);
            }
          },
        },
        {
          id: 'npc_hydro', x: 220, y: 370, r: 48,
          npc: { role: 'hydrosistem', x: 220, y: 370, dir: 'right', tag: 'Hydrossistem' },
          prompt: '💬 Hydrossistem',
          action: () => startDialogue(Dialogues.fieldNpcs.hydrosistem),
        },
      ];
      if (state.completed.piraja) {
        list.push({
          id: 'npc_morador', x: 640, y: 305, r: 48,
          npc: { role: 'morador2', x: 640, y: 305, dir: 'left', tag: 'Morador', celebrate: true },
          prompt: '💬 Morador',
          action: () => startDialogue(Dialogues.fieldNpcs.morador),
        });
      }
      return list;
    }

    if (state.scene === 'FEDERACAO') {
      const fedDone = !!state.completed.federacao;
      const fedCelebrate = fedDone || !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'federacao' && activeMinigame.state.done);
      const list = [
        {
          id: 'sup_fed', x: 365, y: 330, r: 58,
          npc: { role: 'federacao', x: 365, y: 330, dir: 'down', celebrate: fedCelebrate, tag: getCharShort('federacao', 'Leonardo') },
          prompt: fedDone ? `💬 ${getCharShort('federacao', 'Leonardo')}` : '🏘️ Iniciar Despacho',
          action: () => {
            if (!state.completed.federacao) {
              startDialogue(Dialogues.federacaoIntro, () => startMinigame('federacao'));
            } else {
              startDialogue(Dialogues.federacaoOutro);
            }
          },
        },
        {
          id: 'npc_ramal', x: 332, y: 405, r: 48,
          npc: { role: 'ramalOp', x: 332, y: 405, dir: 'up', tag: 'Op. Ramal' },
          prompt: '💬 Operador Ramal',
          action: () => startDialogue(Dialogues.fieldNpcs.ramalOp),
        },
      ];
      if (state.completed.federacao) {
        list.push({
          id: 'npc_morador', x: 520, y: 122, r: 48,
          npc: { role: 'morador1', x: 520, y: 122, dir: 'down', tag: 'Morador', celebrate: true },
          prompt: '💬 Morador',
          action: () => startDialogue(Dialogues.fieldNpcs.morador),
        });
      }
      return list;
    }

    if (state.scene === 'CABULA') {
      const cabDone = !!state.completed.cabula;
      const cabCelebrate = cabDone || !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'cabula' && activeMinigame.state.done);
      const list = [
        {
          id: 'sup_cab', x: 230, y: 150, r: 58,
          npc: { role: 'cabula', x: 230, y: 150, dir: 'down', celebrate: cabCelebrate, tag: getCharShort('cabula', 'Exuperio') },
          prompt: cabDone ? `💬 ${getCharShort('cabula', 'Exuperio')}` : '⏱️ Iniciar Corrida SS',
          action: () => {
            if (!state.completed.cabula) {
              startDialogue(Dialogues.cabulaIntro, () => startMinigame('cabula'));
            } else {
              startDialogue(Dialogues.cabulaOutro);
            }
          },
        },
        {
          id: 'npc_prog', x: 545, y: 142, r: 48,
          npc: { role: 'programador', x: 545, y: 142, dir: 'down', tag: 'Programador SS' },
          prompt: '💬 Programador SS',
          action: () => startDialogue(Dialogues.fieldNpcs.programador),
        },
      ];
      if (state.completed.cabula) {
        list.push({
          id: 'npc_morador', x: 145, y: 382, r: 48,
          npc: { role: 'morador2', x: 145, y: 382, dir: 'up', tag: 'Morador', celebrate: true },
          prompt: '💬 Morador',
          action: () => startDialogue(Dialogues.fieldNpcs.morador),
        });
      }
      return list;
    }

    if (state.scene === 'ASSESSORIA') {
      const list = [
        {
          id: 'armario', x: 88, y: 98, r: 52, prompt: '🗄️ Armário',
          action: () => startDialogue(Dialogues.objects.armarioCarimbos),
        },
        {
          id: 'assessor_npc', x: 615, y: 244, r: 78,
          npc: { role: 'assessor', x: 738, y: 244, dir: 'left', tag: getCharShort('assessor', 'Assessor') },
          prompt: !state.bossDefeated ? '📜 Falar com Assessor' : null,
          action: () => {
            if (!state.bossDefeated) {
              startDialogue(Dialogues.assessorIntro, () => startMinigame('boss'));
            }
          },
        },
      ];
      // Suporte discreto do Gerente Rafael apenas no pré-duelo (ausente durante createBoss e Modo Arcade)
      if (!activeMinigame && !arcadeRun && !state.bossDefeated) {
        list.push({
          id: 'npc_rafael_assessoria', x: 178, y: 134, r: 48,
          npc: { role: 'rafael', x: 178, y: 134, dir: 'down', tag: getCharShort('rafael', 'Rafael') },
          prompt: '💬 Ger. Rafael',
          action: () => startDialogue(Dialogues.assessoriaNpcs.rafael),
        });
      }
      return list;
    }

    return [];
  }

  function distToInteractable(item, px, py) {
    if (item.box) {
      const cx = Math.max(item.box.x1, Math.min(px, item.box.x2));
      const cy = Math.max(item.box.y1, Math.min(py, item.box.y2));
      return Math.hypot(px - cx, py - cy);
    }
    return Math.hypot(px - item.x, py - item.y);
  }

  function getNearestInteractable() {
    if (activeMinigame) return null;
    const list = getSceneInteractables();
    let best = null;
    let bestDist = Infinity;
    list.forEach(item => {
      if (!item.prompt) return;
      const d = distToInteractable(item, player.x, player.y);
      const limit = item.box ? item.box.pad : item.r;
      if (d <= limit && d < bestDist) {
        bestDist = d;
        best = item;
      }
    });
    return best;
  }

  // ==================== DIÁLOGOS & MODAIS ====================
  function clearDialogue() {
    dlgQueue = [];
    dlgCurrent = null;
    dlgCharIdx = 0;
    dlgTextTimer = 0;
    dlgOnComplete = null;
    el.dlgBox.classList.add('hidden');
  }

  function resetEffectsAndInput() {
    particles = [];
    floatingTexts = [];
    shakeMag = 0;
    shakeTime = 0;
    barkTimer = 0;
    resetTouchInputState();
    Object.keys(keys).forEach(k => { keys[k] = false; });
    stopPlayerMotion();
    player.celebrating = false;
    player.walkTimer = 0;
    player.lastStepCol = 0;
  }

  function resetAllOverlaysAndQueues() {
    clearDialogue();
    achOnContinue = null;
    el.achOverlay.classList.add('hidden');
    el.invOverlay.classList.add('hidden');
    el.modOverlay.classList.add('hidden');
    el.tlOverlay.classList.add('hidden');
    el.epOverlay.classList.add('hidden');
    el.credOverlay.classList.add('hidden');
    el.owBar.classList.add('hidden');
    if (el.arcFlashOverlay) el.arcFlashOverlay.classList.add('hidden');
    if (el.arcResultOverlay) el.arcResultOverlay.classList.add('hidden');
    gameAPI.hideBark();
    gameAPI.setActionLabel('AÇÃO');
  }

  function isModalOpen() {
    return !!(
      dlgCurrent ||
      !el.titleOverlay.classList.contains('hidden') ||
      !el.modOverlay.classList.contains('hidden') ||
      !el.tlOverlay.classList.contains('hidden') ||
      !el.achOverlay.classList.contains('hidden') ||
      !el.invOverlay.classList.contains('hidden') ||
      !el.epOverlay.classList.contains('hidden') ||
      (el.arcFlashOverlay && !el.arcFlashOverlay.classList.contains('hidden')) ||
      (el.arcResultOverlay && !el.arcResultOverlay.classList.contains('hidden'))
    );
  }

  function startDialogue(lines, onComplete = null) {
    if (!lines || lines.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    resetTouchInputState();
    stopPlayerMotion();
    dlgQueue = lines.slice();
    dlgOnComplete = onComplete;
    el.dlgBox.classList.remove('hidden');
    gameAPI.hideBark();
    nextDialogueLine();
    updateHUD();
  }

  function nextDialogueLine() {
    if (dlgQueue.length === 0) {
      dlgCurrent = null;
      el.dlgBox.classList.add('hidden');
      updateHUD();
      const cb = dlgOnComplete;
      dlgOnComplete = null;
      if (cb) cb();
      return;
    }
    dlgCurrent = dlgQueue.shift();
    dlgCharIdx = 0;
    dlgTextTimer = 0;
    el.dlgSpeaker.textContent = dlgCurrent.name || Dialogues.charName(dlgCurrent.speaker);
    Sprites.setPortraitImg(el.dlgPortrait, dlgCurrent.speaker, dlgCurrent.expr || 'normal');
    el.dlgText.textContent = '';
    Audio.sfx.talk(dlgCurrent.speaker);
  }

  function advanceDialogue() {
    if (!dlgCurrent) return;
    if (dlgCharIdx < dlgCurrent.text.length) {
      dlgCharIdx = dlgCurrent.text.length;
      el.dlgText.textContent = dlgCurrent.text;
    } else {
      Audio.sfx.select();
      nextDialogueLine();
    }
  }

  function showAchievement({ icon, kicker, title, meta, item, levelup }, onContinue) {
    resetTouchInputState();
    stopPlayerMotion();
    el.achIcon.textContent = icon || '✅';
    el.achKicker.textContent = kicker || 'INDICADOR VALIDADO';
    el.achTitle.textContent = title;
    el.achMeta.textContent = meta || '';
    el.achItem.textContent = item || '';
    el.achLevelup.textContent = levelup || '';
    achOnContinue = onContinue;
    el.achOverlay.classList.remove('hidden');
    Audio.sfx.badge();
  }

  // ==================== TRANSIÇÕES DE HISTÓRIA ====================
  function triggerRacCutscene() {
    player.x = 128;
    player.y = 235;
    player.dir = 'right';
    startDialogue(Dialogues.racIntro, () => {
      // Dispara O EFEITO MODERNIZA!
      state.modernizaAlert = true;
      updateHUD();
      Audio.playMusic('moderniza');
      Audio.sfx.alarm();
      gameAPI.shake(11, 0.55);
      el.modOverlay.classList.remove('hidden');
    });
    syncViewport(true);
  }

  function onModernizaDismissed() {
    el.modOverlay.classList.add('hidden');
    Audio.sfx.select();
    startDialogue(Dialogues.racModerniza, () => {
      state.racDone = true;
      state.inventory.plano = true;
      // Passagem de tempo: "2 MESES DEPOIS..."
      Audio.stopMusic();
      Audio.sfx.clock();
      el.tlOverlay.classList.remove('hidden');
    });
  }

  function forgeNotaTecnica() {
    state.hasNotaTecnica = true;
    state.inventory.nota = true;
    player.vx = 0; player.vy = 0; player.frame = 0; player.running = false;
    player.celebrating = true;
    gameAPI.spawnSparkles(304, 230, '#facc15', 34);
    updateHUD();
    showAchievement({
      icon: '📜',
      kicker: 'ITEM DE MISSÃO OBTIDO',
      title: 'NOTA TÉCNICA — RAC OETR 2026',
      meta: 'Consolidado: 247,8 km lavados (154,9%), IRE 17,8 h/SS nov, SRP 99,4% out, Carteira R$ 199,24M e ProcessFlow SLA 82%!',
      item: '✨ Porta da Sala da Assessoria desbloqueada à direita!',
      levelup: LEVELS[4],
    }, () => {
      startDialogue(Dialogues.notaForged, () => {
        player.celebrating = false;
      });
    });
  }

  function startMinigame(id) {
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    resetTouchInputState();
    stopPlayerMotion();
    player.celebrating = false;
    el.stage.classList.toggle('mg-active', id !== 'piraja');
    el.stage.classList.toggle('mg-federacao', id === 'federacao');
    el.stage.classList.toggle('mg-boss', id === 'boss');
    if (id === 'bolandeira') {
      Audio.playMusic('mission');
      activeMinigame = Minigames.createBolandeira(gameAPI);
    } else if (id === 'piraja') {
      Audio.playMusic('mission');
      activeMinigame = Minigames.createPiraja(gameAPI);
    } else if (id === 'federacao') {
      Audio.playMusic('mission');
      activeMinigame = Minigames.createFederacao(gameAPI);
    } else if (id === 'cabula') {
      Audio.playMusic('mission');
      activeMinigame = Minigames.createCabula(gameAPI);
    } else if (id === 'boss') {
      Audio.playMusic('boss');
      activeMinigame = Minigames.createBoss(gameAPI);
    }
    updateHUD();
    if (id === 'boss') syncViewport(true);
  }

  function onMinigameFinished(id) {
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    activeMinigame = null;
    stopPlayerMotion();
    player.celebrating = true;
    el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
    gameAPI.hideBark();
    gameAPI.setActionLabel('AÇÃO');

    if (arcadeRun) {
      arcadeRun.completeCurrentStage();
      updateArcadeHUD();
      return;
    }

    if (id === 'boss') {
      state.bossDefeated = true;
      Audio.playMusic('victory');
      updateHUD();
      startDialogue(Dialogues.assessorOutro, () => openEpilogue());
      return;
    }

    // Conclusão de uma das 4 regiões
    state.completed[id] = true;
    state.inventory[id] = true;
    updateHUD();

    const cfg = CONFIG.results[id];
    const metaMap = {
      bolandeira: {
        outro: Dialogues.bolandeiraOutro,
        title: `REDES LAVADAS (OETR-1 BOLANDEIRA)`,
        meta: `Contrato: ${cfg.company} | Resultado: ${cfg.summary}`,
        item: 'Evidência 1/4 — 72,92 km lavados (182,3%) desbloqueada!',
        next: 'piraja',
      },
      piraja: {
        outro: Dialogues.pirajaOutro,
        title: `IVRE — REDE PÚBLICA (OETR-3 PIRAJÁ)`,
        meta: `Contrato: ${cfg.company} | Resultado: ${cfg.summary}`,
        item: 'Evidência 2/4 — 93,96 km (234,9%), IVRE 4,86 e EEE Pedrinhas!',
        next: 'federacao',
      },
      federacao: {
        outro: Dialogues.federacaoOutro,
        title: `ISE — REDES & RAMAIS (OETR-2 FEDERAÇÃO)`,
        meta: `Contrato: ${cfg.company} | Resultado: ${cfg.summary}`,
        item: 'Evidência 3/4 — SRP 96,1%, IRE 13,6h e 48,99 km!',
        next: 'cabula',
      },
      cabula: {
        outro: Dialogues.cabulaOutro,
        title: `IRE — AGILIDADE SS (OETR-4 CABULA)`,
        meta: `Contrato: ${cfg.company} | Resultado: ${cfg.summary}`,
        item: 'Evidência 4/4 — IRE 7,7 h/SS, SRP 99,2% e Grade de PVC!',
        next: 'rio_vermelho',
      },
    }[id];

    startDialogue(metaMap.outro, () => {
      showAchievement({
        icon: '✅',
        kicker: 'INDICADOR VALIDADO',
        title: metaMap.title,
        meta: metaMap.meta,
        item: `🎒 ${metaMap.item}`,
        levelup: `⬆️ SUBIU DE NÍVEL: ${LEVELS[state.levelIndex]}`,
      }, () => {
        state.overworldSelected = metaMap.next;
        enterScene('OVERWORLD');
      });
    });
  }

  // ==================== ENTRADA EM CADA CENÁRIO ====================
  function enterScene(sceneName) {
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    activeMinigame = null;
    walkTarget = null;
    stopPlayerMotion();
    player.celebrating = false; player.walkTimer = 0; player.lastStepCol = 0;
    el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
    resetAllOverlaysAndQueues();
    state.scene = sceneName;
    syncViewport(true);

    if (sceneName === 'RIO_VERMELHO') {
      player.x = 108;
      player.y = 244;
      player.dir = 'right';
      Audio.playMusic(state.allMissionsDone ? 'victory' : 'rac');
      updateHUD();
      if (state.allMissionsDone && !state.racClosingPlayed) {
        state.racClosingPlayed = true;
        player.celebrating = true;
        startDialogue(Dialogues.racClosing, () => {
          player.celebrating = false;
        });
      } else if (!state.racDone) {
        gameAPI.showBark('Fale com a equipe, tome um café ou vá até a Mesa da RAC para começar!', 'gerente', 5);
      }
    } else if (sceneName === 'OVERWORLD') {
      Audio.playMusic('overworld');
      if (!state.overworldSelected) state.overworldSelected = state.nextMissionId;
      selectOverworldNode(state.overworldSelected);
      el.owBar.classList.remove('hidden');
      updateHUD();
    } else if (sceneName === 'BOLANDEIRA') {
      player.x = 80; player.y = 225; player.dir = 'right';
      Audio.playMusic('overworld');
      updateHUD();
      if (!state.completed.bolandeira) {
        gameAPI.showBark(`Fale com ${getCharShort('bolandeira', 'José Souza')} (Sup. Bolandeira · Consórcio Bolandeira)!`, 'bolandeira', 4.5);
      }
    } else if (sceneName === 'PIRAJA') {
      player.x = 95; player.y = 175; player.dir = 'right';
      Audio.playMusic('overworld');
      updateHUD();
      if (!state.completed.piraja) {
        gameAPI.showBark(`Encontre ${getCharShort('piraja', 'João')} (Sup. Pirajá · Hydrossistem) junto ao Painel!`, 'piraja', 4.5);
      }
    } else if (sceneName === 'FEDERACAO') {
      player.x = 120; player.y = 235; player.dir = 'right';
      Audio.playMusic('overworld');
      updateHUD();
      if (!state.completed.federacao) {
        gameAPI.showBark(`Converse com ${getCharShort('federacao', 'Leonardo')} (Sup. Federação · Consórcio EL) perto da base!`, 'federacao', 4.5);
      }
    } else if (sceneName === 'CABULA') {
      player.x = 80; player.y = 240; player.dir = 'right';
      Audio.playMusic('overworld');
      updateHUD();
      if (!state.completed.cabula) {
        gameAPI.showBark(`Fale com ${getCharShort('cabula', 'Exuperio')} (Sup. Cabula · Consórcio EL) perto do Terminal!`, 'cabula', 4.5);
      }
    } else if (sceneName === 'ASSESSORIA') {
      player.x = 76; player.y = 246; player.dir = 'right';
      Audio.playMusic('rac');
      updateHUD();
      gameAPI.showBark('Avance até a mesa do Assessor para protocolar a Nota Técnica!', 'gerente', 4.5);
    } else if (sceneName === 'CELEBRATION') {
      Audio.playMusic('victory');
      creditIdx = 0;
      creditTimer = 0;
      updateCelebrationSpeech();
      el.credOverlay.classList.remove('hidden');
      const qrTarget = CONFIG.qrUrl || window.location.href;
      QR.renderToCanvas(el.qrCanvas, qrTarget);
      el.qrCaption.textContent = CONFIG.qrCaption;
      el.credThanks.textContent = CONFIG.closingThanks;
      el.credFooter.textContent = `[ ${CONFIG.closingFooter} ]`;
      updateHUD();
    }
    syncViewport(true);
  }

  // ==================== OVERWORLD (MAPA DE SALVADOR) ====================
  function getResultSummarySafe(id) {
    const results = typeof CONFIG !== 'undefined' && CONFIG && CONFIG.results;
    return (results && results[id] && results[id].summary) ? results[id].summary : '';
  }

  function selectOverworldNode(nodeId) {
    state.overworldSelected = nodeId;
    const node = Maps.OVERWORLD_NODES.find(n => n.id === nodeId);
    if (!node) return;
    const mariliaName = getCharShort('gerente', 'Marília');
    const rafaelName = getCharShort('rafael', 'Rafael');
    const unitFallback = {
      bolandeira: { unit: 'OETR-1 · UMB', company: 'Consórcio Bolandeira', supFallback: 'Bolandeira' },
      piraja:     { unit: 'OETR-3 · UMJ', company: 'Hydrossistem',         supFallback: 'Pirajá' },
      federacao:  { unit: 'OETR-2 · UMF', company: 'Consórcio EL',         supFallback: 'Federação' },
      cabula:     { unit: 'OETR-4 · UML', company: 'Consórcio EL',         supFallback: 'Cabula' },
    };

    if (nodeId === 'rio_vermelho') {
      el.owName.textContent = `${node.icon} ${node.name} — Base da Gerência`;
      el.owDesc.textContent = state.allMissionsDone
        ? `Sala da RAC & Assessoria (4/4 OETRs) · Feche a Nota Técnica com ${mariliaName} e ${rafaelName} antes da Assessoria!`
        : `Sala da RAC & Assessoria (${state.completedCount}/4 OETRs) · Fechamento da Nota Técnica com ${mariliaName} e ${rafaelName} antes da Assessoria.`;
      el.btnEnterReg.textContent = state.allMissionsDone ? 'FECHAR NOTA TÉCNICA ▶' : `BLOQUEADO (${state.completedCount}/4)`;
    } else {
      const meta = unitFallback[nodeId] || { unit: node.unit || '', company: node.company || '', supFallback: node.name };
      const supShort = getCharShort(nodeId, meta.supFallback);
      const supTag = supShort.toLowerCase() === meta.supFallback.toLowerCase()
        ? `Sup. ${supShort}`
        : `${supShort} (Sup.)`;
      const done = !!state.completed[nodeId];
      const isNext = nodeId === state.nextMissionId;
      const summary = done ? getResultSummarySafe(nodeId) : '';
      el.owName.textContent = `${node.icon} ${node.name} · ${meta.unit} · ${supTag}`;
      el.owDesc.textContent = done && summary
        ? `✅ ${meta.company} — ${summary}`
        : Dialogues.overworldBarks[nodeId];
      el.btnEnterReg.textContent = done ? 'VISITAR BAIRRO ✅' : (isNext ? 'INICIAR MISSÃO ▶' : 'SEGUIR ROTEIRO');
    }
    if (state.scene === 'OVERWORLD') {
      updateHUD();
    }
  }

  function enterSelectedOverworldNode() {
    const id = state.overworldSelected;
    if (id === 'rio_vermelho') {
      if (state.allMissionsDone) {
        Audio.sfx.select();
        enterScene('RIO_VERMELHO');
      } else {
        Audio.sfx.error();
        gameAPI.showBark(Dialogues.overworldBarks.rio_vermelho_locked, 'gerente', 3.5);
      }
      return;
    }

    const done = state.completed[id];
    const isNext = id === state.nextMissionId;
    if (done || isNext) {
      Audio.sfx.select();
      enterScene(id.toUpperCase());
    } else {
      Audio.sfx.error();
      const nextNode = Maps.OVERWORLD_NODES.find(n => n.id === state.nextMissionId);
      gameAPI.showBark(`Vamos em ordem! Próxima missão: ${nextNode ? nextNode.name : 'Bolandeira'}!`, 'gerente', 3.5);
      selectOverworldNode(state.nextMissionId);
    }
  }

  // ==================== EPÍLOGO & CRÉDITOS ====================
  function openEpilogue() {
    state.scene = 'EPILOGUE';
    Audio.playMusic('victory');
    el.epQuote.textContent = `"${CONFIG.closingQuote}"`;
    el.epResultsList.innerHTML = '';

    const rows = [
      { key: 'bolandeira', title: 'Bolandeira (Pós-DL Mai/26 → Cons. Bolandeira)' },
      { key: 'piraja',     title: 'Pirajá (Pós-DL Mai/26 → Hydrossistem)' },
      { key: 'federacao',  title: 'Federação (OETR-2 · Consórcio EL)' },
      { key: 'cabula',     title: 'Cabula (OETR-4 · Consórcio EL)' },
    ];
    rows.forEach(r => {
      const res = CONFIG.results[r.key];
      const div = document.createElement('div');
      div.className = 'parch-row';
      div.innerHTML = `<strong>${r.title}</strong><span>${res.indicator}: ${res.summary} ✅</span>`;
      el.epResultsList.appendChild(div);
    });
    if (el.epConsolidated) {
      el.epConsolidated.textContent = 'Consolidado OETR: Carteira R$ 199,24M · 247,8 km · IRE 17,8h · SRP Out 99,4% · ProcessFlow SLA 82%';
    }

    el.epMedalsList.innerHTML = '';
    MEDAL_INFO.forEach(m => {
      const sp = document.createElement('span');
      sp.className = 'medal-chip' + (state.medals[m.key] ? ' earned' : '');
      sp.textContent = m.label + (state.medals[m.key] ? ' ★' : '');
      el.epMedalsList.appendChild(sp);
    });

    el.epOverlay.classList.remove('hidden');
    updateHUD();
  }

  function updateCelebrationSpeech() {
    const line = Dialogues.celebrationLines[creditIdx % Dialogues.celebrationLines.length];
    el.credSpeech.textContent = `${Dialogues.charName(line.speaker)}: "${line.text}"`;
  }

  // ==================== HUD & INVENTÁRIO ====================
  function copyTextToClipboard(text, btnEl) {
    if (!text) return;
    const finishFeedback = () => {
      if (!btnEl) return;
      const prev = btnEl.dataset.origLabel || btnEl.textContent;
      btnEl.dataset.origLabel = prev;
      btnEl.textContent = '✅ Copiado!';
      setTimeout(() => {
        if (btnEl.dataset.origLabel) btnEl.textContent = btnEl.dataset.origLabel;
      }, 1500);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finishFeedback).catch(() => {
        fallbackCopyText(text);
        finishFeedback();
      });
    } else {
      fallbackCopyText(text);
      finishFeedback();
    }
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {
      // Silencioso se clipboard estiver bloqueado
    }
  }

  function refreshTitleChancesUI() {
    if (!Leaderboard || !el.arcadeChancesBadge) return;
    const chances = Leaderboard.getChancesSnapshot();
    const seasonClosed = chances.seasonOpen === false;
    const isTrainingEntry = openedWithSceneParam || chances.exhausted || seasonClosed;
    if (el.arcadeCtaLabel) {
      el.arcadeCtaLabel.textContent = isTrainingEntry
        ? '🎓 Jogar Modo Treino (sem ranking)'
        : '⚡ MODO ARCADE (2 MIN)';
    }
    if (openedWithSceneParam) {
      el.arcadeChancesBadge.textContent = '?scene=';
      el.arcadeChancesBadge.classList.add('training');
    } else if (seasonClosed) {
      el.arcadeChancesBadge.textContent = 'Encerrada';
      el.arcadeChancesBadge.classList.add('training');
    } else if (chances.exhausted) {
      el.arcadeChancesBadge.textContent = `0/${chances.max} chances`;
      el.arcadeChancesBadge.classList.add('training');
    } else {
      el.arcadeChancesBadge.textContent = `${chances.remaining}/${chances.max} chances`;
      el.arcadeChancesBadge.classList.remove('training');
    }
    if (el.titleTrainingNotice) {
      el.titleTrainingNotice.classList.toggle('hidden', !isTrainingEntry);
      if (openedWithSceneParam) {
        el.titleTrainingNotice.textContent = '🎓 MODO TREINO (?scene= ativo) — Partidas não gravam no ranking nem alteram as chances oficiais.';
      } else if (seasonClosed) {
        el.titleTrainingNotice.textContent = '🏁 TEMPORADA ENCERRADA — Modo Arcade disponível apenas em Modo Treino (sem gravar no ranking).';
      } else if (chances.exhausted) {
        el.titleTrainingNotice.textContent = '🎓 3/3 chances oficiais esgotadas — Modo Arcade roda em Modo Treino (sem gravar no ranking).';
      }
    }
    if (el.titleReceiptBar && Leaderboard.getLastReceiptSnapshot) {
      const lastRec = Leaderboard.getLastReceiptSnapshot();
      if (lastRec && lastRec.receiptCode) {
        el.titleReceiptCode.textContent = lastRec.receiptCode;
        el.titleReceiptNick.textContent = lastRec.nickname ? `(${lastRec.nickname})` : '';
        el.titleReceiptBar.classList.remove('hidden');
      } else {
        el.titleReceiptBar.classList.add('hidden');
      }
    }
  }

  async function syncRemoteChancesUI() {
    if (!Leaderboard || !Leaderboard.isRemoteEnabled || !Leaderboard.isRemoteEnabled()) return;
    try {
      await Leaderboard.getChances();
      if (el.titleRemoteError) el.titleRemoteError.classList.add('hidden');
    } catch (_) {
      // Silencioso no carregamento inicial; erro explícito aparece ao tentar iniciar partida oficial
    } finally {
      refreshTitleChancesUI();
    }
  }

  function updateArcadeHUD() {
    if (!arcadeRun || !el.arcadeHud) return;
    const st = arcadeRun.state;
    const stage = arcadeRun.getCurrentStage();
    const clockStr = Arcade.formatClockMs(st.remainingMs);
    if (lastArcadeHudCache.clock !== clockStr) {
      el.arcTimer.textContent = clockStr;
      lastArcadeHudCache.clock = clockStr;
    }
    const isDanger = st.remainingMs <= 15000;
    if (lastArcadeHudCache.danger !== isDanger) {
      el.arcTimer.classList.toggle('danger', isDanger);
      lastArcadeHudCache.danger = isDanger;
    }
    const scoreStr = `${st.score} pts`;
    if (lastArcadeHudCache.score !== scoreStr) {
      el.arcScore.textContent = scoreStr;
      lastArcadeHudCache.score = scoreStr;
    }
    const mult = arcadeRun.getComboMultiplier();
    const comboStr = `x${mult.toFixed(1)}`;
    if (lastArcadeHudCache.combo !== comboStr) {
      el.arcCombo.textContent = comboStr;
      lastArcadeHudCache.combo = comboStr;
    }
    const isHot = st.comboIndex >= 2;
    if (lastArcadeHudCache.hot !== isHot) {
      el.arcCombo.classList.toggle('hot', isHot);
      lastArcadeHudCache.hot = isHot;
    }
    const livesStr = '❤️'.repeat(st.lives) + '🖤'.repeat(Math.max(0, st.maxLives - st.lives));
    if (lastArcadeHudCache.lives !== livesStr) {
      el.arcLives.textContent = livesStr;
      lastArcadeHudCache.lives = livesStr;
    }
    const trainingHidden = !(st.training || openedWithSceneParam);
    if (lastArcadeHudCache.trainingHidden !== trainingHidden) {
      el.arcTrainingBadge.classList.toggle('hidden', trainingHidden);
      lastArcadeHudCache.trainingHidden = trainingHidden;
    }
    if (lastArcadeHudCache.stage !== stage.shortTitle) {
      el.arcStage.textContent = stage.shortTitle;
      lastArcadeHudCache.stage = stage.shortTitle;
    }

    let liveGoal = stage.goalText;
    if (activeMinigame && activeMinigame.state) {
      const mg = activeMinigame.state;
      if (mg.name === 'bolandeira') liveGoal = `Meta: ${mg.perfectHits}/5 na faixa verde`;
      else if (mg.name === 'piraja') liveGoal = 'Meta: 2 micro-circuitos até o tronco';
      else if (mg.name === 'federacao') liveGoal = `Meta: ${mg.resolvedTotal}/${mg.totalQuota} chamados`;
      else if (mg.name === 'cabula') liveGoal = 'Meta: Terminal → Programação → Entrega SS';
      else if (mg.name === 'boss') liveGoal = 'Meta: Protocole 3/3 na mesa antes de 0:00!';
    }
    if (lastArcadeHudCache.goal !== liveGoal) {
      el.arcGoal.textContent = liveGoal;
      lastArcadeHudCache.goal = liveGoal;
    }

    const antiStallHidden = !stage.hasAntiStall;
    if (lastArcadeHudCache.antiStallHidden !== antiStallHidden) {
      el.arcAntistallWrap.classList.toggle('hidden', antiStallHidden);
      lastArcadeHudCache.antiStallHidden = antiStallHidden;
    }
    if (stage.hasAntiStall) {
      const pct = Math.min(100, Math.round((st.stageElapsedMs / Arcade.STAGE_ANTI_STALL_MS) * 100));
      const pctStr = `${pct}%`;
      if (lastArcadeHudCache.antiStallPct !== pctStr) {
        el.arcAntistallFill.style.width = pctStr;
        lastArcadeHudCache.antiStallPct = pctStr;
      }
    }
  }

  function updateHUD() {
    const inTitle = state.scene === 'TITLE';
    const isArcadeUI = !!arcadeRun;
    const prevInTitle = lastHudCache.inTitle;
    const prevIsArcade = lastHudCache.isArcadeUI;
    const prevShowTouch = lastHudCache.showTouch;

    if (lastHudCache.inTitle !== inTitle) {
      el.hudBar.classList.toggle('hidden', inTitle);
      lastHudCache.inTitle = inTitle;
    }
    if (lastHudCache.isArcadeUI !== isArcadeUI) {
      if (el.storyHudLeft) el.storyHudLeft.classList.toggle('hidden', isArcadeUI);
      if (el.storyHudSeals) el.storyHudSeals.classList.toggle('hidden', isArcadeUI);
      if (el.arcadeHud) el.arcadeHud.classList.toggle('hidden', !isArcadeUI);
      if (el.btnInventory) el.btnInventory.classList.toggle('hidden', isArcadeUI);
      lastHudCache.isArcadeUI = isArcadeUI;
    }
    const storyTrainingHidden = isArcadeUI || !openedWithSceneParam;
    if (lastHudCache.storyTrainingHidden !== storyTrainingHidden) {
      if (el.storyTrainingBadge) el.storyTrainingBadge.classList.toggle('hidden', storyTrainingHidden);
      lastHudCache.storyTrainingHidden = storyTrainingHidden;
    }

    const arcadeEnded = !!(arcadeRun && arcadeRun.state.status === 'finished');
    const isPirajaOverlay = !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'piraja');
    const isDirectTapScene = state.scene === 'OVERWORLD' || state.scene === 'EPILOGUE' || state.scene === 'CELEBRATION';
    const showTouch = !!(touchVisible && !inTitle && !arcadeEnded && !isPirajaOverlay && !dlgCurrent && !isDirectTapScene);
    if (lastHudCache.showTouch !== showTouch) {
      el.touchDeck.classList.toggle('hidden', !showTouch);
      if (!showTouch) resetTouchInputState();
      el.appShell.classList.toggle('has-touch-deck', showTouch);
      lastHudCache.showTouch = showTouch;
    }
    const mgActive = !!(activeMinigame && !isPirajaOverlay);
    if (lastHudCache.mgActive !== mgActive) {
      el.stage.classList.toggle('mg-active', mgActive);
      lastHudCache.mgActive = mgActive;
    }

    if (prevInTitle !== inTitle || prevIsArcade !== isArcadeUI || prevShowTouch !== showTouch) {
      syncViewport(false);
    }
    updateDesktopTopBand();

    if (el.bossControls) {
      const showBoss = !!(activeMinigame && activeMinigame.state && activeMinigame.state.name === 'boss' && !activeMinigame.state.delivered && !touchVisible);
      syncBossControlsVisibility(showBoss);
    }

    if (isArcadeUI) {
      if (lastHudCache.canBackMap !== false) {
        el.btnOverworld.classList.add('hidden');
        lastHudCache.canBackMap = false;
      }
      updateArcadeHUD();
      return;
    }

    // Botão de voltar ao mapa (visível nas 4 regiões fora de minigame ativo)
    const canBackMap = ['BOLANDEIRA', 'PIRAJA', 'FEDERACAO', 'CABULA'].includes(state.scene) && !activeMinigame;
    if (lastHudCache.canBackMap !== canBackMap) {
      el.btnOverworld.classList.toggle('hidden', !canBackMap);
      lastHudCache.canBackMap = canBackMap;
    }

    // Local, Status e Objetivo
    const META = {
      RIO_VERMELHO: {
        loc: 'Local: Rio Vermelho — Sala da RAC',
        status: state.allMissionsDone ? 'Status: Consolidação RAC 2026' : (state.modernizaAlert ? 'Status: 1º SEM — EFEITO DOMINÓ' : 'Status: RAC OETR 2026'),
        cls: state.allMissionsDone ? 'ok' : (state.modernizaAlert ? 'alert' : ''),
        obj: !state.racDone ? 'Objetivo: Conduzir a RAC' : (state.hasNotaTecnica ? 'Objetivo: Entrar na Sala da Assessoria ▶' : 'Objetivo: Gerar Nota Técnica na mesa'),
      },
      OVERWORLD: (() => {
        const nextNode = Maps.OVERWORLD_NODES.find(n => n.id === state.nextMissionId);
        const selNode = Maps.OVERWORLD_NODES.find(n => n.id === state.overworldSelected);
        let obj;
        if (state.allMissionsDone) {
          obj = state.overworldSelected === 'rio_vermelho'
            ? 'Objetivo: Entre no Rio Vermelho para gerar a Nota Técnica!'
            : 'Objetivo: Selecione Rio Vermelho (Base RAC / Assessoria)';
        } else if (state.overworldSelected === state.nextMissionId) {
          obj = `Objetivo: Entre em ${nextNode ? nextNode.name : 'Bolandeira'} para iniciar a missão`;
        } else if (state.overworldSelected && state.completed[state.overworldSelected]) {
          obj = `Objetivo: Revisitar ${selNode ? selNode.name : ''} ou ir para ${nextNode ? nextNode.name : 'Bolandeira'}`;
        } else {
          obj = `Objetivo: Próxima etapa é ${nextNode ? nextNode.name : 'Bolandeira'} (${state.completedCount}/4)`;
        }
        return {
          loc: 'Local: Mapa de Salvador',
          status: `Progresso: ${state.completedCount}/4 OETRs`,
          cls: state.allMissionsDone ? 'ok' : '',
          obj,
        };
      })(),
      BOLANDEIRA: {
        loc: 'Local: OETR-1 Bolandeira',
        status: 'Status: CONSÓRCIO BOLANDEIRA (Pós-DL)',
        cls: state.completed.bolandeira ? 'ok' : 'alert',
        obj: 'Indicador: Redes Lavadas (Meta 40 km)',
      },
      PIRAJA: {
        loc: 'Local: OETR-3 Pirajá',
        status: 'Status: HYDROSSISTEM (Pós-DL)',
        cls: state.completed.piraja ? 'ok' : 'alert',
        obj: 'Indicador: IVRE (Meta ≤ 4,80 OS/km)',
      },
      FEDERACAO: {
        loc: 'Local: OETR-2 Federação',
        status: 'Status: CONSÓRCIO EL (Redes & Ramais)',
        cls: state.completed.federacao ? 'ok' : 'alert',
        obj: 'Indicador: ISE (Meta ≤ 6,36 OS/km)',
      },
      CABULA: {
        loc: 'Local: OETR-4 Cabula',
        status: 'Status: CONSÓRCIO EL (ProcessFlow)',
        cls: state.completed.cabula ? 'ok' : 'alert',
        obj: 'Indicador: IRE (Meta ≤ 20,0 h/SS)',
      },
      ASSESSORIA: {
        loc: 'Local: Sala da Assessoria',
        status: state.bossDefeated ? 'Status: APROVADA COM LOUVOR ✅' : 'BOSS FINAL: Defesa da Nota Técnica!',
        cls: state.bossDefeated ? 'ok' : 'alert',
        obj: 'Objetivo: Protocolar Nota Técnica RAC 2026',
      },
      EPILOGUE: {
        loc: 'Local: RAC OETR 2026 — Balanço',
        status: 'Nota Técnica Validada ✅',
        cls: 'ok',
        obj: '247,8 km · IRE 17,8h · SRP Out 99,4%!',
      },
      CELEBRATION: {
        loc: 'Local: Orla do Rio Vermelho',
        status: 'Encerramento RAC OETR 2026 🎉',
        cls: 'ok',
        obj: 'Parabéns às 4 OETRs!',
      },
    }[state.scene] || { loc: 'OETR', status: '', cls: '', obj: '' };

    if (lastHudCache.loc !== META.loc) {
      el.hudLocal.textContent = META.loc;
      lastHudCache.loc = META.loc;
    }
    if (lastHudCache.status !== META.status) {
      el.hudStatus.textContent = META.status;
      lastHudCache.status = META.status;
    }
    if (lastHudCache.cls !== META.cls) {
      el.hudStatus.className = 'hud-pill hud-status ' + META.cls;
      lastHudCache.cls = META.cls;
    }
    if (lastHudCache.obj !== META.obj) {
      el.hudObjective.textContent = META.obj;
      lastHudCache.obj = META.obj;
    }
    const levelText = LEVELS[state.levelIndex];
    if (lastHudCache.level !== levelText) {
      el.hudLevel.textContent = levelText;
      lastHudCache.level = levelText;
    }
    const xpPct = `${Math.round((state.levelIndex / 5) * 100)}%`;
    if (el.hudXpFill && lastHudCache.xpPct !== xpPct) {
      el.hudXpFill.style.width = xpPct;
      lastHudCache.xpPct = xpPct;
    }

    // 4 Selos da Nota Técnica
    MISSION_ORDER.forEach(k => {
      const done = !!state.completed[k];
      if (lastHudCache.seals[k] !== done) {
        const node = document.getElementById(`seal-${k}`);
        if (node) node.classList.toggle('done', done);
        lastHudCache.seals[k] = done;
      }
    });
  }

  function openInventory() {
    resetTouchInputState();
    stopPlayerMotion();
    el.invLevelText.textContent = `Nível Atual: ${LEVELS[state.levelIndex]}`;
    el.invList.innerHTML = '';
    INVENTORY_CATALOG.forEach(item => {
      const owned = !!state.inventory[item.id];
      const div = document.createElement('div');
      div.className = 'inv-slot ' + (owned ? 'owned' : 'locked');
      div.innerHTML = `<strong>${item.icon} ${owned ? item.name : '??? (Bloqueado)'}</strong><span>${owned ? item.desc : 'Avance na missão para desbloquear.'}</span>`;
      el.invList.appendChild(div);
    });
    el.invOverlay.classList.remove('hidden');
  }

  // ==================== AÇÃO PRINCIPAL (ESPAÇO / BOTÃO AÇÃO) ====================
  function handleMainAction() {
    Audio.unlock();

    // Modais com prioridade
    if (!el.titleOverlay.classList.contains('hidden')) {
      startNewGame();
      return;
    }
    if (!el.modOverlay.classList.contains('hidden')) {
      onModernizaDismissed();
      return;
    }
    if (!el.tlOverlay.classList.contains('hidden')) {
      el.tlOverlay.classList.add('hidden');
      enterScene('OVERWORLD');
      return;
    }
    if (!el.achOverlay.classList.contains('hidden')) {
      el.achOverlay.classList.add('hidden');
      const cb = achOnContinue;
      achOnContinue = null;
      if (cb) cb();
      return;
    }
    if (!el.invOverlay.classList.contains('hidden')) {
      el.invOverlay.classList.add('hidden');
      return;
    }
    if (dlgCurrent) {
      advanceDialogue();
      return;
    }
    if (!el.epOverlay.classList.contains('hidden')) {
      Audio.sfx.select();
      enterScene('CELEBRATION');
      return;
    }
    if (el.arcResultOverlay && !el.arcResultOverlay.classList.contains('hidden')) {
      return;
    }
    if (el.arcFlashOverlay && !el.arcFlashOverlay.classList.contains('hidden')) {
      return;
    }
    if (!el.credOverlay.classList.contains('hidden')) {
      restartToTitle();
      return;
    }
    if (state.scene === 'OVERWORLD') {
      enterSelectedOverworldNode();
      return;
    }
    if (activeMinigame && activeMinigame.triggerAction) {
      activeMinigame.triggerAction();
      return;
    }

    // Interação no mapa 2D
    const near = getNearestInteractable();
    if (near && near.action) {
      Audio.sfx.select();
      near.action();
    }
  }

  function cleanupArcadeState() {
    if (arcadeBgTimer) {
      clearInterval(arcadeBgTimer);
      arcadeBgTimer = null;
    }
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    activeMinigame = null;
    arcadeRun = null;
    arcadeSummary = null;
    arcadeSavedEntryId = null;
    arcadeLastReceiptCode = null;
    arcadeStarting = false;
    arcadeHiddenStartMs = 0;
    lastBlurRecordedAt = 0;
    el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
    resetEffectsAndInput();
    resetAllOverlaysAndQueues();
    Audio.stopMusic();
  }

  function enterArcadeStage(stage) {
    if (!arcadeRun || arcadeRun.state.status !== 'running') return;
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    activeMinigame = null;
    walkTarget = null;
    stopPlayerMotion();
    player.celebrating = false; player.walkTimer = 0; player.lastStepCol = 0;
    el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
    gameAPI.hideBark();

    state.scene = stage.scene;
    state.hasNotaTecnica = stage.id === 'boss';

    if (stage.id === 'bolandeira') {
      player.x = 80; player.y = 225; player.dir = 'right';
    } else if (stage.id === 'piraja') {
      player.x = 95; player.y = 175; player.dir = 'right';
    } else if (stage.id === 'federacao') {
      player.x = 400; player.y = 215; player.dir = 'down';
    } else if (stage.id === 'cabula') {
      player.x = 80; player.y = 240; player.dir = 'right';
    } else if (stage.id === 'boss') {
      player.x = 74; player.y = 246; player.dir = 'right';
    }
    startMinigame(stage.id);
    updateHUD();
    syncViewport(true);
  }

  async function renderArcadeLeaderboard(highlightEntryId = null) {
    if (!Leaderboard || !el.arcLeaderboardList) return;
    let entries;
    try {
      entries = await Leaderboard.getLeaderboard(15);
    } catch (err) {
      el.arcLeaderboardList.innerHTML = '';
      const errEl = document.createElement('div');
      errEl.className = 'arc-lb-empty';
      errEl.textContent = `⚠️ ${(err && err.message) || 'Não foi possível carregar o placar online. Tente novamente.'}`;
      el.arcLeaderboardList.appendChild(errEl);
      return;
    }
    el.arcLeaderboardList.innerHTML = '';
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'arc-lb-empty';
      empty.textContent = 'Ainda não há pontuações registradas. Seja o primeiro!';
      el.arcLeaderboardList.appendChild(empty);
      return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    entries.forEach((entry, idx) => {
      const isMe = highlightEntryId && (entry.id === highlightEntryId || entry.nickname === highlightEntryId);
      const row = document.createElement('div');
      row.className = 'arc-lb-row' + (idx < 3 ? ' top3' : '') + (isMe ? ' me' : '');

      const posEl = document.createElement('span');
      posEl.className = 'arc-lb-pos';
      posEl.textContent = idx < 3 ? medals[idx] : `#${idx + 1}`;

      const nameEl = document.createElement('span');
      nameEl.className = 'arc-lb-name';
      nameEl.textContent = entry.nickname;

      const timeEl = document.createElement('span');
      timeEl.className = 'arc-lb-time';
      timeEl.textContent = Arcade.formatDurationMs(entry.durationMs);

      const scoreEl = document.createElement('span');
      scoreEl.className = 'arc-lb-score';
      scoreEl.textContent = `${entry.score} pts`;

      row.appendChild(posEl);
      row.appendChild(nameEl);
      row.appendChild(timeEl);
      row.appendChild(scoreEl);
      el.arcLeaderboardList.appendChild(row);
    });
  }

  async function openArcadeResult(summary) {
    if (arcadeBgTimer) {
      clearInterval(arcadeBgTimer);
      arcadeBgTimer = null;
    }
    if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
    activeMinigame = null;
    el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
    if (el.arcFlashOverlay) el.arcFlashOverlay.classList.add('hidden');
    gameAPI.hideBark();

    arcadeSummary = summary;
    arcadeSavedEntryId = null;

    if (summary.outcome === 'victory') {
      Audio.playMusic('victory');
      el.arcResHeader.textContent = '🏆 NOTA ENTREGUE — VITÓRIA ARCADE!';
    } else if (summary.outcome === 'no_lives') {
      Audio.playMusic('title');
      el.arcResHeader.textContent = '💔 VIDAS ESGOTADAS — PONTOS PRESERVADOS!';
    } else {
      Audio.playMusic('title');
      el.arcResHeader.textContent = '⏰ TEMPO ESGOTADO (0:00) — PONTOS PRESERVADOS!';
    }

    el.arcResTrainingBanner.classList.toggle('hidden', !summary.training);

    const b = summary.breakdown || {};
    el.arcResStats.innerHTML = '';
    const statsData = [
      { label: 'Pontuação Final', value: `${summary.score} pts`, highlight: true },
      { label: 'Tempo Total', value: Arcade.formatDurationMs(summary.durationMs) },
      { label: 'Etapas Perfeitas', value: `${summary.perfectStages.length} (+${b.perfectBonus || 0})` },
      { label: 'Pontos das Etapas', value: `${b.stagePoints || 0} pts` },
      { label: 'Bônus Tempo Boss', value: `+${b.timeBonus || 0} pts` },
      { label: 'Bônus Vidas', value: `+${b.livesBonus || 0} pts` },
    ];
    statsData.forEach(s => {
      const box = document.createElement('div');
      box.className = 'arc-stat-box' + (s.highlight ? ' highlight' : '');
      const sm = document.createElement('small');
      sm.textContent = s.label;
      const st = document.createElement('strong');
      st.textContent = s.value;
      box.appendChild(sm);
      box.appendChild(st);
      el.arcResStats.appendChild(box);
    });

    el.arcReceiptBox.classList.add('hidden');
    if (el.arcSaveErrorBox) el.arcSaveErrorBox.classList.add('hidden');
    const savedPlayer = Leaderboard.getPlayerSnapshot ? Leaderboard.getPlayerSnapshot() : null;
    el.arcNicknameInput.value = (savedPlayer && savedPlayer.savedBaseNickname) ? savedPlayer.savedBaseNickname : '';
    el.btnArcSubmitScore.disabled = false;
    el.arcNicknameForm.classList.toggle('hidden', !!summary.training);

    if (summary.training && Leaderboard.getLastReceiptSnapshot) {
      const lastRec = Leaderboard.getLastReceiptSnapshot();
      if (lastRec && lastRec.receiptCode) {
        arcadeLastReceiptCode = lastRec.receiptCode;
        el.arcReceiptCode.textContent = lastRec.receiptCode;
        if (el.arcReceiptNick) el.arcReceiptNick.textContent = lastRec.nickname || '';
        el.arcReceiptRank.textContent = lastRec.rank ? `Última colocação oficial: #${lastRec.rank}` : '';
        el.arcReceiptBox.classList.remove('hidden');
      }
    }

    await renderArcadeLeaderboard();
    el.arcResultOverlay.classList.remove('hidden');
    updateHUD();
    refreshTitleChancesUI();
  }

  async function openRankingBoard() {
    Audio.unlock();
    Audio.sfx.select();
    arcadeSummary = null;
    arcadeSavedEntryId = null;
    el.arcResHeader.textContent = '🏆 RANKING OFICIAL — MODO ARCADE';
    el.arcResTrainingBanner.classList.add('hidden');
    el.arcResStats.innerHTML = '';
    el.arcNicknameForm.classList.add('hidden');
    if (el.arcSaveErrorBox) el.arcSaveErrorBox.classList.add('hidden');

    const lastRec = Leaderboard.getLastReceiptSnapshot ? Leaderboard.getLastReceiptSnapshot() : null;
    if (lastRec && lastRec.receiptCode) {
      arcadeLastReceiptCode = lastRec.receiptCode;
      el.arcReceiptCode.textContent = lastRec.receiptCode;
      if (el.arcReceiptNick) el.arcReceiptNick.textContent = lastRec.nickname || '';
      el.arcReceiptRank.textContent = lastRec.rank ? `Posição no ranking: #${lastRec.rank}` : '';
      el.arcReceiptBox.classList.remove('hidden');
    } else {
      arcadeLastReceiptCode = null;
      el.arcReceiptBox.classList.add('hidden');
    }

    await renderArcadeLeaderboard();
    el.arcResultOverlay.classList.remove('hidden');
  }

  function tickArcadeFromWallClock() {
    if (!arcadeRun || arcadeRun.state.status !== 'running') return;
    const now = performance.now();
    const wallDeltaMs = Math.max(0, now - arcadeLastWallMs);
    arcadeLastWallMs = now;
    arcadeRun.advanceWallTime(wallDeltaMs, (fixedDt) => {
      stepArcadeGameplay(fixedDt);
    });
    if (arcadeRun && arcadeRun.state.status === 'running') {
      updateArcadeHUD();
    }
  }

  async function startArcadeRun(startStageIdx = 0, runOpts = {}) {
    if (arcadeStarting) return;
    arcadeStarting = true;
    Audio.unlock();
    Audio.sfx.select();

    const initialIdx = Number.isInteger(startStageIdx)
      ? Math.max(0, Math.min(Arcade.STAGES.length - 1, startStageIdx))
      : 0;

    cleanupArcadeState();
    arcadeStarting = true;
    state = createInitialState();
    if (el.titleRemoteError) el.titleRemoteError.classList.add('hidden');

    const chances = Leaderboard.getChancesSnapshot();
    const forceTraining = !!runOpts.forceTraining || openedWithSceneParam || chances.exhausted || chances.seasonOpen === false;
    let runMeta;
    try {
      runMeta = await Leaderboard.startRun({ training: forceTraining, platform: detectPlatform() });
    } catch (err) {
      arcadeStarting = false;
      el.titleOverlay.classList.remove('hidden');
      if (el.titleRemoteError) {
        if (el.titleRemoteErrorMsg) {
          el.titleRemoteErrorMsg.textContent = `⚠️ ${(err && err.message) || 'Falha ao conectar com o placar online.'}`;
        }
        el.titleRemoteError.classList.remove('hidden');
      }
      Audio.sfx.error();
      refreshTitleChancesUI();
      return;
    }
    el.titleOverlay.classList.add('hidden');
    arcadeStarting = false;
    refreshTitleChancesUI();

    arcadeLastWallMs = performance.now();
    arcadeRun = Arcade.createArcadeRun({
      runId: runMeta.runId,
      training: runMeta.training,
      platform: detectPlatform(),
      hooks: {
        onFlashCardStart(info) {
          if (activeMinigame && activeMinigame.cleanup) activeMinigame.cleanup();
          activeMinigame = null;
          el.stage.classList.remove('mg-active', 'mg-federacao', 'mg-boss');
          walkTarget = null;
          player.vx = 0; player.vy = 0; player.frame = 0; player.running = false;
          gameAPI.hideBark();

          if (info.reason === 'stalled') {
            el.arcFlashStatus.textContent = `⏱️ TRAVA 25s — ${info.prevStage.name.toUpperCase()} AVANÇADA`;
            el.arcFlashStatus.classList.add('stalled');
            el.arcFlashBonus.textContent = 'Pontos conquistados preservados (sem bônus da etapa)';
          } else {
            el.arcFlashStatus.textContent = `✅ ${info.prevStage.name.toUpperCase()} CONCLUÍDA!`;
            el.arcFlashStatus.classList.remove('stalled');
            el.arcFlashBonus.textContent = info.perfectAwarded ? `✨ ETAPA PERFEITA +${Arcade.PERFECT_STAGE_BONUS} pts!` : 'Boa! Seguindo para a próxima etapa!';
          }
          el.arcFlashNextTitle.textContent = info.nextStage.shortTitle;
          el.arcFlashNextGoal.textContent = info.nextStage.goalText;
          el.arcFlashOverlay.classList.remove('hidden');
          Audio.sfx.clock();
        },
        onFlashCardEnd(info) {
          el.arcFlashOverlay.classList.add('hidden');
          enterArcadeStage(info.nextStage);
        },
        onRunFinished(summary) {
          openArcadeResult(summary);
        },
      },
    });

    arcadeBgTimer = setInterval(() => {
      if (arcadeRun && arcadeRun.state.status === 'running' && document.hidden) {
        tickArcadeFromWallClock();
      }
    }, 250);

    if (initialIdx > 0) {
      arcadeRun.state.stageIdx = initialIdx;
      arcadeRun.state.stagePoolRemaining = Arcade.STAGES[initialIdx].poolPoints;
    }
    enterArcadeStage(Arcade.STAGES[initialIdx]);
  }

  function startNewGame() {
    Audio.unlock();
    Audio.sfx.select();
    cleanupArcadeState();
    state = createInitialState();
    player.x = 108;
    player.y = 244;
    player.dir = 'right';
    el.titleOverlay.classList.add('hidden');
    enterScene('RIO_VERMELHO');
  }

  function restartToTitle() {
    Audio.unlock();
    Audio.sfx.select();
    cleanupArcadeState();
    state = createInitialState();
    player.x = 112;
    player.y = 245;
    player.dir = 'right';
    el.titleOverlay.classList.remove('hidden');
    if (el.titleRemoteError) el.titleRemoteError.classList.add('hidden');
    refreshTitleChancesUI();
    syncRemoteChancesUI();
    updateHUD();
    syncViewport(true);
    Audio.playMusic('title');
  }

  // ==================== LOOP DE ATUALIZAÇÃO ====================
  function updateVisualEffects(dt) {
    time += dt;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime <= 0) shakeMag = 0;
    }

    if (barkTimer > 0) {
      barkTimer -= dt;
      if (barkTimer <= 0) gameAPI.hideBark();
    }

    // Partículas e textos flutuantes
    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.noGravity) p.vy += 180 * dt;
      p.life -= dt;
    });
    particles = particles.filter(p => p.life > 0);

    floatingTexts.forEach(ft => {
      ft.y -= 28 * dt;
      ft.life -= dt;
    });
    floatingTexts = floatingTexts.filter(ft => ft.life > 0);
  }

  function stepArcadeGameplay(dt) {
    if (!arcadeRun || arcadeRun.state.status !== 'running') return;
    if (activeMinigame) {
      activeMinigame.update(dt);
      if (activeMinigame && activeMinigame.state && (activeMinigame.state.done || activeMinigame.state.delivered)) {
        player.vx = 0;
        player.vy = 0;
        player.frame = 0;
        player.running = false;
      }
    }
  }

  function updateCamera(dt) {
    if (!Viewport) return;
    const target = Viewport.computeCameraTarget(vpLayout, player.x, player.y);
    Viewport.stepCamera(camera, target, dt, vpLayout, 9);
  }

  function update(dt) {
    updateVisualEffects(dt);

    if (arcadeRun) {
      tickArcadeFromWallClock();
      updateCamera(dt);
      if (vpLayout && vpLayout.isDesktop && state.scene !== 'TITLE') {
        updateDesktopTopBand();
      }
      return;
    }

    // Efeito máquina de escrever no diálogo (Modo História)
    if (dlgCurrent && dlgCharIdx < dlgCurrent.text.length) {
      dlgTextTimer += dt;
      while (dlgTextTimer >= TYPEWRITER_CHAR_SEC && dlgCharIdx < dlgCurrent.text.length) {
        dlgTextTimer -= TYPEWRITER_CHAR_SEC;
        dlgCharIdx++;
        if (dlgCharIdx % 4 === 0) Audio.sfx.talk(dlgCurrent.speaker);
      }
      el.dlgText.textContent = dlgCurrent.text.slice(0, dlgCharIdx);
    }

    // Pausa lógica de movimento quando diálogo/modal está aberto
    const modalOpen = isModalOpen();

    if (state.scene === 'CELEBRATION') {
      creditTimer += dt;
      if (creditTimer >= CELEBRATION_CREDIT_SEC) {
        creditTimer = 0;
        creditIdx++;
        updateCelebrationSpeech();
      }
      return;
    }

    if (modalOpen) return;

    if (state.scene === 'OVERWORLD') {
      // Navegação por teclado/joystick entre pinos do mapa
      return;
    }

    if (activeMinigame) {
      activeMinigame.update(dt);
      if (activeMinigame && activeMinigame.state && (activeMinigame.state.done || activeMinigame.state.delivered)) {
        player.vx = 0;
        player.vy = 0;
        player.frame = 0;
        player.running = false;
      }
      updateCamera(dt);
      if (vpLayout && vpLayout.isDesktop && state.scene !== 'TITLE') {
        updateDesktopTopBand();
      }
      return;
    }

    // Movimentação livre estilo RPG 2D Top-Down
    gameAPI.movePlayer(dt);

    // Entrada automática ao atravessar a porta dourada da Assessoria
    if (state.scene === 'RIO_VERMELHO' && state.hasNotaTecnica && player.x >= 752 && Math.abs(player.y - 244) < 55) {
      walkTarget = null;
      enterScene('ASSESSORIA');
      return;
    }

    // Atualiza etiqueta contextual do botão de ação
    const near = getNearestInteractable();
    gameAPI.setActionLabel(near ? near.prompt : 'AÇÃO');
    updateCamera(dt);
  }

  // ==================== LOOP DE RENDERIZAÇÃO ====================
  function drawScreenBackdrop(sw, sh) {
    if (state.scene === 'OVERWORLD') {
      const seaGrad = ctx.createLinearGradient(0, 0, 0, sh);
      seaGrad.addColorStop(0, '#4eb3ce');
      seaGrad.addColorStop(0.32, '#3d98c0');
      seaGrad.addColorStop(0.68, '#2d7aa7');
      seaGrad.addColorStop(1, '#1d5482');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, sw, sh);
      // Ondulações sutis de oceano contínuo para evitar faixas chapadas
      ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
      for (let i = 0; i < 24; i++) {
        const wx = ((i * 67 + time * 10) % (sw + 40)) - 20;
        const wy = 24 + ((i * 53) % Math.max(80, sh - 48));
        ctx.fillRect(wx, wy, 18, 2);
      }
      return;
    }
    if (state.scene === 'TITLE' || state.scene === 'CELEBRATION') {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, sh);
      bgGrad.addColorStop(0, '#082f49');
      bgGrad.addColorStop(0.55, '#0c4a6e');
      bgGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, sw, sh);
      return;
    }
    if (state.scene === 'RIO_VERMELHO' || state.scene === 'ASSESSORIA') {
      const offGrad = ctx.createLinearGradient(0, 0, 0, sh);
      offGrad.addColorStop(0, '#0f172a');
      offGrad.addColorStop(0.5, '#1e293b');
      offGrad.addColorStop(1, '#0b1426');
      ctx.fillStyle = offGrad;
      ctx.fillRect(0, 0, sw, sh);
      return;
    }
    const cityGrad = ctx.createLinearGradient(0, 0, 0, sh);
    cityGrad.addColorStop(0, '#0b1e38');
    cityGrad.addColorStop(0.5, '#162c4a');
    cityGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = cityGrad;
    ctx.fillRect(0, 0, sw, sh);
  }

  function drawScreenBackdropClipped(sw, sh) {
    const ws = vpLayout.worldScale || 1;
    const mx = -camera.x * ws;
    const my = -camera.y * ws;
    const mw = Maps.W * ws;
    const mh = Maps.H * ws;
    const fullyCovered = mx <= 0.5 && my <= 0.5 && (mx + mw) >= sw - 0.5 && (my + mh) >= sh - 0.5;
    if (fullyCovered) return;

    const isOpaqueField = state.scene !== 'OVERWORLD' && state.scene !== 'TITLE' && state.scene !== 'CELEBRATION';
    if (isOpaqueField) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, sw, sh);
      ctx.rect(Math.ceil(mx), Math.ceil(my), Math.floor(mw), Math.floor(mh));
      ctx.clip('evenodd');
      drawScreenBackdrop(sw, sh);
      ctx.restore();
      return;
    }
    drawScreenBackdrop(sw, sh);
  }

  function draw() {
    const dpr = vpLayout.dpr || 1;
    const tx = vpLayout.renderScaleX || dpr;
    const ty = vpLayout.renderScaleY || dpr;
    const sw = vpLayout.screenW || Maps.W;
    const sh = vpLayout.screenH || Maps.H;

    ctx.setTransform(tx, 0, 0, ty, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (vpLayout.mode !== 'desktop') {
      drawScreenBackdropClipped(sw, sh);
    }

    ctx.save();
    if (shakeMag > 0) {
      ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    }
    if (vpLayout.mode !== 'desktop') {
      ctx.scale(vpLayout.worldScale, vpLayout.worldScale);
      ctx.translate(-camera.x, -camera.y);
    }

    if (state.scene === 'TITLE' || state.scene === 'CELEBRATION') {
      Maps.drawCelebration(ctx, time, state.scene === 'TITLE');
      const cast = [
        { role: 'bolandeira', x: 136, tag: getCharShort('bolandeira', 'José Souza') },
        { role: 'piraja',     x: 224, tag: getCharShort('piraja', 'João') },
        { role: 'gerente',    x: 312, tag: getCharShort('gerente', 'Marília'), doc: state.scene === 'CELEBRATION' },
        { role: 'federacao',  x: 400, tag: getCharShort('federacao', 'Leonardo') },
        { role: 'cabula',     x: 488, tag: getCharShort('cabula', 'Exuperio') },
        { role: 'rafael',     x: 576, tag: getCharShort('rafael', 'Rafael') },
        { role: 'assessor',   x: 664, tag: getCharShort('assessor', 'Assessor') },
      ];
      const castY = state.scene === 'CELEBRATION' ? 286 : 408;
      cast.forEach((c, i) => {
        Sprites.drawCharacter(ctx, c.x, castY, c.role, {
          dir: 'down',
          celebrate: state.scene === 'CELEBRATION',
          holdingDoc: c.doc,
          scale: state.scene === 'TITLE' ? 1.15 : 1.05,
          time,
          tag: state.scene === 'CELEBRATION' ? c.tag : null,
        });
        if (state.scene === 'CELEBRATION') {
          const em = ['❤️', '⭐', '🏆', '🎉', '✅', '🤝', '👏'][i];
          Sprites.drawEmote(ctx, c.x, castY - 68, em, time + i * 0.6);
        }
      });
    } else if (state.scene === 'OVERWORLD') {
      Maps.drawOverworld(ctx, state, time, state.overworldSelected, {
        skipTitlePlate: true,
        seamlessEdges: vpLayout.mode !== 'desktop',
        portraitMode: !!vpLayout.isPortrait,
        portraitTall: !!(vpLayout.isPortrait && vpLayout.viewH >= 1300),
      });
      // Gerente Rafael (OE/OET) presente no nó Base RAC (Rio Vermelho)
      const rvNode = Maps.OVERWORLD_NODES.find(n => n.id === 'rio_vermelho');
      if (rvNode) {
        Sprites.drawCharacter(ctx, rvNode.x + 39, rvNode.y + 19, 'rafael', {
          dir: 'down', celebrate: !!state.allMissionsDone, scale: 0.64, time,
        });
      }
      // Mini-Marília em spritesheet HD junto ao pino selecionado (0 px sobreposição com PRÓXIMA)
      const selNode = Maps.OVERWORLD_NODES.find(n => n.id === state.overworldSelected);
      if (selNode) {
        Sprites.drawCharacter(ctx, selNode.x - 46, selNode.y + 22, 'gerente', {
          dir: 'right', frame: 1 + (Math.floor(time * 8.5) % 8), running: true, scale: 0.78, time,
        });
      }
    } else {
      // Desenha mapa atual
      if (state.scene === 'RIO_VERMELHO') Maps.drawRioVermelho(ctx, state, time);
      else if (state.scene === 'BOLANDEIRA') Maps.drawBolandeira(ctx, state, time, activeMinigame && activeMinigame.state);
      else if (state.scene === 'PIRAJA') Maps.drawPiraja(ctx, state, time);
      else if (state.scene === 'FEDERACAO') Maps.drawFederacao(ctx, state, time);
      else if (state.scene === 'CABULA') Maps.drawCabula(ctx, state, time, activeMinigame && activeMinigame.state);
      else if (state.scene === 'ASSESSORIA') Maps.drawAssessoria(ctx, state, time, activeMinigame && activeMinigame.state.name === 'boss');

      // Coleta NPCs + Gerente e ordena por profundidade Y (com frustum culling horizontal)
      const camMinX = vpLayout.mode === 'desktop' ? -80 : camera.x - 80;
      const camMaxX = vpLayout.mode === 'desktop' ? Maps.W + 80 : camera.x + (vpLayout.viewW || Maps.W) + 80;
      const renderables = [];
      const interactables = getSceneInteractables();
      const hideAssessorStatic = activeMinigame && activeMinigame.state.name === 'boss';

      interactables.forEach(item => {
        if (!item.npc) return;
        if (hideAssessorStatic && item.id === 'assessor_npc') return;
        if (item.npc.x < camMinX || item.npc.x > camMaxX) return;
        renderables.push({
          y: item.npc.y,
          draw: () => {
            Sprites.drawCharacter(ctx, item.npc.x, item.npc.y, item.npc.role, {
              dir: item.npc.dir,
              celebrate: item.npc.celebrate || (state.scene === 'RIO_VERMELHO' && state.allMissionsDone),
              time,
              tag: item.npc.tag,
            });
            // Emote de exclamação sobre quem inicia a missão da região
            if (!activeMinigame && item.prompt && (item.prompt.includes('Iniciar') || item.prompt.includes('Abrir') || item.prompt.includes('Assessor'))) {
              Sprites.drawEmote(ctx, item.npc.x, item.npc.y - 64, '❗', time);
            }
          },
        });
      });

      // Gerente da OETR (protagonista, com feedback visual de i-frames pós-stun)
      renderables.push({
        y: player.y,
        draw: () => {
          const invulnBlink = activeMinigame && activeMinigame.state && activeMinigame.state.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;
          if (invulnBlink) ctx.globalAlpha = 0.45;
          const isPlayerCelebrating = !!(
            player.celebrating ||
            (activeMinigame && activeMinigame.state && (activeMinigame.state.done || activeMinigame.state.delivered)) ||
            !el.achOverlay.classList.contains('hidden')
          );
          Sprites.drawCharacter(ctx, player.x, player.y, 'gerente', {
            dir: player.dir,
            frame: player.frame,
            running: player.running,
            celebrate: isPlayerCelebrating,
            holdingDoc: state.hasNotaTecnica,
            time,
            tag: getCharShort('gerente', 'Marília'),
            tagColor: '#7dd3fc',
          });
          ctx.globalAlpha = 1;
        },
      });

      renderables.sort((a, b) => a.y - b.y);
      renderables.forEach(r => r.draw());

      // Indicador flutuante na mesa da RAC / porta da Assessoria
      if (!activeMinigame && state.scene === 'RIO_VERMELHO') {
        if (!state.racDone && 304 >= camMinX && 304 <= camMaxX) {
          Sprites.drawEmote(ctx, 304, 212, '❗', time);
        } else if (state.allMissionsDone && !state.hasNotaTecnica && 304 >= camMinX && 304 <= camMaxX) {
          Sprites.drawEmote(ctx, 304, 212, '📜', time);
        } else if (state.hasNotaTecnica && 765 >= camMinX && 765 <= camMaxX) {
          Sprites.drawEmote(ctx, 765, 224, '🚪', time);
        }
      }

      // Prompt contextual sobre objeto/NPC próximo
      const near = getNearestInteractable();
      if (near && near.prompt && !dlgCurrent && near.x >= camMinX && near.x <= camMaxX) {
        const py = near.y - (near.npc ? 68 : 54);
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(near.prompt).width + 18;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        ctx.roundRect(near.x - tw / 2, py - 12, tw, 24, 7);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillText(near.prompt, near.x, py + 4);
      }

      // Overlay de cada minigame ativo
      if (activeMinigame && activeMinigame.drawOverlay) {
        activeMinigame.drawOverlay(ctx, time);
      }
    }

    // Partículas
    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    // Textos flutuantes
    floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // Moldura sutil nos limites superior/inferior do mundo em Retrato
    if (vpLayout.isPortrait && vpLayout.mode === 'camera') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, Maps.W, Maps.H);
    }

    ctx.restore();

    // Camada de HUD em coordenadas da tela/viewport (fora do zoom da câmera!)
    ctx.setTransform(tx, 0, 0, ty, 0, 0);
    if (state.scene === 'OVERWORLD' && vpLayout.mode !== 'desktop') {
      if (vpLayout.isPortrait) {
        const plateW = sw - 16;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.beginPath(); ctx.roundRect(8, 8, plateW, 48, 12); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '800 13px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.fillText('🗺️ MAPA OPERACIONAL — SALVADOR', sw / 2, 23);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        const sub = state.allMissionsDone
          ? '4/4 OETRs concluídas · Toque em Rio Vermelho (Base RAC)'
          : `RAC OETR 2026 · ${state.completedCount}/4 OETRs · Toque em um pino`;
        ctx.fillText(sub, sw / 2, 41);
      } else {
        const plateW = Math.min(sw - 16, 286);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath(); ctx.roundRect(8, 8, plateW, 34, 10); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.font = `800 ${plateW < 270 ? '11.5' : '13'}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('🗺️ MAPA OPERACIONAL — SALVADOR', 18, 25);
      }
    }
    if (activeMinigame && activeMinigame.drawScreenHUD) {
      activeMinigame.drawScreenHUD(ctx, time, vpLayout, camera);
    }
  }

  // ==================== EVENTOS DE ENTRADA (PC + CELULAR) ====================
  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement && document.activeElement.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }

    keys[e.code] = true;

    if (['Space', 'Enter'].includes(e.code)) {
      e.preventDefault();
      handleMainAction();
      return;
    }

    // Overworld navegação por setas/WASD
    if (state.scene === 'OVERWORLD' && !isModalOpen()) {
      const ids = Maps.OVERWORLD_NODES.map(n => n.id);
      const idx = ids.indexOf(state.overworldSelected);
      if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowDown' || e.code === 'KeyS') {
        selectOverworldNode(ids[(idx + 1) % ids.length]);
        Audio.sfx.select();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        selectOverworldNode(ids[(idx - 1 + ids.length) % ids.length]);
        Audio.sfx.select();
      }
    }

    // Atalhos de minigame (1/2 na Federação, Q/Z para girar anti-horário em Pirajá)
    if (!isModalOpen() && activeMinigame && activeMinigame.handleKey) {
      if (e.key === '1' || e.key === '2' || e.key === 'q' || e.key === 'Q' || e.key === 'z' || e.key === 'Z') {
        activeMinigame.handleKey(e.key);
      }
    }

    if (e.code === 'Escape' && !el.invOverlay.classList.contains('hidden')) {
      el.invOverlay.classList.add('hidden');
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('blur', () => {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    if (arcadeRun && arcadeRun.state.status === 'running') {
      const now = performance.now();
      if (now - lastBlurRecordedAt > 50) {
        lastBlurRecordedAt = now;
        arcadeRun.recordBlur();
      }
    }
  });

  // Clique / Toque direto no Canvas (Overworld pins, PVs, Chamados da Federação, NPCs)
  bindTap(canvas, (e) => {
    Audio.unlock();
    if (isModalOpen()) return;
    const pt = e.touches && e.touches[0] ? e.touches[0] : e;
    const rect = canvas.getBoundingClientRect();
    const sx = ((pt.clientX - rect.left) / Math.max(1, rect.width)) * (vpLayout.screenW || Maps.W);
    const sy = ((pt.clientY - rect.top) / Math.max(1, rect.height)) * (vpLayout.screenH || Maps.H);
    const worldPt = Viewport ? Viewport.screenToWorld(vpLayout, camera, sx, sy) : { x: sx, y: sy };
    const cx = worldPt.x;
    const cy = worldPt.y;
    const clampedWalk = () => ({
      x: Math.max(20, Math.min(Maps.W - 20, cx)),
      y: Math.max(90, Math.min(Maps.H - 22, cy)),
    });

    if (state.scene === 'OVERWORLD') {
      const hitRadius = vpLayout.isPortrait ? 44 : 34;
      let hit = Maps.OVERWORLD_NODES.find(n => Math.hypot(cx - n.x, cy - n.y) < hitRadius);
      if (!hit && vpLayout.isPortrait && Maps.getOverworldPortraitChipAt) {
        hit = Maps.getOverworldPortraitChipAt(cx, cy);
      }
      if (hit) {
        if (state.overworldSelected === hit.id) {
          enterSelectedOverworldNode();
        } else {
          selectOverworldNode(hit.id);
          Audio.sfx.select();
        }
      }
      return;
    }

    if (activeMinigame && activeMinigame.handleCanvasTap) {
      const consumed = activeMinigame.handleCanvasTap(cx, cy);
      // Em Bolandeira/Federação/Cabula/Boss, tocar no chão também move a Gerente (se toque não foi consumido)
      if (!consumed && ['bolandeira', 'federacao', 'cabula', 'boss'].includes(activeMinigame.state.name)) {
        if (!(activeMinigame.state.name === 'bolandeira' && activeMinigame.state.activePv)) {
          walkTarget = clampedWalk();
        }
      }
      return;
    }

    if (activeMinigame && ['cabula', 'boss'].includes(activeMinigame.state.name)) {
      walkTarget = clampedWalk();
      return;
    }

    // Permite tocar diretamente em NPCs ou objetos próximos no mapa (ou caminhar até lá)
    if (!dlgCurrent) {
      const hitItem = getSceneInteractables().find(it => it.prompt && distToInteractable(it, cx, cy) < 42);
      if (hitItem) {
        const limit = (hitItem.box ? hitItem.box.pad : hitItem.r) + 90;
        if (distToInteractable(hitItem, player.x, player.y) <= limit) {
          walkTarget = null;
          Audio.sfx.select();
          hitItem.action();
          return;
        }
      }
      walkTarget = clampedWalk();
    }
  });

  // Joystick Virtual (Pointer Events — funciona no celular e com mouse se ativado)
  function updateJoy(clientX, clientY) {
    const rect = el.joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyVec.x = dx / maxR;
    joyVec.y = dy / maxR;
    el.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  bindTap(el.joyBase, (e) => {
    if (e.type !== 'touchstart' && e.cancelable) e.preventDefault();
    Audio.unlock();
    const pt = e.touches && e.touches[0] ? e.touches[0] : e;
    joyPointerId = e.pointerId !== undefined ? e.pointerId : 'touch';
    if (e.pointerId !== undefined && el.joyBase.setPointerCapture) {
      try {
        el.joyBase.setPointerCapture(e.pointerId);
      } catch (_) {
        // Silencioso se o ponteiro não estiver ativo (ex.: cancelado ou sintético)
      }
    }
    updateJoy(pt.clientX, pt.clientY);
  });

  el.joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoy(e.clientX, e.clientY);
  });

  el.joyBase.addEventListener('touchmove', (e) => {
    if (joyPointerId !== 'touch' || !e.touches || !e.touches[0]) return;
    updateJoy(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  function resetJoy(e) {
    if (e.type && e.type.startsWith('touch') && joyPointerId === 'touch') {
      resetTouchInputState({ clearWalkTarget: false });
      return;
    }
    if (e.pointerId !== joyPointerId) return;
    resetTouchInputState({ clearWalkTarget: false });
  }
  el.joyBase.addEventListener('pointerup', resetJoy);
  el.joyBase.addEventListener('pointercancel', resetJoy);
  el.joyBase.addEventListener('touchend', resetJoy);
  el.joyBase.addEventListener('touchcancel', resetJoy);

  // Botões da interface
  bindTap(el.btnAction, (e) => { if (e.type !== 'touchstart' && e.cancelable) e.preventDefault(); handleMainAction(); });
  if (el.btnBossAction) {
    bindTap(el.btnBossAction, (e) => {
      if (e.type !== 'touchstart' && e.cancelable) e.preventDefault();
      Audio.unlock();
      if (activeMinigame && activeMinigame.triggerAction) activeMinigame.triggerAction();
    });
  }
  el.dlgBox.addEventListener('pointerdown', (e) => { e.preventDefault(); Audio.unlock(); advanceDialogue(); });
  el.btnStart.addEventListener('click', startNewGame);
  el.btnModOk.addEventListener('click', () => { Audio.unlock(); onModernizaDismissed(); });
  el.btnTlGo.addEventListener('click', () => {
    Audio.unlock();
    el.tlOverlay.classList.add('hidden');
    enterScene('OVERWORLD');
  });
  el.btnEnterReg.addEventListener('click', () => { Audio.unlock(); enterSelectedOverworldNode(); });
  el.btnAchCont.addEventListener('click', () => {
    Audio.unlock();
    el.achOverlay.classList.add('hidden');
    const cb = achOnContinue;
    achOnContinue = null;
    if (cb) cb();
  });
  el.btnInventory.addEventListener('click', () => { Audio.unlock(); openInventory(); });
  el.btnInvClose.addEventListener('click', () => { Audio.unlock(); el.invOverlay.classList.add('hidden'); });
  el.btnOverworld.addEventListener('click', () => { Audio.unlock(); enterScene('OVERWORLD'); });
  el.btnTouchTog.addEventListener('click', () => {
    Audio.unlock();
    touchVisible = !touchVisible;
    updateHUD();
  });
  el.btnMute.addEventListener('click', () => {
    Audio.unlock();
    const m = Audio.toggleMute();
    el.btnMute.textContent = m ? '🔇' : '🔊';
  });

  if (el.btnFullscreen) {
    const fsTarget = document.documentElement;
    const canFullscreen = typeof document !== 'undefined'
      && document.fullscreenEnabled !== false
      && !!(fsTarget && (fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen));
    el.btnFullscreen.classList.toggle('hidden', !canFullscreen);
    if (canFullscreen) {
      el.btnFullscreen.addEventListener('click', () => {
        Audio.unlock();
        try {
          const activeFs = document.fullscreenElement || document.webkitFullscreenElement;
          if (activeFs) {
            const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
            if (exitFn) Promise.resolve(exitFn.call(document)).catch(() => {});
          } else {
            const reqFn = fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen;
            if (reqFn) Promise.resolve(reqFn.call(fsTarget)).catch(() => {});
          }
        } catch (_) {
          // Silencioso caso Tela Cheia não seja permitida pelo navegador
        }
      });
      const syncFsState = () => {
        const activeFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        el.btnFullscreen.textContent = activeFs ? '🗗' : '⛶';
        el.btnFullscreen.title = activeFs ? 'Sair da Tela Cheia' : 'Tela Cheia';
        syncViewport(true);
      };
      document.addEventListener('fullscreenchange', syncFsState);
      document.addEventListener('webkitfullscreenchange', syncFsState);
    }
  }
  el.btnGoCredits.addEventListener('click', () => { Audio.unlock(); enterScene('CELEBRATION'); });
  el.btnReplay.addEventListener('click', restartToTitle);

  if (el.btnStartArcade) {
    el.btnStartArcade.addEventListener('click', () => { startArcadeRun(); });
  }
  if (el.btnTitleRetryRemote) {
    el.btnTitleRetryRemote.addEventListener('click', () => { startArcadeRun(); });
  }
  if (el.btnTitlePlayTraining) {
    el.btnTitlePlayTraining.addEventListener('click', () => { startArcadeRun(0, { forceTraining: true }); });
  }
  if (el.btnOpenRanking) {
    el.btnOpenRanking.addEventListener('click', () => { openRankingBoard(); });
  }
  if (el.btnArcReplay) {
    el.btnArcReplay.addEventListener('click', () => { startArcadeRun(); });
  }
  if (el.btnArcMenu) {
    el.btnArcMenu.addEventListener('click', restartToTitle);
  }
  async function submitArcadeScore() {
    if (!arcadeSummary || arcadeSummary.training || arcadeSavedEntryId) return;
    el.btnArcSubmitScore.disabled = true;
    if (el.btnArcRetrySave) el.btnArcRetrySave.disabled = true;
    if (el.arcSaveErrorBox) el.arcSaveErrorBox.classList.add('hidden');

    let res;
    try {
      res = await Leaderboard.finishRun({
        runId: arcadeSummary.runId,
        run_id: arcadeSummary.runId,
        nickname: el.arcNicknameInput.value,
        score: arcadeSummary.score,
        durationMs: arcadeSummary.durationMs,
        outcome: arcadeSummary.outcome,
        breakdown: arcadeSummary.breakdown,
        active_play_ms: arcadeSummary.active_play_ms,
        blur_count: arcadeSummary.blur_count,
        hidden_ms: arcadeSummary.hidden_ms,
        platform: arcadeSummary.platform,
        stage_checkpoints: arcadeSummary.stage_checkpoints,
        training: false,
      });
    } catch (err) {
      res = {
        saved: false,
        error: (err && err.message) || 'Falha inesperada ao enviar pontuação',
      };
    }

    if (res && res.saved && res.entry) {
      arcadeSavedEntryId = res.entry.id;
      arcadeLastReceiptCode = res.receiptCode;
      el.arcNicknameForm.classList.add('hidden');
      if (el.arcSaveErrorBox) el.arcSaveErrorBox.classList.add('hidden');
      el.arcReceiptCode.textContent = res.receiptCode;
      if (el.arcReceiptNick) el.arcReceiptNick.textContent = res.entry.nickname;
      const bestNote = res.isNewBest === false
        ? `Melhor marca mantida (${res.entry.score} pts) • Posição: #${res.rank}`
        : `Posição atual no ranking: #${res.rank}`;
      el.arcReceiptRank.textContent = bestNote;
      el.arcReceiptBox.classList.remove('hidden');
      Audio.sfx.badge();
      await renderArcadeLeaderboard(res.entry.id || res.entry.nickname);
    } else {
      el.btnArcSubmitScore.disabled = false;
      if (el.btnArcRetrySave) el.btnArcRetrySave.disabled = false;
      if (el.arcSaveErrorBox) {
        if (el.arcSaveErrorMsg) {
          el.arcSaveErrorMsg.textContent = `⚠️ ${(res && res.error) || 'Falha ao salvar pontuação'}. Verifique e tente novamente.`;
        }
        el.arcSaveErrorBox.classList.remove('hidden');
      }
      Audio.sfx.error();
    }
    refreshTitleChancesUI();
  }

  if (el.arcNicknameForm) {
    el.arcNicknameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitArcadeScore();
    });
  }
  if (el.btnArcRetrySave) {
    el.btnArcRetrySave.addEventListener('click', () => { submitArcadeScore(); });
  }
  if (el.btnCopyReceipt) {
    el.btnCopyReceipt.addEventListener('click', () => {
      const code = arcadeLastReceiptCode || (el.arcReceiptCode && el.arcReceiptCode.textContent);
      copyTextToClipboard(code, el.btnCopyReceipt);
    });
  }
  if (el.btnTitleCopyReceipt) {
    el.btnTitleCopyReceipt.addEventListener('click', () => {
      const code = el.titleReceiptCode && el.titleReceiptCode.textContent;
      copyTextToClipboard(code, el.btnTitleCopyReceipt);
    });
  }

  // ==================== INICIALIZAÇÃO & PARAMETRO ?scene= ====================
  function applySceneShortcut(jump, params) {
    if (jump === 'arcade') {
      const stageParam = (params && params.get('stage') || '').toLowerCase();
      let stageIdx = 0;
      if (stageParam) {
        const byId = Arcade.STAGES.findIndex(s => s.id === stageParam);
        const byNum = Number.parseInt(stageParam, 10);
        if (byId >= 0) stageIdx = byId;
        else if (Number.isInteger(byNum) && byNum >= 1 && byNum <= Arcade.STAGES.length) stageIdx = byNum - 1;
      }
      startArcadeRun(stageIdx);
      return true;
    }
    const validJumps = new Set([
      'rio_vermelho', 'overworld', 'bolandeira', 'piraja',
      'federacao', 'cabula', 'final', 'boss', 'epilogue', 'celebration',
    ]);
    if (!validJumps.has(jump)) return false;

    el.titleOverlay.classList.add('hidden');
    if (jump === 'rio_vermelho') {
      enterScene('RIO_VERMELHO');
      return true;
    }

    state.racDone = true;
    state.modernizaAlert = true;
    state.inventory.plano = true;

    const completeUntil = (list) => {
      list.forEach(k => {
        state.completed[k] = true;
        state.inventory[k] = true;
      });
    };

    if (jump === 'overworld') {
      enterScene('OVERWORLD');
    } else if (jump === 'bolandeira') {
      state.overworldSelected = 'bolandeira';
      enterScene('BOLANDEIRA');
    } else if (jump === 'piraja') {
      completeUntil(['bolandeira']);
      state.overworldSelected = 'piraja';
      enterScene('PIRAJA');
    } else if (jump === 'federacao') {
      completeUntil(['bolandeira', 'piraja']);
      state.overworldSelected = 'federacao';
      enterScene('FEDERACAO');
    } else if (jump === 'cabula') {
      completeUntil(['bolandeira', 'piraja', 'federacao']);
      state.overworldSelected = 'cabula';
      enterScene('CABULA');
    } else if (jump === 'final') {
      completeUntil(MISSION_ORDER);
      state.overworldSelected = 'rio_vermelho';
      enterScene('RIO_VERMELHO');
    } else if (jump === 'boss') {
      completeUntil(MISSION_ORDER);
      state.hasNotaTecnica = true;
      state.inventory.nota = true;
      enterScene('ASSESSORIA');
    } else if (jump === 'epilogue') {
      completeUntil(MISSION_ORDER);
      state.hasNotaTecnica = true;
      state.inventory.nota = true;
      state.bossDefeated = true;
      state.medals = { hidrojato: true, fluxo: true, retrabalho: true, relampago: true, imune: true };
      openEpilogue();
    } else if (jump === 'celebration') {
      completeUntil(MISSION_ORDER);
      state.hasNotaTecnica = true;
      state.inventory.nota = true;
      state.bossDefeated = true;
      state.medals = { hidrojato: true, fluxo: true, retrabalho: true, relampago: true, imune: true };
      enterScene('CELEBRATION');
    }
    return true;
  }

  function init() {
    el.titleMain.textContent = CONFIG.gameTitle;
    el.titleSub.textContent = CONFIG.gameSubtitle;

    // Retratos do elenco na tela inicial (com fallback procedural em onerror)
    ['gerente', 'bolandeira', 'piraja', 'federacao', 'cabula', 'rafael', 'assessor'].forEach(r => {
      const img = document.createElement('img');
      Sprites.setPortraitImg(img, r, r === 'assessor' ? 'maroto' : 'sorrindo');
      img.alt = r;
      el.titlePortraits.appendChild(img);
    });

    // Atalho opcional por URL (?scene=...)
    const params = new URLSearchParams(window.location.search);
    const jump = (params.get('scene') || '').toLowerCase();
    openedWithSceneParam = params.has('scene') && jump.length > 0;
    refreshTitleChancesUI();
    const jumped = jump ? applySceneShortcut(jump, params) : false;
    if (!jumped) syncRemoteChancesUI();
    syncViewport(true);
    window.addEventListener('resize', () => scheduleViewportSync(true));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => scheduleViewportSync(true));
    }
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => scheduleViewportSync(false));
      if (el.stage) ro.observe(el.stage);
      if (el.appShell) ro.observe(el.appShell);
    }
    window.addEventListener('orientationchange', () => setTimeout(() => syncViewport(true), 80));

    if (!jumped && state.scene === 'TITLE') {
      Audio.playMusic('title');
    }

    // Desbloqueio de áudio no primeiro gesto do usuário (tocando 'title' na tela inicial)
    const unlockOnGesture = () => {
      if (state.scene === 'TITLE' && !arcadeRun) Audio.playMusic('title');
      Audio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });

    let last = performance.now();
    let rafId = null;

    function frame(now) {
      if (document.hidden) {
        rafId = null;
        return;
      }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      update(dt);
      draw();
      rafId = requestAnimationFrame(frame);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        Object.keys(keys).forEach(k => { keys[k] = false; });
        if (arcadeRun && arcadeRun.state.status === 'running') {
          const now = performance.now();
          arcadeHiddenStartMs = now;
          if (now - lastBlurRecordedAt > 50) {
            lastBlurRecordedAt = now;
            arcadeRun.recordBlur();
          }
        }
        Audio.pause();
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        Audio.resume();
        if (arcadeRun && arcadeRun.state.status === 'running') {
          if (arcadeHiddenStartMs > 0) {
            arcadeRun.addHiddenMs(performance.now() - arcadeHiddenStartMs);
            arcadeHiddenStartMs = 0;
          }
          // Modo Arcade NÃO pausa em visibilitychange: atualiza imediatamente pelo relógio real
          tickArcadeFromWallClock();
        }
        last = performance.now();
        if (rafId === null) {
          rafId = requestAnimationFrame(frame);
        }
      }
    });

    rafId = requestAnimationFrame(frame);
  }

  init();
})();
