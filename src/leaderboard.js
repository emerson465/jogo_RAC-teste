/**
 * ============================================================================
 * CAMADA DE SERVIÇO DE RANKING & CHANCES — OETR: MISSÃO MODERNIZA (ARCADE)
 * ============================================================================
 * Serviço desacoplado expondo startRun, finishRun e getLeaderboard.
 * Persistência local/mock via localStorage com interface assíncrona,
 * identidade persistente por jogador (1 vaga no pódio = melhor run das 3 chances),
 * idempotência por run_id, retry em falhas e contrato de telemetria pronto
 * para substituição futura por Supabase ou Cloudflare Workers + D1.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Leaderboard = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const MAX_CHANCES = 3;
  const STORAGE_KEY_V1 = 'oetr_arcade_store_v1';
  // Sem caracteres ambíguos: exclui 0, O, 1, I, L
  const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  function createMemoryStorage() {
    const map = new Map();
    return {
      getItem(k) { return map.has(k) ? map.get(k) : null; },
      setItem(k, v) { map.set(k, String(v)); },
      removeItem(k) { map.delete(k); },
    };
  }

  function resolveDefaultStorage() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        const testKey = '__oetr_ls_test__';
        globalThis.localStorage.setItem(testKey, '1');
        globalThis.localStorage.removeItem(testKey);
        return globalThis.localStorage;
      }
    } catch (_) {
      // Fallback para memória se localStorage estiver bloqueado
    }
    return createMemoryStorage();
  }

  function createDefaultStoreData() {
    return {
      version: 2,
      chancesUsed: 0,
      seqCounter: 0,
      player: null,
      playerTags: {},
      activeRuns: {},
      runHistory: [],
      entries: [],
      lastReceipt: null,
      remoteChances: null,
    };
  }

  function sanitizeBaseNickname(raw) {
    const stripped = String(raw || '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+#[A-HJ-KM-NP-Z2-9]{4}$/i, '')
      .trim()
      .slice(0, 14);
    return stripped || 'Agente';
  }

  function generateNonAmbiguousToken(length = 4, existingSet = null, prefix = '', rng = Math.random) {
    for (let attempt = 0; attempt < 256; attempt++) {
      let body = '';
      for (let i = 0; i < length; i++) {
        const idx = Math.floor(rng() * CODE_ALPHABET.length) % CODE_ALPHABET.length;
        body += CODE_ALPHABET[idx];
      }
      const full = prefix + body;
      if (!existingSet || !existingSet.has(full)) {
        return full;
      }
    }
    let n = existingSet ? existingSet.size + 1 : 1;
    const fallbackSuffix = () => {
      let val = n;
      let out = '';
      for (let i = 0; i < length; i++) {
        out = CODE_ALPHABET[val % CODE_ALPHABET.length] + out;
        val = Math.floor(val / CODE_ALPHABET.length);
      }
      return prefix + out;
    };
    while (existingSet && existingSet.has(fallbackSuffix())) n++;
    return fallbackSuffix();
  }

  function formatUniqueNickname(raw, existingNicknamesSet = null, rng = Math.random, fixedTag = null) {
    const base = sanitizeBaseNickname(raw);
    const existingTags = new Set();
    if (existingNicknamesSet) {
      existingNicknamesSet.forEach(name => {
        const m = String(name || '').match(/#([A-Z0-9]{4})$/);
        if (m) existingTags.add(m[1]);
      });
    }
    const tag = fixedTag || generateNonAmbiguousToken(4, existingTags, '', rng);
    return {
      baseName: base,
      tag,
      nickname: `${base} #${tag}`,
    };
  }

  function generateUniqueReceiptCode(existingCodesSet, rng = Math.random) {
    return generateNonAmbiguousToken(4, existingCodesSet, 'RAC-', rng);
  }

  /**
   * Critério oficial de desempate:
   * 1º maior pontuação -> 2º menor tempo total da run (ms) -> 3º ordem cronológica
   */
  function compareEntries(a, b) {
    const scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
    if (scoreDiff !== 0) return scoreDiff;

    const timeDiff = (Number(a.durationMs) || 0) - (Number(b.durationMs) || 0);
    if (timeDiff !== 0) return timeDiff;

    const createdDiff = (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
    if (createdDiff !== 0) return createdDiff;

    return (Number(a.seq) || 0) - (Number(b.seq) || 0);
  }

  function sleepMs(ms) {
    if (!ms || ms <= 0) return Promise.resolve();
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function normalizeStageCheckpoint(cp) {
    const c = cp && typeof cp === 'object' ? cp : {};
    const out = {
      stage_id: String(c.stage_id || ''),
      completed: !!c.completed,
      quota_done: Math.max(0, Math.round(Number(c.quota_done) || 0)),
      hits: Math.max(0, Math.round(Number(c.hits) || 0)),
      misses: Math.max(0, Math.round(Number(c.misses) || 0)),
      max_combo: Number(Number(c.max_combo || 1.0).toFixed(1)),
      perfect_stage: !!c.perfect_stage,
      stage_elapsed_ms: Math.max(0, Math.round(Number(c.stage_elapsed_ms) || 0)),
      lives_left: Math.max(0, Math.round(Number(c.lives_left) || 0)),
    };
    if (c.quota_elapsed_ms !== undefined && c.quota_elapsed_ms !== null) {
      out.quota_elapsed_ms = Math.max(0, Math.round(Number(c.quota_elapsed_ms) || 0));
    }
    if (Array.isArray(c.events)) {
      out.events = c.events.map(ev => (ev && ev.t === 'h'
        ? { t: 'h', pts: Math.max(0, Math.round(Number(ev.pts) || 0)), sc: ev.sc !== false }
        : { t: 'm' }));
    }
    return out;
  }

  function normalizeTelemetry(payload) {
    const activePlayMs = payload.active_play_ms !== undefined
      ? payload.active_play_ms
      : payload.durationMs;
    return {
      active_play_ms: Math.max(0, Math.min(120000, Math.round(Number(activePlayMs) || 0))),
      blur_count: Math.max(0, Math.round(Number(payload.blur_count) || 0)),
      hidden_ms: Math.max(0, Math.round(Number(payload.hidden_ms) || 0)),
      platform: payload.platform === 'mobile' ? 'mobile' : 'desktop',
      stage_checkpoints: Array.isArray(payload.stage_checkpoints)
        ? payload.stage_checkpoints.map(normalizeStageCheckpoint)
        : [],
    };
  }

  function createService(options = {}) {
    let storage = options.storage || resolveDefaultStorage();
    const storageKey = options.storageKey || STORAGE_KEY_V1;
    const maxChances = Number.isFinite(options.maxChances) ? options.maxChances : MAX_CHANCES;
    const nowFn = options.now || (() => Date.now());
    const rngFn = options.rng || Math.random;
    const retryDelaysMs = Array.isArray(options.retryDelaysMs) ? options.retryDelaysMs : [150, 350, 750];
    let remoteSaveHook = typeof options.remoteSaveHook === 'function' ? options.remoteSaveHook : null;

    function getRemoteConfig() {
      const globalCfg = (typeof globalThis !== 'undefined' &&
        globalThis.OETR &&
        globalThis.OETR.CONFIG &&
        globalThis.OETR.CONFIG.leaderboard) || {};

      const mode = String(options.mode !== undefined ? options.mode : (globalCfg.mode || 'auto')).toLowerCase();
      const rawUrl = options.supabaseFunctionUrl !== undefined
        ? options.supabaseFunctionUrl
        : (globalCfg.supabaseFunctionUrl || '');
      const supabaseFunctionUrl = String(rawUrl || '').trim().replace(/\/+$/, '');
      const supabaseAnonKey = String(
        options.supabaseAnonKey !== undefined ? options.supabaseAnonKey : (globalCfg.supabaseAnonKey || '')
      ).trim();
      const seasonId = String(
        options.seasonId !== undefined ? options.seasonId : (globalCfg.seasonId || 'default')
      ).trim() || 'default';
      return { mode, supabaseFunctionUrl, supabaseAnonKey, seasonId };
    }

    function isRemoteEnabled() {
      const cfg = getRemoteConfig();
      if (cfg.mode === 'local') return false;
      if (cfg.mode === 'supabase') return true;
      return cfg.supabaseFunctionUrl.length > 0;
    }

    function getMode() {
      return isRemoteEnabled() ? 'supabase' : 'local';
    }

    function resolveFetchFn() {
      if (typeof options.fetch === 'function') return options.fetch;
      if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
        return globalThis.fetch.bind(globalThis);
      }
      return null;
    }

    async function remoteRequest(method, path, body = null) {
      const cfg = getRemoteConfig();
      if (!cfg.supabaseFunctionUrl) {
        const cfgErr = new Error('URL da Supabase Edge Function não configurada.');
        cfgErr.code = 'remote_not_configured';
        cfgErr.retryable = false;
        throw cfgErr;
      }
      const fetchFn = resolveFetchFn();
      if (!fetchFn) {
        const noFetchErr = new Error('API fetch indisponível neste ambiente.');
        noFetchErr.code = 'fetch_unavailable';
        noFetchErr.retryable = false;
        throw noFetchErr;
      }

      const url = `${cfg.supabaseFunctionUrl}${path.startsWith('/') ? path : `/${path}`}`;
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.supabaseAnonKey) {
        headers.apikey = cfg.supabaseAnonKey;
        // Só envia Authorization: Bearer para chaves JWT legadas (eyJ...);
        // chaves sb_publishable_... devem usar apenas o header apikey.
        if (String(cfg.supabaseAnonKey).trim().startsWith('eyJ')) {
          headers.Authorization = `Bearer ${cfg.supabaseAnonKey}`;
        }
      }

      const maxAttempts = 1 + retryDelaysMs.length;
      let lastErr = null;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          const res = await fetchFn(url, {
            method,
            headers,
            body: body !== null ? JSON.stringify(body) : undefined,
          });
          const rawText = await res.text();
          let data = null;
          try {
            data = rawText ? JSON.parse(rawText) : {};
          } catch (_) {
            data = { error: rawText || `Resposta inválida (${res.status})` };
          }

          if (res.ok) {
            return { data, attempts: attempt + 1, status: res.status };
          }

          const retryable = res.status >= 500 || res.status === 429;
          const httpErr = new Error((data && data.error) || `Erro HTTP ${res.status}`);
          httpErr.status = res.status;
          httpErr.code = (data && data.code) || `http_${res.status}`;
          httpErr.data = data;
          httpErr.retryable = retryable;

          if (!retryable) {
            throw httpErr;
          }
          lastErr = httpErr;
        } catch (err) {
          if (err && err.retryable === false) {
            throw err;
          }
          lastErr = err instanceof Error ? err : new Error(String(err || 'Falha de rede'));
          if (lastErr.retryable === undefined) lastErr.retryable = true;
          if (!lastErr.code) lastErr.code = 'network_error';
        }

        if (attempt < retryDelaysMs.length) {
          await sleepMs(retryDelaysMs[attempt]);
        }
      }

      throw lastErr || new Error('Falha de comunicação com o servidor Supabase');
    }

    function readStore() {
      try {
        const raw = storage.getItem(storageKey);
        if (!raw) return createDefaultStoreData();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return createDefaultStoreData();
        return {
          version: 2,
          chancesUsed: Math.max(0, Number(parsed.chancesUsed) || 0),
          seqCounter: Math.max(0, Number(parsed.seqCounter) || 0),
          player: parsed.player && typeof parsed.player === 'object' ? parsed.player : null,
          playerTags: parsed.playerTags && typeof parsed.playerTags === 'object' ? parsed.playerTags : {},
          activeRuns: parsed.activeRuns && typeof parsed.activeRuns === 'object' ? parsed.activeRuns : {},
          runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
          entries: Array.isArray(parsed.entries) ? parsed.entries : [],
          lastReceipt: parsed.lastReceipt && typeof parsed.lastReceipt === 'object' ? parsed.lastReceipt : null,
          remoteChances: parsed.remoteChances && typeof parsed.remoteChances === 'object' ? parsed.remoteChances : null,
        };
      } catch (_) {
        return createDefaultStoreData();
      }
    }

    function writeStore(data) {
      storage.setItem(storageKey, JSON.stringify(data));
    }

    function collectUsedTags(store) {
      const used = new Set();
      if (store.player && store.player.nicknameTag) used.add(store.player.nicknameTag);
      Object.values(store.playerTags || {}).forEach(t => { if (t) used.add(t); });
      (store.entries || []).forEach(e => {
        if (e && e.nicknameTag) used.add(e.nicknameTag);
      });
      return used;
    }

    function ensureDevicePlayer(store) {
      if (store.player && store.player.playerId && store.player.nicknameTag) {
        store.playerTags[store.player.playerId] = store.player.nicknameTag;
        return store.player;
      }
      const existingTags = collectUsedTags(store);
      const tag = generateNonAmbiguousToken(4, existingTags, '', rngFn);
      const pidSuffix = generateNonAmbiguousToken(6, null, '', rngFn);
      const createdAt = nowFn();
      const playerId = `plr_${createdAt}_${pidSuffix}`;
      const playerToken = `tok_${generateNonAmbiguousToken(16, null, '', rngFn)}`;
      store.player = {
        playerId,
        player_id: playerId,
        player_token: playerToken,
        nicknameTag: tag,
        savedBaseNickname: null,
        createdAt,
      };
      store.playerTags[playerId] = tag;
      return store.player;
    }

    function resolveStableTagForPlayer(store, playerId) {
      if (store.player && store.player.playerId === playerId && store.player.nicknameTag) {
        return store.player.nicknameTag;
      }
      if (store.playerTags[playerId]) {
        return store.playerTags[playerId];
      }
      const existingEntry = store.entries.find(e => e.playerId === playerId && e.nicknameTag);
      if (existingEntry) {
        store.playerTags[playerId] = existingEntry.nicknameTag;
        return existingEntry.nicknameTag;
      }
      const usedTags = collectUsedTags(store);
      const newTag = generateNonAmbiguousToken(4, usedTags, '', rngFn);
      store.playerTags[playerId] = newTag;
      return newTag;
    }

    async function persistWithRetry(data, entryForRemote = null) {
      let lastErr = null;
      const maxAttempts = 1 + retryDelaysMs.length;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          if (remoteSaveHook && entryForRemote) {
            await remoteSaveHook(entryForRemote);
          }
          writeStore(data);
          return { ok: true, attempts: attempt + 1 };
        } catch (err) {
          lastErr = err;
          if (attempt < retryDelaysMs.length) {
            await sleepMs(retryDelaysMs[attempt]);
          }
        }
      }
      throw lastErr || new Error('Falha ao gravar no leaderboard');
    }

    function getChancesSnapshot() {
      const store = readStore();
      if (isRemoteEnabled()) {
        if (store.remoteChances) {
          const used = Math.min(maxChances, Math.max(0, Number(store.remoteChances.used) || 0));
          const remaining = Math.max(0, maxChances - used);
          return {
            used,
            remaining,
            max: maxChances,
            exhausted: remaining <= 0,
            synced: !!store.remoteChances.synced,
            seasonOpen: store.remoteChances.seasonOpen !== false,
            mode: 'supabase',
          };
        }
        return {
          used: 0,
          remaining: maxChances,
          max: maxChances,
          exhausted: false,
          synced: false,
          seasonOpen: true,
          mode: 'supabase',
        };
      }
      const used = Math.min(maxChances, Math.max(0, store.chancesUsed));
      const remaining = Math.max(0, maxChances - used);
      return {
        used,
        remaining,
        max: maxChances,
        exhausted: remaining <= 0,
        mode: 'local',
      };
    }

    function getLastReceiptSnapshot() {
      const store = readStore();
      return store.lastReceipt ? { ...store.lastReceipt } : null;
    }

    function getPlayerSnapshot() {
      const store = readStore();
      if (!store.player) return null;
      return { ...store.player };
    }

    async function getChances() {
      if (!isRemoteEnabled()) {
        return getChancesSnapshot();
      }
      const cfg = getRemoteConfig();
      const store = readStore();
      const devicePlayer = ensureDevicePlayer(store);
      const token = devicePlayer.player_token;
      const query = `?season_id=${encodeURIComponent(cfg.seasonId)}&player_token=${encodeURIComponent(token)}`;
      const { data } = await remoteRequest('GET', `/chances${query}`);

      const used = Math.min(maxChances, Math.max(0, Number(data.attemptsUsed) || 0));
      const remaining = Math.max(0, maxChances - used);
      const seasonOpen = data.season ? data.season.isOpen !== false : true;
      store.remoteChances = {
        used,
        remaining,
        max: maxChances,
        exhausted: remaining <= 0,
        seasonOpen,
        seasonTitle: data.season ? data.season.title : null,
        synced: true,
        syncedAt: nowFn(),
      };
      if (data.playerTag) {
        devicePlayer.nicknameTag = data.playerTag;
      }
      if (data.claimCode && data.nickname) {
        store.lastReceipt = {
          receiptCode: data.claimCode,
          nickname: data.nickname,
          score: data.bestScore,
          rank: store.lastReceipt ? store.lastReceipt.rank : null,
          playerId: devicePlayer.playerId,
          createdAt: store.lastReceipt ? store.lastReceipt.createdAt : nowFn(),
        };
      }
      writeStore(store);

      return {
        used,
        remaining,
        max: maxChances,
        exhausted: remaining <= 0,
        seasonOpen,
        season: data.season || null,
        synced: true,
        mode: 'supabase',
      };
    }

    async function getLeaderboard(limit = 50) {
      if (isRemoteEnabled()) {
        const cfg = getRemoteConfig();
        const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(100, Math.round(limit)) : 50;
        const query = `?season_id=${encodeURIComponent(cfg.seasonId)}&limit=${safeLimit}`;
        const { data } = await remoteRequest('GET', `/leaderboard${query}`);
        const rawEntries = Array.isArray(data.entries) ? data.entries : [];
        const mapped = rawEntries.map((e, idx) => ({
          id: `${e.rank || idx + 1}_${e.nicknameTag}`,
          rank: Number(e.rank) || (idx + 1),
          nickname: String(e.nicknameTag || 'Agente'),
          nicknameTag: String(e.nicknameTag || 'Agente'),
          score: Number(e.score) || 0,
          durationMs: Number(e.durationMs) || 0,
          platform: e.platform === 'mobile' ? 'mobile' : 'desktop',
          seasonId: e.seasonId || cfg.seasonId,
        }));
        mapped.meta = {
          seasonId: data.seasonId || cfg.seasonId,
          season: data.season || null,
          totalPlayers: Number(data.totalPlayers) || mapped.length,
          leader: data.leader || null,
          thirdPlace: data.thirdPlace || null,
        };
        return mapped;
      }

      const store = readStore();
      // Garante no máximo 1 entrada por playerId (melhor marca) mesmo para dados legados
      const byPlayer = new Map();
      const sorted = store.entries.slice().sort(compareEntries);
      const deduped = [];
      for (const entry of sorted) {
        const pid = entry.playerId || entry.player_id || entry.id;
        if (!byPlayer.has(pid)) {
          byPlayer.set(pid, entry);
          deduped.push(entry);
        }
      }
      return Number.isFinite(limit) && limit > 0 ? deduped.slice(0, limit) : deduped;
    }

    async function startRun(params = {}) {
      const forceTraining = !!params.training;
      const store = readStore();
      const devicePlayer = ensureDevicePlayer(store);
      const playerId = params.playerId || params.player_id || devicePlayer.playerId;
      const playerToken = params.player_token || (playerId === devicePlayer.playerId ? devicePlayer.player_token : `tok_${playerId}`);

      if (isRemoteEnabled()) {
        const cfg = getRemoteConfig();
        if (forceTraining) {
          const snap = getChancesSnapshot();
          const trnId = `trn_${nowFn()}_${++store.seqCounter}`;
          store.activeRuns[trnId] = {
            runId: trnId,
            run_id: trnId,
            playerId,
            player_token: playerToken,
            mode: 'training',
            training: true,
            startedAt: nowFn(),
            finished: false,
          };
          writeStore(store);
          return {
            runId: trnId,
            run_id: trnId,
            playerId,
            player_id: playerId,
            player_token: playerToken,
            nicknameTag: devicePlayer.nicknameTag,
            mode: 'training',
            training: true,
            remainingChances: snap.remaining,
            maxChances,
            startedAt: nowFn(),
          };
        }

        let data;
        try {
          const res = await remoteRequest('POST', '/start', {
            season_id: cfg.seasonId,
            player_token: playerToken,
            nickname: params.nickname || devicePlayer.savedBaseNickname || undefined,
            platform: params.platform === 'mobile' ? 'mobile' : 'desktop',
          });
          data = res.data;
        } catch (err) {
          if (err && err.code === 'attempts_exhausted') {
            store.remoteChances = {
              used: maxChances,
              remaining: 0,
              max: maxChances,
              exhausted: true,
              seasonOpen: true,
              synced: true,
              syncedAt: nowFn(),
            };
            const trnId = `trn_${nowFn()}_${++store.seqCounter}`;
            store.activeRuns[trnId] = {
              runId: trnId,
              run_id: trnId,
              playerId,
              player_token: playerToken,
              mode: 'training',
              training: true,
              startedAt: nowFn(),
              finished: false,
            };
            writeStore(store);
            return {
              runId: trnId,
              run_id: trnId,
              playerId,
              player_id: playerId,
              player_token: playerToken,
              nicknameTag: (err.data && err.data.playerTag) || devicePlayer.nicknameTag,
              mode: 'training',
              training: true,
              remainingChances: 0,
              maxChances,
              exhausted: true,
              startedAt: nowFn(),
            };
          }
          throw err;
        }

        const used = Math.min(maxChances, Math.max(0, Number(data.attemptsUsed) || 0));
        const remaining = Math.max(0, maxChances - used);
        store.remoteChances = {
          used,
          remaining,
          max: maxChances,
          exhausted: remaining <= 0,
          seasonOpen: data.season ? data.season.isOpen !== false : true,
          synced: true,
          syncedAt: nowFn(),
        };
        if (data.playerTag) {
          devicePlayer.nicknameTag = data.playerTag;
          store.playerTags[playerId] = data.playerTag;
        }

        const runId = data.runId;
        store.activeRuns[runId] = {
          runId,
          run_id: runId,
          runToken: data.runToken,
          playerId,
          player_id: playerId,
          player_token: playerToken,
          nicknameTag: data.playerTag || devicePlayer.nicknameTag,
          seasonId: cfg.seasonId,
          mode: 'official',
          training: false,
          startedAt: nowFn(),
          finished: false,
          cachedResult: null,
        };
        const runIds = Object.keys(store.activeRuns);
        if (runIds.length > 50) {
          runIds.slice(0, runIds.length - 50).forEach(id => {
            delete store.activeRuns[id];
          });
        }
        writeStore(store);

        return {
          runId,
          run_id: runId,
          runToken: data.runToken,
          playerId,
          player_id: playerId,
          player_token: playerToken,
          nicknameTag: data.playerTag || devicePlayer.nicknameTag,
          mode: 'official',
          training: false,
          remainingChances: remaining,
          maxChances,
          startedAt: data.startedAt || nowFn(),
          season: data.season || null,
        };
      }

      const nicknameTag = resolveStableTagForPlayer(store, playerId);

      const remainingBefore = Math.max(0, maxChances - store.chancesUsed);
      const isTraining = forceTraining || remainingBefore <= 0;

      store.seqCounter += 1;
      const runSeq = store.seqCounter;
      const startedAt = nowFn();
      const runId = `run_${startedAt}_${runSeq}`;

      // Consome 1 chance oficial já no startRun para evitar reiniciar no meio da run
      if (!isTraining) {
        store.chancesUsed = Math.min(maxChances, store.chancesUsed + 1);
      }

      store.activeRuns[runId] = {
        runId,
        run_id: runId,
        playerId,
        player_id: playerId,
        player_token: playerToken,
        nicknameTag,
        seq: runSeq,
        mode: isTraining ? 'training' : 'official',
        training: isTraining,
        startedAt,
        finished: false,
        entryId: null,
        bestEntryId: null,
        receiptCode: null,
      };

      const runIds = Object.keys(store.activeRuns);
      if (runIds.length > 50) {
        runIds.slice(0, runIds.length - 50).forEach(id => {
          delete store.activeRuns[id];
        });
      }

      writeStore(store);

      const remainingAfter = Math.max(0, maxChances - store.chancesUsed);
      return {
        runId,
        run_id: runId,
        playerId,
        player_id: playerId,
        player_token: playerToken,
        nicknameTag,
        mode: isTraining ? 'training' : 'official',
        training: isTraining,
        remainingChances: remainingAfter,
        maxChances,
        startedAt,
      };
    }

    async function finishRun(payload = {}) {
      const store = readStore();
      const devicePlayer = ensureDevicePlayer(store);
      const reqRunId = payload.run_id || payload.runId || null;
      const run = reqRunId ? store.activeRuns[reqRunId] : null;
      const isTraining = !!(payload.training || (run ? run.training : false) || (!run && !payload.runToken && !payload.run_token));
      const telemetry = normalizeTelemetry(payload);

      if (isTraining) {
        let leaderboard = [];
        try {
          leaderboard = await getLeaderboard(isRemoteEnabled() ? 15 : 0);
        } catch (_) {
          leaderboard = [];
        }
        return {
          saved: false,
          training: true,
          receiptCode: null,
          entry: null,
          rank: null,
          leaderboard,
          telemetry,
          chances: getChancesSnapshot(),
        };
      }

      if (isRemoteEnabled()) {
        if (run && run.finished && run.cachedResult) {
          return {
            ...run.cachedResult,
            idempotent: true,
          };
        }

        const runToken = payload.runToken || payload.run_token || (run ? run.runToken : null);
        if (!reqRunId || !runToken) {
          return {
            saved: false,
            training: false,
            retryable: false,
            code: 'missing_run_token',
            error: 'Sessão de corrida inválida ou sem assinatura do servidor.',
            receiptCode: null,
            entry: null,
            rank: null,
            leaderboard: [],
            telemetry,
            chances: getChancesSnapshot(),
          };
        }

        const hasInputNickname = String(payload.nickname || '').trim().length > 0;
        const effectiveNick = hasInputNickname
          ? sanitizeBaseNickname(payload.nickname)
          : (devicePlayer.savedBaseNickname || 'Agente');

        try {
          const { data, attempts } = await remoteRequest('POST', '/finish', {
            runId: reqRunId,
            runToken,
            nickname: effectiveNick,
            platform: telemetry.platform,
            outcome: String(payload.outcome || 'completed'),
            active_play_ms: telemetry.active_play_ms,
            blur_count: telemetry.blur_count,
            hidden_ms: telemetry.hidden_ms,
            stage_checkpoints: telemetry.stage_checkpoints,
          });

          if (!data || !data.saved) {
            return {
              saved: false,
              training: false,
              retryable: true,
              error: (data && data.error) || 'Servidor não confirmou gravação.',
              receiptCode: null,
              entry: null,
              rank: null,
              leaderboard: [],
              telemetry,
              chances: getChancesSnapshot(),
            };
          }

          if (hasInputNickname) {
            devicePlayer.savedBaseNickname = effectiveNick;
          }
          if (data.tag) {
            devicePlayer.nicknameTag = data.tag;
          }

          const used = Math.min(maxChances, Math.max(0, Number(data.attemptsUsed) || 0));
          const remaining = Math.max(0, maxChances - used);
          store.remoteChances = {
            used,
            remaining,
            max: maxChances,
            exhausted: remaining <= 0,
            seasonOpen: true,
            synced: true,
            syncedAt: nowFn(),
          };

          const createdAt = nowFn();
          store.lastReceipt = {
            receiptCode: data.claimCode,
            nickname: data.nicknameTag,
            score: Number(data.score),
            rank: Number(data.rank),
            playerId: devicePlayer.playerId,
            createdAt,
          };

          let leaderboard = [];
          try {
            leaderboard = await getLeaderboard(15);
          } catch (_) {
            leaderboard = [];
          }

          const entry = {
            id: data.nicknameTag,
            rank: Number(data.rank),
            playerId: devicePlayer.playerId,
            nickname: data.nicknameTag,
            baseNickname: data.baseNickname || effectiveNick,
            nicknameTag: data.tag || devicePlayer.nicknameTag,
            score: Number(data.score),
            durationMs: Number(data.durationMs),
            runScore: Number(data.runScore ?? data.score),
            runDurationMs: Number(data.runDurationMs ?? data.durationMs),
            platform: telemetry.platform,
            breakdown: data.breakdown || null,
            receiptCode: data.claimCode,
            createdAt,
          };

          const result = {
            saved: true,
            idempotent: !!data.idempotent,
            isNewBest: data.isNewBest !== false,
            attempts,
            training: false,
            receiptCode: data.claimCode,
            entry,
            rank: Number(data.rank),
            leaderboard,
            telemetry,
            chances: {
              used,
              remaining,
              max: maxChances,
              exhausted: remaining <= 0,
              synced: true,
              mode: 'supabase',
            },
          };

          if (run) {
            run.finished = true;
            run.receiptCode = data.claimCode;
            run.cachedResult = result;
          }
          writeStore(store);
          return result;
        } catch (err) {
          // Sem falso sucesso offline! Não grava no ranking local nem inventa código RAC-XXXX.
          return {
            saved: false,
            training: false,
            retryable: err && err.retryable !== undefined ? !!err.retryable : true,
            code: (err && err.code) || 'remote_error',
            error: (err && err.message) || 'Falha de comunicação ao salvar no ranking online',
            receiptCode: null,
            entry: null,
            rank: null,
            leaderboard: [],
            telemetry,
            chances: getChancesSnapshot(),
          };
        }
      }

      // Idempotência por run_id: nunca duplica registro nem reprocessa mesma corrida
      if (run.finished) {
        const leaderboard = await getLeaderboard(0);
        const pid = run.playerId || devicePlayer.playerId;
        const bestExisting = leaderboard.find(e => e.playerId === pid) ||
          store.entries.find(e => e.id === run.bestEntryId || e.id === run.entryId) || null;
        const rank = bestExisting ? leaderboard.findIndex(e => e.id === bestExisting.id) + 1 : null;
        return {
          saved: true,
          idempotent: true,
          training: false,
          receiptCode: bestExisting ? bestExisting.receiptCode : run.receiptCode,
          entry: bestExisting,
          rank,
          leaderboard,
          telemetry: bestExisting ? bestExisting.telemetry : telemetry,
          chances: getChancesSnapshot(),
        };
      }

      const playerId = payload.playerId || payload.player_id || run.playerId || devicePlayer.playerId;
      const playerToken = payload.player_token || run.player_token || devicePlayer.player_token;
      const stableTag = resolveStableTagForPlayer(store, playerId);

      // Se o jogador já tinha apelido salvo no aparelho e enviou vazio, reaproveita
      const hasInputNickname = String(payload.nickname || '').trim().length > 0;
      const rawNameInput = hasInputNickname
        ? payload.nickname
        : (playerId === devicePlayer.playerId && devicePlayer.savedBaseNickname ? devicePlayer.savedBaseNickname : '');

      const formattedNick = formatUniqueNickname(rawNameInput, null, rngFn, stableTag);
      if (playerId === devicePlayer.playerId && hasInputNickname) {
        devicePlayer.savedBaseNickname = formattedNick.baseName;
      }

      const existingCodes = new Set([
        ...store.entries.map(e => e.receiptCode),
        ...store.runHistory.map(e => e.receiptCode),
      ].filter(Boolean));
      const newReceiptCode = generateUniqueReceiptCode(existingCodes, rngFn);

      store.seqCounter += 1;
      const seq = store.seqCounter;
      const createdAt = nowFn();
      const durationMs = Math.max(
        0,
        Math.min(120000, Math.round(Number(payload.durationMs ?? telemetry.active_play_ms) || 0))
      );

      const candidateEntry = {
        id: `ent_${createdAt}_${seq}`,
        seq,
        runId: run.runId,
        run_id: run.runId,
        playerId,
        player_id: playerId,
        player_token: playerToken,
        nickname: formattedNick.nickname,
        baseNickname: formattedNick.baseName,
        nicknameTag: stableTag,
        score: Math.max(0, Math.round(Number(payload.score) || 0)),
        durationMs,
        outcome: String(payload.outcome || 'completed'),
        breakdown: payload.breakdown && typeof payload.breakdown === 'object' ? payload.breakdown : null,
        active_play_ms: telemetry.active_play_ms,
        blur_count: telemetry.blur_count,
        hidden_ms: telemetry.hidden_ms,
        platform: telemetry.platform,
        stage_checkpoints: telemetry.stage_checkpoints,
        telemetry,
        receiptCode: newReceiptCode,
        createdAt,
      };

      // Guarda histórico bruto fora do ranking público (1 vaga no pódio por jogador)
      store.runHistory.push(candidateEntry);

      const existingIdx = store.entries.findIndex(e => (e.playerId || e.player_id) === playerId);
      let bestEntry = candidateEntry;
      let isNewBest = true;

      if (existingIdx >= 0) {
        const prevBest = store.entries[existingIdx];
        if (compareEntries(candidateEntry, prevBest) < 0) {
          // Nova run superou a melhor marca anterior -> atualiza a vaga única do jogador
          store.entries[existingIdx] = candidateEntry;
          bestEntry = candidateEntry;
          isNewBest = true;
        } else {
          // Melhor marca anterior permanece; mantém #TAG/apelido coerente sem duplicar vaga
          prevBest.nickname = `${formattedNick.baseName} #${stableTag}`;
          prevBest.baseNickname = formattedNick.baseName;
          prevBest.nicknameTag = stableTag;
          bestEntry = prevBest;
          isNewBest = false;
        }
      } else {
        store.entries.push(candidateEntry);
      }

      run.finished = true;
      run.entryId = candidateEntry.id;
      run.bestEntryId = bestEntry.id;
      run.receiptCode = bestEntry.receiptCode;

      const sortedPreview = store.entries.slice().sort(compareEntries);
      const previewRank = sortedPreview.findIndex(e => e.id === bestEntry.id) + 1;
      store.lastReceipt = {
        receiptCode: bestEntry.receiptCode,
        nickname: bestEntry.nickname,
        score: bestEntry.score,
        rank: previewRank,
        playerId,
        createdAt: bestEntry.createdAt,
      };

      try {
        const persistRes = await persistWithRetry(store, bestEntry);
        return {
          saved: true,
          idempotent: false,
          isNewBest,
          attempts: persistRes.attempts,
          training: false,
          receiptCode: bestEntry.receiptCode,
          entry: bestEntry,
          currentRunEntry: candidateEntry,
          rank: previewRank,
          leaderboard: sortedPreview,
          telemetry,
          chances: getChancesSnapshot(),
        };
      } catch (err) {
        // Sem confirmação falsa ao usuário em falha persistente!
        return {
          saved: false,
          training: false,
          retryable: true,
          error: (err && err.message) || 'Falha ao salvar no ranking',
          receiptCode: null,
          entry: null,
          rank: null,
          leaderboard: await getLeaderboard(0),
          telemetry,
          chances: getChancesSnapshot(),
        };
      }
    }

    function resetStorage() {
      writeStore(createDefaultStoreData());
    }

    function setStorage(nextStorage) {
      storage = nextStorage || createMemoryStorage();
    }

    function setRemoteSaveHook(fn) {
      remoteSaveHook = typeof fn === 'function' ? fn : null;
    }

    return {
      MAX_CHANCES: maxChances,
      CODE_ALPHABET,
      isRemoteEnabled,
      getMode,
      startRun,
      finishRun,
      getLeaderboard,
      getChances,
      getChancesSnapshot,
      getLastReceiptSnapshot,
      getPlayerSnapshot,
      compareEntries,
      generateUniqueReceiptCode,
      formatUniqueNickname,
      sanitizeBaseNickname,
      resetStorage,
      setStorage,
      setRemoteSaveHook,
    };
  }

  const defaultService = createService();

  return {
    ...defaultService,
    createService,
    createMemoryStorage,
  };
});
