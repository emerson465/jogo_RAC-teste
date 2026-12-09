/**
 * ============================================================================
 * REGRAS PURAS DE PONTUAÇÃO, VALIDAÇÃO & ANTI-CHEAT — MODO ARCADE (OETR)
 * ============================================================================
 * Módulo UMD puro compartilhado entre cliente (index.html / src/arcade.js),
 * testes automatizados (Node) e Supabase Edge Function (arcade-api).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.ArcadeScoring = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const TOTAL_TIME_MS = 120000;
  const STAGE_ANTI_STALL_MS = 25000;
  const FLASH_CARD_MS = 800;
  const FIXED_STEP_MS = 20;
  const WALL_TIME_MARGIN_MS = 20000; // 4x800ms cartões + 750ms carimbo + margem fixa de latência/envio
  const MAX_WALL_ELAPSED_MS = TOTAL_TIME_MS + WALL_TIME_MARGIN_MS;
  const CLOCK_COHERENCE_TOLERANCE_MS = 1000;

  const COMBO_MULTIPLIERS = [1.0, 1.5, 2.0, 3.0];
  const PERFECT_STAGE_BONUS = 300;
  const TIME_BONUS_PER_MS = 0.06;
  const LIFE_BONUS_PER_LIFE = 200;
  const MAX_LIVES = 3;
  const MAX_CHANCES = 3;

  // Sem caracteres ambíguos: exclui 0, O, 1, I, L
  const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  const STAGE_ORDER = ['bolandeira', 'piraja', 'federacao', 'cabula', 'boss'];

  const STAGES_CONFIG = [
    {
      id: 'bolandeira',
      index: 0,
      name: 'Bolandeira',
      shortTitle: 'ETAPA 1/5 — BOLANDEIRA',
      goalText: '5 acertos na faixa verde',
      scene: 'BOLANDEIRA',
      poolPoints: 650, // 5 x 100 base + até 5 x 30 centro dourado
      hasAntiStall: true,
      maxComboSteps: 5,
      defaultHitBase: 100,
      maxSingleHitBase: 130,
      maxEvents: 32,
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
      maxComboSteps: 3,
      defaultHitBase: 150,
      maxSingleHitBase: 250,
      maxEvents: 32,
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
      maxComboSteps: 8,
      defaultHitBase: 75,
      maxSingleHitBase: 90,
      maxEvents: 40,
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
      maxComboSteps: 3,
      defaultHitBase: 150,
      maxSingleHitBase: 250,
      maxEvents: 40,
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
      maxComboSteps: 7,
      defaultHitBase: 100,
      maxSingleHitBase: 400,
      maxEvents: 48,
    },
  ];

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function isNonNegFiniteInt(v) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 && Math.floor(v) === v;
  }

  function isNonNegFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0;
  }

  function sanitizeBaseNickname(raw) {
    const stripped = String(raw || '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+#[A-HJ-KM-NP-Z2-9]{4}$/i, '')
      .trim()
      .slice(0, 14);
    return stripped || 'Agente';
  }

  function validateFinishPayload(payload, serverTiming = null) {
    if (!isPlainObject(payload)) {
      return { ok: false, code: 'invalid_payload', error: 'Payload inválido.' };
    }

    const activeRaw = payload.active_play_ms !== undefined ? payload.active_play_ms : payload.durationMs;
    if (!isNonNegFiniteNum(activeRaw) || activeRaw > TOTAL_TIME_MS) {
      return {
        ok: false,
        code: 'invalid_active_play_ms',
        error: `active_play_ms inválido (esperado 0..${TOTAL_TIME_MS}).`,
      };
    }
    const activePlayMs = Math.round(activeRaw);

    const blurRaw = payload.blur_count === undefined ? 0 : payload.blur_count;
    if (!isNonNegFiniteInt(blurRaw) || blurRaw > 10000) {
      return { ok: false, code: 'invalid_blur_count', error: 'blur_count inválido.' };
    }

    const hiddenRaw = payload.hidden_ms === undefined ? 0 : payload.hidden_ms;
    if (!isNonNegFiniteNum(hiddenRaw) || hiddenRaw > 86400000) {
      return { ok: false, code: 'invalid_hidden_ms', error: 'hidden_ms inválido.' };
    }

    const platform = payload.platform === undefined ? 'desktop' : payload.platform;
    if (platform !== 'desktop' && platform !== 'mobile') {
      return { ok: false, code: 'invalid_platform', error: 'platform inválido.' };
    }

    const outcome = payload.outcome === undefined ? 'completed' : payload.outcome;
    if (!['victory', 'timeout', 'no_lives', 'completed'].includes(outcome)) {
      return { ok: false, code: 'invalid_outcome', error: 'outcome inválido.' };
    }

    const checkpoints = payload.stage_checkpoints;
    if (!Array.isArray(checkpoints) || checkpoints.length < 1 || checkpoints.length > STAGES_CONFIG.length) {
      return {
        ok: false,
        code: 'invalid_stage_checkpoints',
        error: 'stage_checkpoints deve conter de 1 a 5 etapas em ordem.',
      };
    }

    if (serverTiming !== null) {
      if (!isPlainObject(serverTiming) || !isNonNegFiniteNum(serverTiming.wallElapsedMs)) {
        return { ok: false, code: 'invalid_server_timing', error: 'Relógio do servidor inválido.' };
      }
      const wallElapsedMs = serverTiming.wallElapsedMs;
      const maxWallMs = isNonNegFiniteNum(serverTiming.maxWallElapsedMs)
        ? serverTiming.maxWallElapsedMs
        : MAX_WALL_ELAPSED_MS;

      if (wallElapsedMs > maxWallMs) {
        return {
          ok: false,
          code: 'run_window_exceeded',
          error: `Janela máxima do servidor excedida (${Math.round(wallElapsedMs)}ms > ${maxWallMs}ms).`,
        };
      }
      if (activePlayMs > wallElapsedMs + CLOCK_COHERENCE_TOLERANCE_MS) {
        return {
          ok: false,
          code: 'clock_incoherent',
          error: 'active_play_ms excede o tempo decorrido no relógio do servidor.',
        };
      }
    }

    let sumStageElapsedMs = 0;
    const normalizedCheckpoints = [];

    for (let i = 0; i < checkpoints.length; i++) {
      const cp = checkpoints[i];
      const stageMeta = STAGES_CONFIG[i];
      if (!isPlainObject(cp)) {
        return { ok: false, code: 'invalid_checkpoint', error: `Checkpoint ${i} inválido.` };
      }
      if (cp.stage_id !== stageMeta.id) {
        return {
          ok: false,
          code: 'invalid_stage_order',
          error: `Ordem de etapas inválida na posição ${i}: esperado '${stageMeta.id}', recebido '${String(cp.stage_id)}'.`,
        };
      }

      const hitsRaw = cp.hits === undefined ? 0 : cp.hits;
      const missesRaw = cp.misses === undefined ? 0 : cp.misses;
      const quotaRaw = cp.quota_done === undefined ? 0 : cp.quota_done;
      const elapsedRaw = cp.stage_elapsed_ms === undefined ? 0 : cp.stage_elapsed_ms;
      const livesRaw = cp.lives_left === undefined ? MAX_LIVES : cp.lives_left;

      if (!isNonNegFiniteInt(hitsRaw) || hitsRaw > 1000) {
        return { ok: false, code: 'invalid_hits', error: `hits inválido em ${stageMeta.id}.` };
      }
      if (!isNonNegFiniteInt(missesRaw) || missesRaw > 1000) {
        return { ok: false, code: 'invalid_misses', error: `misses inválido em ${stageMeta.id}.` };
      }
      if (!isNonNegFiniteInt(quotaRaw) || quotaRaw > 100) {
        return { ok: false, code: 'invalid_quota', error: `quota_done inválido em ${stageMeta.id}.` };
      }
      if (!isNonNegFiniteNum(elapsedRaw) || elapsedRaw > TOTAL_TIME_MS) {
        return { ok: false, code: 'invalid_stage_elapsed', error: `stage_elapsed_ms inválido em ${stageMeta.id}.` };
      }
      if (!isNonNegFiniteInt(livesRaw) || livesRaw > MAX_LIVES) {
        return { ok: false, code: 'invalid_lives_left', error: `lives_left inválido em ${stageMeta.id}.` };
      }

      if (cp.max_combo !== undefined) {
        if (typeof cp.max_combo !== 'number' || !Number.isFinite(cp.max_combo) || cp.max_combo < 1.0 || cp.max_combo > 3.0) {
          return { ok: false, code: 'invalid_max_combo', error: `max_combo inválido em ${stageMeta.id}.` };
        }
      }

      let quotaElapsedMs = null;
      if (cp.quota_elapsed_ms !== undefined && cp.quota_elapsed_ms !== null) {
        if (!isNonNegFiniteNum(cp.quota_elapsed_ms) || cp.quota_elapsed_ms > TOTAL_TIME_MS) {
          return { ok: false, code: 'invalid_quota_elapsed', error: `quota_elapsed_ms inválido em ${stageMeta.id}.` };
        }
        quotaElapsedMs = Math.round(cp.quota_elapsed_ms);
      }

      const stageElapsedMs = Math.round(elapsedRaw);
      sumStageElapsedMs += stageElapsedMs;

      // Não pode avançar para a etapa seguinte sem concluir a etapa ou atingir a trava de 25s
      if (i < checkpoints.length - 1) {
        const progressedLegit = !!cp.completed || (stageMeta.hasAntiStall && stageElapsedMs >= STAGE_ANTI_STALL_MS);
        if (!progressedLegit) {
          return {
            ok: false,
            code: 'stage_skipped',
            error: `Etapa '${stageMeta.id}' não foi concluída nem atingiu trava anti-atolamento.`,
          };
        }
      }

      let normalizedEvents = null;
      if (cp.events !== undefined) {
        if (!Array.isArray(cp.events) || cp.events.length > stageMeta.maxEvents) {
          return { ok: false, code: 'invalid_events', error: `events inválido em ${stageMeta.id}.` };
        }
        normalizedEvents = [];
        for (let j = 0; j < cp.events.length; j++) {
          const ev = cp.events[j];
          if (!isPlainObject(ev) || (ev.t !== 'h' && ev.t !== 'm')) {
            return { ok: false, code: 'invalid_event_item', error: `Evento ${j} inválido em ${stageMeta.id}.` };
          }
          if (ev.t === 'h') {
            if (!isNonNegFiniteNum(ev.pts) || ev.pts > stageMeta.poolPoints) {
              return { ok: false, code: 'invalid_event_points', error: `Pontos de evento inválidos em ${stageMeta.id}.` };
            }
            normalizedEvents.push({
              t: 'h',
              pts: Math.round(ev.pts),
              sc: ev.sc !== false,
            });
          } else {
            normalizedEvents.push({ t: 'm' });
          }
        }
      }

      normalizedCheckpoints.push({
        stage_id: stageMeta.id,
        completed: !!cp.completed,
        quota_done: quotaRaw,
        hits: hitsRaw,
        misses: missesRaw,
        max_combo: cp.max_combo !== undefined ? Number(Number(cp.max_combo).toFixed(1)) : 1.0,
        perfect_stage: !!cp.perfect_stage,
        stage_elapsed_ms: stageElapsedMs,
        quota_elapsed_ms: quotaElapsedMs,
        lives_left: livesRaw,
        events: normalizedEvents,
      });
    }

    if (sumStageElapsedMs > activePlayMs + CLOCK_COHERENCE_TOLERANCE_MS) {
      return {
        ok: false,
        code: 'stage_time_incoherent',
        error: 'Soma dos tempos por etapa excede active_play_ms.',
      };
    }

    if (outcome === 'victory') {
      const lastCp = normalizedCheckpoints[normalizedCheckpoints.length - 1];
      if (normalizedCheckpoints.length !== STAGES_CONFIG.length || !lastCp.completed || lastCp.lives_left <= 0) {
        return {
          ok: false,
          code: 'invalid_victory_state',
          error: 'Vitória exige conclusão de todas as 5 etapas até o Boss com pelo menos 1 vida.',
        };
      }
    }

    return {
      ok: true,
      normalized: {
        active_play_ms: activePlayMs,
        durationMs: activePlayMs,
        blur_count: blurRaw,
        hidden_ms: Math.round(hiddenRaw),
        platform,
        outcome,
        stage_checkpoints: normalizedCheckpoints,
      },
    };
  }

  /**
   * Recalcula a pontuação autoritativa no servidor a partir dos checkpoints,
   * ignorando qualquer score pronto enviado pelo cliente.
   */
  function recalculateArcadeScore(payload, serverTiming = null) {
    const check = validateFinishPayload(payload, serverTiming);
    if (!check.ok) {
      return check;
    }

    const norm = check.normalized;
    const cps = norm.stage_checkpoints;

    let comboIndex = 0;
    let stagePoints = 0;
    let perfectBonus = 0;
    const completedStages = [];
    const perfectStages = [];

    const allFiveReached = cps.length === STAGES_CONFIG.length;
    const bossCp = allFiveReached ? cps[STAGES_CONFIG.length - 1] : null;
    const allFiveCompleted = allFiveReached && cps.every(c => c.completed);
    const isBossVictory = !!(
      allFiveReached &&
      bossCp &&
      bossCp.completed &&
      bossCp.lives_left > 0 &&
      norm.outcome !== 'timeout' &&
      norm.outcome !== 'no_lives' &&
      norm.active_play_ms <= TOTAL_TIME_MS
    );

    for (let i = 0; i < cps.length; i++) {
      const cp = cps[i];
      const stageMeta = STAGES_CONFIG[i];
      let poolRemaining = stageMeta.poolPoints;
      let comboStepsInStage = 0;

      if (cp.completed) {
        completedStages.push(stageMeta.id);
      }

      if (Array.isArray(cp.events)) {
        for (let j = 0; j < cp.events.length; j++) {
          const ev = cp.events[j];
          if (ev.t === 'h') {
            const rawBase = Math.max(0, Math.min(stageMeta.maxSingleHitBase, ev.pts));
            const fromPool = Math.min(rawBase, poolRemaining);
            poolRemaining = Math.max(0, poolRemaining - fromPool);
            const mult = COMBO_MULTIPLIERS[comboIndex];
            stagePoints += Math.round(fromPool * mult);
            if (ev.sc !== false && fromPool > 0 && comboStepsInStage < stageMeta.maxComboSteps) {
              comboIndex = Math.min(COMBO_MULTIPLIERS.length - 1, comboIndex + 1);
              comboStepsInStage += 1;
            }
          } else {
            comboIndex = Math.max(0, comboIndex - 1);
          }
        }
      } else if (cp.hits > 0 || cp.misses > 0) {
        // Reconstrução determinística conservadora quando events não foi enviado
        const cappedHits = Math.min(cp.hits, stageMeta.maxEvents);
        for (let h = 0; h < cappedHits; h++) {
          const fromPool = Math.min(stageMeta.defaultHitBase, poolRemaining);
          if (fromPool <= 0) break;
          poolRemaining = Math.max(0, poolRemaining - fromPool);
          const mult = COMBO_MULTIPLIERS[comboIndex];
          stagePoints += Math.round(fromPool * mult);
          if (comboStepsInStage < stageMeta.maxComboSteps) {
            comboIndex = Math.min(COMBO_MULTIPLIERS.length - 1, comboIndex + 1);
            comboStepsInStage += 1;
          }
        }
        for (let m = 0; m < cp.misses; m++) {
          comboIndex = Math.max(0, comboIndex - 1);
        }
      }

      // Bônus Etapa Perfeita (+300): 0 erros/danos + concluída antes da trava de 25s (etapas 1..4) ou Boss concluído sem erro
      let stagePerfect = false;
      if (cp.completed && cp.misses === 0) {
        if (stageMeta.hasAntiStall) {
          const effectiveElapsed = cp.quota_elapsed_ms !== null
            ? Math.max(cp.quota_elapsed_ms, cp.stage_elapsed_ms - 1500)
            : cp.stage_elapsed_ms;
          if (effectiveElapsed < STAGE_ANTI_STALL_MS) {
            stagePerfect = true;
          }
        } else if (isBossVictory) {
          stagePerfect = true;
        }
      }
      if (stagePerfect) {
        perfectBonus += PERFECT_STAGE_BONUS;
        perfectStages.push(stageMeta.id);
      }
    }

    // Bônus de tempo e vidas restantes no Boss somente se completou todas as 5 etapas nos 120s
    let timeBonus = 0;
    let livesBonus = 0;
    if (isBossVictory && allFiveCompleted) {
      const remainingMs = Math.max(0, TOTAL_TIME_MS - norm.active_play_ms);
      timeBonus = Math.round(remainingMs * TIME_BONUS_PER_MS);
      const effectiveLives = Math.max(1, Math.min(MAX_LIVES, bossCp.lives_left, MAX_LIVES - bossCp.misses));
      livesBonus = effectiveLives * LIFE_BONUS_PER_LIFE;
    }

    const totalScore = stagePoints + perfectBonus + timeBonus + livesBonus;

    return {
      ok: true,
      score: totalScore,
      durationMs: norm.active_play_ms,
      completedStages,
      perfectStages,
      allFiveCompleted,
      isBossVictory,
      breakdown: {
        stagePoints,
        perfectBonus,
        timeBonus,
        livesBonus,
      },
      normalized: norm,
    };
  }

  return {
    TOTAL_TIME_MS,
    STAGE_ANTI_STALL_MS,
    FLASH_CARD_MS,
    FIXED_STEP_MS,
    WALL_TIME_MARGIN_MS,
    MAX_WALL_ELAPSED_MS,
    CLOCK_COHERENCE_TOLERANCE_MS,
    COMBO_MULTIPLIERS,
    PERFECT_STAGE_BONUS,
    TIME_BONUS_PER_MS,
    LIFE_BONUS_PER_LIFE,
    MAX_LIVES,
    MAX_CHANCES,
    CODE_ALPHABET,
    STAGE_ORDER,
    STAGES_CONFIG,
    sanitizeBaseNickname,
    validateFinishPayload,
    recalculateArcadeScore,
  };
});
