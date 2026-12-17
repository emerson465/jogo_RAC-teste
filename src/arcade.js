/**
 * ============================================================================
 * MOTOR DO MODO ARCADE (≤ 2 MIN) — OETR: MISSÃO MODERNIZA
 * ============================================================================
 * - Relógio global único regressivo de 02:00 (120.000 ms) em fixed timestep
 * - Pausa apenas nos cartões relâmpago (1000 ms) entre etapas
 * - NÃO pausa em visibilitychange
 * - Etapas 1..4 com trava anti-atolamento de ~25.000 ms cada
 * - Pool finito de pontos em todas as etapas (sem farm infinito)
 * - Combo: x1.0 -> x1.5 -> x2.0 -> x3.0 (erro/dano desce apenas 1 degrau)
 * - Bônus Etapa Perfeita (+300 pts), bônus de tempo do Boss (0,06 pt/ms) e vidas
 */
(function (root, factory) {
  const scoring = (typeof module === 'object' && module.exports)
    ? require('./arcade-scoring.js')
    : (root.OETR && root.OETR.ArcadeScoring) || null;
  const api = factory(scoring);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Arcade = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Scoring) {
  const TOTAL_TIME_MS = Scoring ? Scoring.TOTAL_TIME_MS : 120000;
  const STAGE_ANTI_STALL_MS = Scoring ? Scoring.STAGE_ANTI_STALL_MS : 25000;
  const FLASH_CARD_MS = 1000; // 50 passos exatos de 20ms (4x1000ms = 4s, folga ampla na margem de 20s do servidor)
  const FIXED_STEP_MS = Scoring ? Scoring.FIXED_STEP_MS : 20; // 50 Hz exact ms fixed timestep (sem drift de ponto flutuante)

  const COMBO_MULTIPLIERS = Scoring ? Scoring.COMBO_MULTIPLIERS.slice() : [1.0, 1.5, 2.0, 3.0];
  const PERFECT_STAGE_BONUS = Scoring ? Scoring.PERFECT_STAGE_BONUS : 300;
  const TIME_BONUS_PER_MS = Scoring ? Scoring.TIME_BONUS_PER_MS : 0.06;
  const LIFE_BONUS_PER_LIFE = Scoring ? Scoring.LIFE_BONUS_PER_LIFE : 200;
  const MAX_LIVES = Scoring ? Scoring.MAX_LIVES : 3;

  const STAGES = Scoring
    ? Scoring.STAGES_CONFIG.map(s => ({
        id: s.id,
        index: s.index,
        name: s.name,
        shortTitle: s.shortTitle,
        goalText: s.goalText,
        scene: s.scene,
        poolPoints: s.poolPoints,
        hasAntiStall: s.hasAntiStall,
      }))
    : [
    {
      id: 'bolandeira',
      index: 0,
      name: 'Bolandeira',
      shortTitle: 'ETAPA 1/5 — BOLANDEIRA',
      goalText: '5 acertos na faixa verde',
      scene: 'BOLANDEIRA',
      poolPoints: 650, // 5 x 100 base + até 5 x 30 centro dourado
      hasAntiStall: true,
    },
    {
      id: 'piraja',
      index: 1,
      name: 'Pirajá',
      shortTitle: 'ETAPA 2/5 — PIRAJÁ',
      goalText: '2 micro-circuitos até o tronco',
      scene: 'PIRAJA',
      poolPoints: 600, // 150 (3x3) + 100 (hydro) + 250 (4x3) + 100 (bônus par)
      hasAntiStall: true,
    },
    {
      id: 'federacao',
      index: 2,
      name: 'Federação',
      shortTitle: 'ETAPA 3/5 — FEDERAÇÃO',
      goalText: '8 chamados (calçada & via)',
      scene: 'FEDERACAO',
      poolPoints: 720, // 8 x 75 base + até 8 x 15 proximidade
      hasAntiStall: true,
    },
    {
      id: 'cabula',
      index: 3,
      name: 'Cabula',
      shortTitle: 'ETAPA 4/5 — CABULA',
      goalText: 'Terminal → Programação → Entrega SS',
      scene: 'CABULA',
      poolPoints: 600, // 100 terminal + 150 prog + 100 cafés + 250 entrega
      hasAntiStall: true,
    },
    {
      id: 'boss',
      index: 4,
      name: 'Assessoria (Boss)',
      shortTitle: 'ETAPA 5/5 — BOSS ASSESSORIA',
      goalText: 'Protocole 3/3 na mesa antes de 0:00!',
      scene: 'ASSESSORIA',
      poolPoints: 1000, // até 600 em escudos/reflexões + 400 entrega 3/3
      hasAntiStall: false,
    },
  ];

  // ==================== UTILITÁRIOS DE MÁSCARA E POOL DE PIRAJÁ ====================
  // Portas: N=1, E=2, S=4, W=8
  const BASE_MASK = { I: 5, L: 3, T: 7, '+': 15 };

  function rotMask(shape, rot, fixedMask) {
    if (fixedMask !== undefined) return fixedMask;
    let m = BASE_MASK[shape] || 0;
    for (let i = 0; i < ((rot % 4) + 4) % 4; i++) {
      let n = 0;
      if (m & 1) n |= 2;
      if (m & 2) n |= 4;
      if (m & 4) n |= 8;
      if (m & 8) n |= 1;
      m = n;
    }
    return m;
  }

  function transformMask(mask, transform) {
    if (transform === 'identity') return mask;
    if (transform === 'mirrorH') {
      let n = mask & (1 | 4);
      if (mask & 2) n |= 8;
      if (mask & 8) n |= 2;
      return n;
    }
    if (transform === 'mirrorV') {
      let n = mask & (2 | 8);
      if (mask & 1) n |= 4;
      if (mask & 4) n |= 1;
      return n;
    }
    if (transform === 'rot90') {
      let n = 0;
      if (mask & 1) n |= 2;
      if (mask & 2) n |= 4;
      if (mask & 4) n |= 8;
      if (mask & 8) n |= 1;
      return n;
    }
    if (transform === 'rot180') {
      let n = 0;
      if (mask & 1) n |= 4;
      if (mask & 4) n |= 1;
      if (mask & 2) n |= 8;
      if (mask & 8) n |= 2;
      return n;
    }
    if (transform === 'rot270') {
      let n = 0;
      if (mask & 1) n |= 8;
      if (mask & 8) n |= 4;
      if (mask & 4) n |= 2;
      if (mask & 2) n |= 1;
      return n;
    }
    return mask;
  }

  function findRotForMask(shape, targetMask) {
    for (let r = 0; r < 4; r++) {
      if (rotMask(shape, r) === targetMask) return r;
    }
    return 0;
  }

  /**
   * Pool curado de 3 circuitos curtos (4x3) para Pirajá.
   * Todos possuem custo mínimo exato = 6 rotações horárias.
   */
  const PIRAJA_CURATED_POOL = [
    {
      id: 'piraja_a',
      title: 'CIRCUITO RÁPIDO A — LADEIRA ALTA',
      cols: 4,
      rows: 3,
      minMoves: 6,
      tiles: [
        // Row 0
        { shape: 'SRC', fixedMask: 2, fixed: true },
        { shape: 'L', solRot: 2, clicksNeeded: 2 },
        { shape: 'L', solRot: 0, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        // Row 1
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'L', solRot: 0, clicksNeeded: 1, hydro: true },
        { shape: 'I', solRot: 1, clicksNeeded: 1 },
        { shape: 'L', solRot: 2, clicksNeeded: 2 },
        // Row 2
        { shape: 'L', solRot: 0, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'SINK', fixedMask: 1, fixed: true },
      ],
    },
    {
      id: 'piraja_b',
      title: 'CIRCUITO RÁPIDO B — DESVIO HYDRO',
      cols: 4,
      rows: 3,
      minMoves: 6,
      tiles: [
        // Row 0
        { shape: 'SRC', fixedMask: 4, fixed: true },
        { shape: 'L', solRot: 1, clicksNeeded: 0 },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'L', solRot: 2, clicksNeeded: 0 },
        // Row 1
        { shape: 'L', solRot: 0, clicksNeeded: 2 },
        { shape: 'I', solRot: 1, clicksNeeded: 1, hydro: true },
        { shape: 'L', solRot: 2, clicksNeeded: 1 },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        // Row 2
        { shape: 'L', solRot: 3, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'L', solRot: 0, clicksNeeded: 2 },
        { shape: 'SINK', fixedMask: 8, fixed: true },
      ],
    },
    {
      id: 'piraja_c',
      title: 'CIRCUITO RÁPIDO C — TRONCO EXPRESSO',
      cols: 4,
      rows: 3,
      minMoves: 6,
      tiles: [
        // Row 0
        { shape: 'SRC', fixedMask: 2, fixed: true },
        { shape: 'I', solRot: 1, clicksNeeded: 1 },
        { shape: 'L', solRot: 2, clicksNeeded: 2, hydro: true },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        // Row 1
        { shape: 'L', solRot: 1, clicksNeeded: 0 },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'L', solRot: 0, clicksNeeded: 2 },
        { shape: 'L', solRot: 2, clicksNeeded: 1 },
        // Row 2
        { shape: 'L', solRot: 3, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'SINK', fixedMask: 1, fixed: true },
      ],
    },
  ];

  /**
   * Pool curado de micro-circuitos 3x3 (aquecimento rápido, custo mínimo = 4).
   */
  const PIRAJA_MICRO_3X3_POOL = [
    {
      id: 'piraja_micro_a',
      title: 'MICRO-CIRCUITO 1/2 — TRECHO RÁPIDO (3×3)',
      cols: 3,
      rows: 3,
      minMoves: 4,
      tiles: [
        { shape: 'SRC', fixedMask: 2, fixed: true },
        { shape: 'L', solRot: 2, clicksNeeded: 2 },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'L', solRot: 0, clicksNeeded: 1 },
        { shape: 'L', solRot: 2, clicksNeeded: 1 },
        { shape: 'L', solRot: 0, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'SINK', fixedMask: 1, fixed: true },
      ],
    },
    {
      id: 'piraja_micro_b',
      title: 'MICRO-CIRCUITO 1/2 — RAMAL EXPRESSO (3×3)',
      cols: 3,
      rows: 3,
      minMoves: 4,
      tiles: [
        { shape: 'SRC', fixedMask: 4, fixed: true },
        { shape: 'I', solRot: 0, clicksNeeded: 0 },
        { shape: 'L', solRot: 2, clicksNeeded: 0 },
        { shape: 'L', solRot: 0, clicksNeeded: 1 },
        { shape: 'I', solRot: 1, clicksNeeded: 1 },
        { shape: 'L', solRot: 2, clicksNeeded: 2 },
        { shape: 'L', solRot: 3, clicksNeeded: 0 },
        { shape: 'I', solRot: 1, clicksNeeded: 0 },
        { shape: 'SINK', fixedMask: 1, fixed: true },
      ],
    },
  ];

  const PIRAJA_TRANSFORMS = ['identity', 'mirrorH', 'mirrorV', 'rot180', 'rot90', 'rot270'];

  function buildPirajaVariant(baseCircuit, transform = 'identity') {
    const { cols, rows, tiles } = baseCircuit;
    const newCols = (transform === 'rot90' || transform === 'rot270') ? rows : cols;
    const newRows = (transform === 'rot90' || transform === 'rot270') ? cols : rows;
    const newTiles = new Array(newCols * newRows);
    let srcIdx = 0;
    let sinkIdx = newTiles.length - 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const srcTile = tiles[r * cols + c];
        let nr = r;
        let nc = c;
        if (transform === 'mirrorH') {
          nc = cols - 1 - c;
        } else if (transform === 'mirrorV') {
          nr = rows - 1 - r;
        } else if (transform === 'rot90') {
          nr = c;
          nc = rows - 1 - r;
        } else if (transform === 'rot180') {
          nr = rows - 1 - r;
          nc = cols - 1 - c;
        } else if (transform === 'rot270') {
          nr = cols - 1 - c;
          nc = r;
        }

        const nIdx = nr * newCols + nc;
        if (srcTile.fixed) {
          const newFixedMask = transformMask(srcTile.fixedMask, transform);
          newTiles[nIdx] = {
            shape: srcTile.shape,
            fixed: true,
            fixedMask: newFixedMask,
            rot: 0,
            hydro: !!srcTile.hydro,
          };
          if (srcTile.shape === 'SRC') srcIdx = nIdx;
          if (srcTile.shape === 'SINK') sinkIdx = nIdx;
        } else {
          const baseSolMask = rotMask(srcTile.shape, srcTile.solRot);
          const newSolMask = transformMask(baseSolMask, transform);
          const newSolRot = findRotForMask(srcTile.shape, newSolMask);
          const clicks = srcTile.clicksNeeded || 0;
          const startRot = (newSolRot - clicks + 8) % 4;
          newTiles[nIdx] = {
            shape: srcTile.shape,
            fixed: false,
            solRot: newSolRot,
            rot: startRot,
            clicksNeeded: clicks,
            hydro: !!srcTile.hydro,
          };
        }
      }
    }

    return {
      id: `${baseCircuit.id}_${transform}`,
      title: baseCircuit.title,
      cols: newCols,
      rows: newRows,
      minMoves: baseCircuit.minMoves,
      srcIdx,
      sinkIdx,
      tiles: newTiles,
    };
  }

  function isCircuitSolved(cols, rows, tiles, rots, srcIdx, sinkIdx) {
    const watered = new Array(tiles.length).fill(false);
    const queue = [srcIdx];
    watered[srcIdx] = true;
    const DIRS = [
      { bit: 1, opp: 4, dr: -1, dc: 0 },
      { bit: 2, opp: 8, dr: 0, dc: 1 },
      { bit: 4, opp: 1, dr: 1, dc: 0 },
      { bit: 8, opp: 2, dr: 0, dc: -1 },
    ];
    while (queue.length > 0) {
      const idx = queue.shift();
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const t = tiles[idx];
      const mask = rotMask(t.shape, rots[idx], t.fixedMask);
      for (let i = 0; i < DIRS.length; i++) {
        const d = DIRS[i];
        if (!(mask & d.bit)) continue;
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nIdx = nr * cols + nc;
        if (watered[nIdx]) continue;
        const nt = tiles[nIdx];
        const nMask = rotMask(nt.shape, rots[nIdx], nt.fixedMask);
        if (nMask & d.opp) {
          watered[nIdx] = true;
          queue.push(nIdx);
        }
      }
    }
    if (!watered[sinkIdx]) return false;
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i].hydro && !watered[i]) return false;
    }
    return true;
  }

  /**
   * Calcula o custo mínimo exato em cliques horários (BFS / menor soma de cliques)
   * para verificação do pool curado de Pirajá.
   */
  function solvePirajaMinMoves(variant) {
    const { cols, rows, tiles, srcIdx, sinkIdx } = variant;
    const initialRots = tiles.map(t => (t.fixed ? 0 : (t.rot || 0)));
    const periods = tiles.map(t => (t.fixed ? 1 : (t.shape === 'I' ? 2 : 4)));
    const keyOf = (arr) => arr.join(',');

    if (isCircuitSolved(cols, rows, tiles, initialRots, srcIdx, sinkIdx)) return 0;

    // Busca em largura no espaço de estados apenas dos tiles rotacionáveis até 10 movimentos
    const startKey = keyOf(initialRots);
    const visited = new Set([startKey]);
    const queue = [{ rots: initialRots, dist: 0 }];
    let head = 0;

    while (head < queue.length) {
      const { rots, dist } = queue[head++];
      if (dist >= 10) continue;

      for (let i = 0; i < tiles.length; i++) {
        if (tiles[i].fixed) continue;
        // Otimização: apenas considerar rotação de tiles cujo estado ainda muda
        const nextRots = rots.slice();
        nextRots[i] = (rots[i] + 1) % periods[i];
        const k = keyOf(nextRots);
        if (visited.has(k)) continue;
        if (isCircuitSolved(cols, rows, tiles, nextRots, srcIdx, sinkIdx)) {
          return dist + 1;
        }
        visited.add(k);
        queue.push({ rots: nextRots, dist: dist + 1 });
      }
    }
    return -1;
  }

  const PIRAJA_4X3_TRANSFORMS = ['identity', 'mirrorH', 'mirrorV', 'rot180'];

  function pickPirajaCircuit(rng = Math.random, allowedTransforms = PIRAJA_TRANSFORMS) {
    const poolIdx = Math.floor(rng() * PIRAJA_CURATED_POOL.length) % PIRAJA_CURATED_POOL.length;
    const tfs = allowedTransforms && allowedTransforms.length ? allowedTransforms : PIRAJA_TRANSFORMS;
    const tfIdx = Math.floor(rng() * tfs.length) % tfs.length;
    return buildPirajaVariant(PIRAJA_CURATED_POOL[poolIdx], tfs[tfIdx]);
  }

  function pickPirajaArcadePair(rng = Math.random) {
    const mIdx = Math.floor(rng() * PIRAJA_MICRO_3X3_POOL.length) % PIRAJA_MICRO_3X3_POOL.length;
    const mTf = Math.floor(rng() * PIRAJA_TRANSFORMS.length) % PIRAJA_TRANSFORMS.length;
    const micro = buildPirajaVariant(PIRAJA_MICRO_3X3_POOL[mIdx], PIRAJA_TRANSFORMS[mTf]);
    // Restringe o circuito principal 4x3 às transformações que preservam cols=4, rows=3
    const main = pickPirajaCircuit(rng, PIRAJA_4X3_TRANSFORMS);
    return [micro, main];
  }

  // ==================== FEDERAÇÃO: 8 CHAMADOS (CALÇADAS & VIA CENTRAL) ====================
  /**
   * Gera 3 ondas somando exatamente 8 chamados posicionados com coerência geográfica:
   * - Ramais nas calçadas reais (y=128 superior / y=322 inferior)
   * - Redes na via central (y=218..228)
   * - Distâncias balanceadas a partir do centro operacional (400, 222).
   */
  function createArcadeFederacaoWaves() {
    return [
      // Onda 1: 4 chamados visuais por cor (2 redes na via central + 2 ramais nas calçadas)
      [
        { id: 'af1', x: 220, y: 224, kind: 'rede',  blind: false, label: '🟠 PV na Via Principal Oeste', resolved: false },
        { id: 'af2', x: 265, y: 128, kind: 'ramal', blind: false, label: '🔵 Ramal Casa 102 (Calçada)', resolved: false },
        { id: 'af3', x: 580, y: 224, kind: 'rede',  blind: false, label: '🟠 Coletor na Avenida Leste',  resolved: false },
        { id: 'af4', x: 461, y: 322, kind: 'ramal', blind: false, label: '🔵 Ramal Casa 201 (Calçada)', resolved: false },
      ],
      // Onda 2: 3 chamados por leitura técnica (calçadas vs via)
      [
        { id: 'af5', x: 445, y: 128, kind: 'ramal', blind: true,  label: 'Caixa de inspeção na calçada retornando!', resolved: false },
        { id: 'af6', x: 355, y: 224, kind: 'rede',  blind: true,  label: 'PV da avenida principal transbordando!',  resolved: false },
        { id: 'af7', x: 646, y: 322, kind: 'ramal', blind: true,  label: 'Ligação predial entupida no passeio!',   resolved: false },
      ],
      // Onda 3: 1 chamado interligado entre via e calçada (total = 4 + 3 + 1 = 8 chamados)
      [
        { id: 'af8', x: 520, y: 176, kind: 'both', step: 0, blind: false, label: '🟣 REDE + RAMAL INTERLIGADOS!', resolved: false },
      ],
    ];
  }

  // ==================== INSTÂNCIA DE RUN ARCADE ====================
  function createArcadeRun(options = {}) {
    const training = !!options.training;
    const runId = options.runId || null;
    const platform = options.platform === 'mobile' ? 'mobile' : 'desktop';
    const hooks = options.hooks || {};

    function makeCheckpoint(stage) {
      return {
        stage_id: stage.id,
        completed: false,
        quota_done: 0,
        hits: 0,
        misses: 0,
        max_combo: COMBO_MULTIPLIERS[0],
        perfect_stage: false,
        stage_elapsed_ms: 0,
        quota_elapsed_ms: null,
        lives_left: MAX_LIVES,
        events: [],
      };
    }

    const state = {
      runId,
      run_id: runId,
      training,
      platform,
      status: 'running', // 'running' | 'finished'
      outcome: null,     // 'victory' | 'timeout' | 'no_lives'

      // Relógio global único regressivo (120.000 ms) em fixed timestep
      totalTimeMs: TOTAL_TIME_MS,
      remainingMs: TOTAL_TIME_MS,
      elapsedActiveMs: 0,

      // Telemetria de foco / visibilidade
      blurCount: 0,
      hiddenMs: 0,

      // Pausas exclusivas de cartão relâmpago (1000 ms)
      inFlashCard: false,
      flashCardRemainingMs: 0,
      flashCardInfo: null,

      // Etapas (0..4)
      stageIdx: 0,
      stageElapsedMs: 0,
      stageErrors: 0,
      stageQuotaCompleted: false,
      stageQuotaCompletedAtMs: null,
      bossDeliveredRemainingMs: null,
      stagePoolRemaining: STAGES[0].poolPoints,
      stalledStages: [],
      completedStages: [],
      perfectStages: [],
      stageCheckpoints: [makeCheckpoint(STAGES[0])],

      // Pontuação, combo e vidas
      score: 0,
      stagePointsEarned: 0,
      perfectBonusEarned: 0,
      timeBonusEarned: 0,
      livesBonusEarned: 0,
      comboIndex: 0,
      lives: MAX_LIVES,
      maxLives: MAX_LIVES,

      // Acumulador de tempo de parede (ms)
      wallAccumulatorMs: 0,
    };

    function getCurrentStage() {
      return STAGES[state.stageIdx] || STAGES[STAGES.length - 1];
    }

    function ensureCurrentCheckpoint() {
      const stage = getCurrentStage();
      let cp = state.stageCheckpoints.find(c => c.stage_id === stage.id);
      if (!cp) {
        cp = makeCheckpoint(stage);
        cp.max_combo = getComboMultiplier();
        cp.lives_left = state.lives;
        state.stageCheckpoints.push(cp);
      }
      return cp;
    }

    function getComboMultiplier() {
      return COMBO_MULTIPLIERS[state.comboIndex] || 1.0;
    }

    function setStageQuotaDone(quotaDone) {
      const cp = ensureCurrentCheckpoint();
      cp.quota_done = Math.max(cp.quota_done, Math.round(Number(quotaDone) || 0));
    }

    function markStageQuotaCompleted() {
      if (state.status !== 'running' || state.stageQuotaCompleted) return;
      state.stageQuotaCompleted = true;
      state.stageQuotaCompletedAtMs = state.stageElapsedMs;
      const cp = ensureCurrentCheckpoint();
      cp.quota_elapsed_ms = state.stageElapsedMs;
      if (getCurrentStage().id === 'boss') {
        state.bossDeliveredRemainingMs = state.remainingMs;
      }
    }

    function recordBlur() {
      if (state.status !== 'running') return;
      state.blurCount += 1;
    }

    function addHiddenMs(ms) {
      if (state.status !== 'running') return;
      state.hiddenMs += Math.max(0, Math.round(Number(ms) || 0));
    }

    function awardPoints(basePoints, opts = {}) {
      if (state.status !== 'running') return 0;
      const cp = ensureCurrentCheckpoint();
      const stepCombo = opts.stepCombo !== false;
      const rawBase = Math.max(0, Number(basePoints) || 0);
      const fromPool = Math.min(rawBase, state.stagePoolRemaining);
      state.stagePoolRemaining = Math.max(0, state.stagePoolRemaining - fromPool);

      const mult = getComboMultiplier();
      const awarded = Math.round(fromPool * mult);
      state.score += awarded;
      state.stagePointsEarned += awarded;

      cp.hits += 1;
      cp.events.push({ t: 'h', pts: Math.round(fromPool), sc: stepCombo });
      if (opts.quotaDone !== undefined) {
        cp.quota_done = Math.max(cp.quota_done, Math.round(Number(opts.quotaDone) || 0));
      } else if (opts.quotaIncrement) {
        cp.quota_done += Math.round(Number(opts.quotaIncrement) || 0);
      }

      if (stepCombo && fromPool > 0) {
        state.comboIndex = Math.min(COMBO_MULTIPLIERS.length - 1, state.comboIndex + 1);
      }
      cp.max_combo = Math.max(cp.max_combo, getComboMultiplier());
      cp.lives_left = state.lives;
      return awarded;
    }

    function registerErrorOrDamage(opts = {}) {
      if (state.status !== 'running') return { lostLife: false, gameOver: false };
      const cp = ensureCurrentCheckpoint();
      state.comboIndex = Math.max(0, state.comboIndex - 1);
      state.stageErrors += 1;
      cp.misses += 1;
      cp.events.push({ t: 'm' });

      let lostLife = false;
      if (opts.loseLife) {
        state.lives = Math.max(0, state.lives - 1);
        lostLife = true;
        cp.lives_left = state.lives;
        if (state.lives <= 0) {
          finish('no_lives');
          return { lostLife: true, gameOver: true };
        }
      }
      cp.lives_left = state.lives;
      return { lostLife, gameOver: false };
    }

    function transitionToNextStage(reason) {
      const prevStage = getCurrentStage();
      const isLastBeforeBoss = state.stageIdx >= STAGES.length - 1;
      if (isLastBeforeBoss) return;

      const prevCp = ensureCurrentCheckpoint();
      prevCp.stage_elapsed_ms = state.stageElapsedMs;
      prevCp.lives_left = state.lives;

      const nextIdx = state.stageIdx + 1;
      const nextStage = STAGES[nextIdx];

      state.stageIdx = nextIdx;
      state.stageElapsedMs = 0;
      state.stageErrors = 0;
      state.stageQuotaCompleted = false;
      state.stageQuotaCompletedAtMs = null;
      state.stagePoolRemaining = nextStage.poolPoints;
      ensureCurrentCheckpoint();

      state.inFlashCard = true;
      state.flashCardRemainingMs = FLASH_CARD_MS;
      state.flashCardInfo = {
        reason, // 'completed' | 'stalled'
        prevStage,
        nextStage,
        perfectAwarded: reason === 'completed' && state.completedStages.includes(prevStage.id) &&
          state.perfectStages.includes(prevStage.id),
      };

      if (hooks.onFlashCardStart) hooks.onFlashCardStart(state.flashCardInfo, state);
    }

    function completeCurrentStage() {
      if (state.status !== 'running') return { perfect: false, bonus: 0 };
      const stage = getCurrentStage();
      const cp = ensureCurrentCheckpoint();

      // Boss final (Etapa 5)
      if (stage.id === 'boss') {
        let perfect = false;
        let perfectBonus = 0;
        if (state.stageErrors === 0) {
          perfect = true;
          perfectBonus = PERFECT_STAGE_BONUS;
          state.perfectBonusEarned += perfectBonus;
          state.score += perfectBonus;
          state.perfectStages.push(stage.id);
        }
        state.completedStages.push(stage.id);
        cp.completed = true;
        cp.quota_done = Math.max(cp.quota_done, 1);
        cp.perfect_stage = perfect;
        cp.stage_elapsed_ms = state.stageElapsedMs;
        cp.lives_left = state.lives;

        // Bônus de vitória do Boss antes de 0:00 (congela no instante do protocolo 3/3)
        const effectiveRemainingMs = state.bossDeliveredRemainingMs !== null
          ? state.bossDeliveredRemainingMs
          : state.remainingMs;
        const timeBonus = Math.round(effectiveRemainingMs * TIME_BONUS_PER_MS);
        const livesBonus = state.lives * LIFE_BONUS_PER_LIFE;
        state.timeBonusEarned = timeBonus;
        state.livesBonusEarned = livesBonus;
        state.score += timeBonus + livesBonus;

        finish('victory');
        return { perfect, bonus: perfectBonus, timeBonus, livesBonus };
      }

      // Etapas 1..4: Etapa Perfeita se 0 erros/danos e antes da trava de 25s
      // (considera o instante em que a cota foi concluída caso haja doneTimer de ~0.22s)
      const effectiveElapsedMs = state.stageQuotaCompleted && state.stageQuotaCompletedAtMs !== null
        ? state.stageQuotaCompletedAtMs
        : state.stageElapsedMs;
      let perfect = false;
      let bonus = 0;
      if (state.stageErrors === 0 && effectiveElapsedMs < STAGE_ANTI_STALL_MS) {
        perfect = true;
        bonus = PERFECT_STAGE_BONUS;
        state.perfectBonusEarned += bonus;
        state.score += bonus;
        state.perfectStages.push(stage.id);
      }
      state.completedStages.push(stage.id);
      cp.completed = true;
      cp.perfect_stage = perfect;
      cp.stage_elapsed_ms = state.stageElapsedMs;
      cp.lives_left = state.lives;
      transitionToNextStage('completed');
      return { perfect, bonus };
    }

    function forceAntiStallAdvance() {
      if (state.status !== 'running' || state.stageQuotaCompleted) return;
      const stage = getCurrentStage();
      if (!stage.hasAntiStall) return;
      const cp = ensureCurrentCheckpoint();
      cp.completed = false;
      cp.perfect_stage = false;
      cp.stage_elapsed_ms = state.stageElapsedMs;
      cp.lives_left = state.lives;
      // Avança sem bônus da etapa, preservando todos os pontos já conquistados!
      state.stalledStages.push(stage.id);
      if (hooks.onStageAntiStall) hooks.onStageAntiStall(stage, state);
      transitionToNextStage('stalled');
    }

    function finish(outcome) {
      if (state.status === 'finished') return;
      const cp = ensureCurrentCheckpoint();
      cp.stage_elapsed_ms = state.stageElapsedMs;
      cp.lives_left = state.lives;
      state.status = 'finished';
      state.outcome = outcome;
      state.inFlashCard = false;
      state.flashCardRemainingMs = 0;
      if (hooks.onRunFinished) hooks.onRunFinished(getSummary());
    }

    function stepFixed(stepMs = FIXED_STEP_MS, onActiveGameplayStep = null) {
      if (state.status !== 'running') return;

      if (state.inFlashCard) {
        state.flashCardRemainingMs = Math.max(0, state.flashCardRemainingMs - stepMs);
        if (state.flashCardRemainingMs <= 0) {
          state.inFlashCard = false;
          const info = state.flashCardInfo;
          state.flashCardInfo = null;
          if (hooks.onFlashCardEnd) hooks.onFlashCardEnd(info, state);
        }
        return;
      }

      // Avanço em fixed timestep do relógio global único (não pausa em visibilitychange)
      // Se o Boss já foi protocolado e está na animação final do carimbo (0.75s), preserva o tempo restante congelado
      const curStage = getCurrentStage();
      if (curStage.id === 'boss' && state.stageQuotaCompleted) {
        if (onActiveGameplayStep) onActiveGameplayStep(stepMs / 1000, state);
        return;
      }

      state.elapsedActiveMs = Math.min(TOTAL_TIME_MS, state.elapsedActiveMs + stepMs);
      state.remainingMs = Math.max(0, TOTAL_TIME_MS - state.elapsedActiveMs);
      state.stageElapsedMs += stepMs;
      const cp = ensureCurrentCheckpoint();
      cp.stage_elapsed_ms = state.stageElapsedMs;
      cp.lives_left = state.lives;

      if (state.remainingMs <= 0) {
        finish('timeout');
        return;
      }

      if (curStage.hasAntiStall && !state.stageQuotaCompleted && state.stageElapsedMs >= STAGE_ANTI_STALL_MS) {
        forceAntiStallAdvance();
        return;
      }

      if (onActiveGameplayStep) {
        onActiveGameplayStep(stepMs / 1000, state);
      }
    }

    /**
     * Alimenta o motor com tempo real decorrido (ms), quebrando em passos fixos
     * de FIXED_STEP_MS (20ms), independente de FPS ou trocas de aba.
     */
    function advanceWallTime(deltaMs, onActiveGameplayStep = null) {
      if (state.status !== 'running') return 0;
      const clampedDelta = Math.max(0, Number(deltaMs) || 0);
      state.wallAccumulatorMs += clampedDelta;
      let stepsRun = 0;
      while (state.wallAccumulatorMs >= FIXED_STEP_MS && state.status === 'running') {
        state.wallAccumulatorMs -= FIXED_STEP_MS;
        stepFixed(FIXED_STEP_MS, onActiveGameplayStep);
        stepsRun += 1;
      }
      return stepsRun;
    }

    function getSummary() {
      return {
        runId: state.runId,
        run_id: state.runId,
        training: state.training,
        outcome: state.outcome,
        score: state.score,
        durationMs: state.elapsedActiveMs,
        active_play_ms: state.elapsedActiveMs,
        blur_count: state.blurCount,
        hidden_ms: state.hiddenMs,
        platform: state.platform,
        stage_checkpoints: state.stageCheckpoints.map(c => ({
          ...c,
          events: Array.isArray(c.events) ? c.events.map(ev => ({ ...ev })) : [],
        })),
        remainingMs: state.remainingMs,
        lives: state.lives,
        comboMultiplier: getComboMultiplier(),
        completedStages: state.completedStages.slice(),
        perfectStages: state.perfectStages.slice(),
        stalledStages: state.stalledStages.slice(),
        breakdown: {
          stagePoints: state.stagePointsEarned,
          perfectBonus: state.perfectBonusEarned,
          timeBonus: state.timeBonusEarned,
          livesBonus: state.livesBonusEarned,
        },
      };
    }

    return {
      state,
      getCurrentStage,
      getComboMultiplier,
      setStageQuotaDone,
      markStageQuotaCompleted,
      recordBlur,
      addHiddenMs,
      awardPoints,
      registerErrorOrDamage,
      completeCurrentStage,
      forceAntiStallAdvance,
      stepFixed,
      advanceWallTime,
      finish,
      getSummary,
    };
  }

  function formatClockMs(ms) {
    const clamped = Math.max(0, Math.ceil(ms));
    const totalSec = Math.ceil(clamped / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function formatDurationMs(ms) {
    const clamped = Math.max(0, Math.round(ms));
    const min = Math.floor(clamped / 60000);
    const sec = Math.floor((clamped % 60000) / 1000);
    const centi = Math.floor((clamped % 1000) / 10);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(centi).padStart(2, '0')}`;
  }

  return {
    TOTAL_TIME_MS,
    STAGE_ANTI_STALL_MS,
    FLASH_CARD_MS,
    FIXED_STEP_MS,
    COMBO_MULTIPLIERS,
    PERFECT_STAGE_BONUS,
    TIME_BONUS_PER_MS,
    LIFE_BONUS_PER_LIFE,
    MAX_LIVES,
    STAGES,
    PIRAJA_CURATED_POOL,
    PIRAJA_MICRO_3X3_POOL,
    PIRAJA_TRANSFORMS,
    PIRAJA_4X3_TRANSFORMS,
    rotMask,
    buildPirajaVariant,
    solvePirajaMinMoves,
    pickPirajaCircuit,
    pickPirajaArcadePair,
    createArcadeFederacaoWaves,
    createArcadeRun,
    formatClockMs,
    formatDurationMs,
  };
});
