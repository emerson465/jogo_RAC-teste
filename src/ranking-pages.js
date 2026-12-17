/**
 * ============================================================================
 * PÁGINAS DEDICADAS: RANKING AO VIVO & VALIDADOR DO ORGANIZADOR (ITEM #104)
 * ============================================================================
 * Módulo UMD/CommonJS com helpers puros testáveis em Node e controladores DOM
 * anti-XSS (renderização estrita com textContent / createElement, sem injeção de HTML).
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.RankingPages = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (root) {
  const SEASON_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SESSION_KEY_STORAGE = 'oetr_arcade_admin_key_v1';
  const SESSION_SEASON_STORAGE = 'oetr_arcade_admin_season_v1';
  const AUTO_REFRESH_MS = 30000;

  function sanitizeSeasonId(seasonId, fallback = 'default') {
    const cleaned = String(seasonId || '').trim();
    if (SEASON_ID_REGEX.test(cleaned)) return cleaned;
    return SEASON_ID_REGEX.test(String(fallback || '').trim()) ? String(fallback).trim() : 'default';
  }

  function isValidSeasonId(seasonId) {
    return SEASON_ID_REGEX.test(String(seasonId || '').trim());
  }

  function isValidUuid(value) {
    return UUID_REGEX.test(String(value || '').trim());
  }

  /**
   * Normaliza códigos comprovantes:
   * - "4a9w" -> "RAC-4A9W"
   * - "rac-4a9w" / "RAC4A9W" / "RAC - 4a9w" -> "RAC-4A9W"
   */
  function normalizeClaimCode(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!cleaned) return '';

    const racMatch = cleaned.match(/^RAC-?([A-Z0-9]{2,12})$/);
    if (racMatch) {
      return `RAC-${racMatch[1]}`;
    }

    if (/^[A-Z0-9]{4}$/.test(cleaned)) {
      return `RAC-${cleaned}`;
    }

    return cleaned;
  }

  function looksLikeClaimCode(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return false;
    return /^RAC[\s-]*[A-Z0-9]{2,12}$/i.test(trimmed);
  }

  function findByClaimCode(entries, code) {
    if (!Array.isArray(entries) || entries.length === 0) return null;
    const target = normalizeClaimCode(code);
    if (!target) return null;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry || typeof entry !== 'object') continue;
      const entryCode = normalizeClaimCode(entry.claim_code || entry.claimCode || '');
      if (entryCode && entryCode === target) {
        return {
          ...entry,
          rank: Number(entry.rank) || (i + 1),
        };
      }
    }
    return null;
  }

  function searchValidatorEntries(entries, query) {
    const raw = String(query || '').trim();
    if (!raw || !Array.isArray(entries)) {
      return {
        query: raw,
        normalizedCode: raw ? normalizeClaimCode(raw) : '',
        matchType: 'empty',
        exactEntry: null,
        matches: [],
      };
    }

    const normalizedCode = normalizeClaimCode(raw);
    const exactCodeMatch = findByClaimCode(entries, raw);
    if (exactCodeMatch) {
      return {
        query: raw,
        normalizedCode,
        matchType: 'claim_code',
        exactEntry: exactCodeMatch,
        matches: [exactCodeMatch],
      };
    }

    // Se digitou prefixo explícito RAC-... e não encontrou no claim_code, não confunde com apelido
    if (looksLikeClaimCode(raw)) {
      return {
        query: raw,
        normalizedCode,
        matchType: 'none',
        exactEntry: null,
        matches: [],
      };
    }

    const qLower = raw.toLowerCase();
    const matches = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry || typeof entry !== 'object') continue;
      const name = String(entry.nickname_tag || entry.nicknameTag || '').toLowerCase();
      const runId = String(entry.best_run_id || '').toLowerCase();
      const playerId = String(entry.player_id || '').toLowerCase();
      if (name.includes(qLower) || (runId && runId === qLower) || (playerId && playerId === qLower)) {
        matches.push({
          ...entry,
          rank: Number(entry.rank) || (i + 1),
        });
      }
    }

    return {
      query: raw,
      normalizedCode,
      matchType: matches.length > 0 ? 'nickname' : 'none',
      exactEntry: matches.length === 1 ? matches[0] : null,
      matches,
    };
  }

  function filterRankingEntries(entries, query) {
    if (!Array.isArray(entries)) return [];
    const raw = String(query || '').trim();
    if (!raw) return entries.slice();

    const qLower = raw.toLowerCase();
    const rankMatch = raw.match(/^#\s*(\d+)$/) || (/^\d+$/.test(raw) ? [raw, raw] : null);
    const targetRank = rankMatch ? Number(rankMatch[1]) : null;
    const normalizedCode = normalizeClaimCode(raw);

    return entries.filter((entry, idx) => {
      if (!entry || typeof entry !== 'object') return false;
      const rank = Number(entry.rank) || (idx + 1);
      if (targetRank !== null && rank === targetRank) return true;

      const name = String(entry.nicknameTag || entry.nickname_tag || entry.nickname || '').toLowerCase();
      if (name.includes(qLower)) return true;

      const code = normalizeClaimCode(entry.claim_code || entry.claimCode || '');
      if (code && (code.toLowerCase().includes(qLower) || (normalizedCode && code === normalizedCode))) {
        return true;
      }

      const platform = String(entry.platform || '').toLowerCase();
      if (platform && platform === qLower) return true;

      return false;
    });
  }

  function formatDurationMs(ms) {
    if (ms === null || ms === undefined || ms === '') return '--:--.-';
    const num = Number(ms);
    if (!Number.isFinite(num)) return '--:--.-';
    const clamped = Math.max(0, Math.round(num));
    const min = Math.floor(clamped / 60000);
    const sec = Math.floor((clamped % 60000) / 1000);
    const tenth = Math.floor((clamped % 1000) / 100);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${tenth}`;
  }

  function formatScore(score) {
    const num = Number(score);
    if (!Number.isFinite(num)) return '0';
    return Math.round(num).toLocaleString('pt-BR');
  }

  function formatDateTimePtBr(iso) {
    const raw = String(iso || '').trim();
    if (!raw) return '—';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'medium',
      }).format(date);
    } catch (_) {
      return date.toLocaleString('pt-BR');
    }
  }

  function formatPlatformLabel(platform) {
    return String(platform || '').toLowerCase() === 'mobile' ? '📱 Celular' : '🖥️ Desktop';
  }

  function normalizeBaseUrl(baseUrl) {
    return String(baseUrl || '').trim().replace(/\/+$/, '');
  }

  function buildLeaderboardUrl(baseUrl, seasonId = 'default', limit = 100) {
    const base = normalizeBaseUrl(baseUrl);
    const safeSeason = sanitizeSeasonId(seasonId, 'default');
    const numericLimit = Number(limit);
    const safeLimit = Number.isFinite(numericLimit) && numericLimit > 0
      ? Math.min(100, Math.max(1, Math.round(numericLimit)))
      : 100;
    return `${base}/leaderboard?season_id=${encodeURIComponent(safeSeason)}&limit=${safeLimit}`;
  }

  function buildAdminExportUrl(baseUrl, seasonId = 'default', format = 'json') {
    const base = normalizeBaseUrl(baseUrl);
    const safeSeason = sanitizeSeasonId(seasonId, 'default');
    const safeFormat = String(format || 'json').trim().toLowerCase() === 'csv' ? 'csv' : 'json';
    return `${base}/admin/export?season_id=${encodeURIComponent(safeSeason)}&format=${safeFormat}`;
  }

  function buildAdminSeasonUrl(baseUrl) {
    const base = normalizeBaseUrl(baseUrl);
    return `${base}/admin/season`;
  }

  function buildApiHeaders(anonKey, adminKey = '', isJsonBody = false) {
    const headers = {};
    const trimmedAnon = String(anonKey || '').trim();
    if (trimmedAnon) {
      headers.apikey = trimmedAnon;
      // Chaves sb_publishable_... usam apenas apikey; JWT legado (eyJ...) usa também Authorization.
      if (trimmedAnon.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${trimmedAnon}`;
      }
    }
    const trimmedAdmin = String(adminKey || '').trim();
    if (trimmedAdmin) {
      headers['x-admin-key'] = trimmedAdmin;
    }
    if (isJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }

  function extractAdminError(status, payload) {
    if (status === 401) {
      return 'Chave administrativa inválida ou ausente (HTTP 401).';
    }
    const code = payload && typeof payload === 'object' ? String(payload.code || '') : '';
    const serverMsg = payload && typeof payload === 'object'
      ? String(payload.error || payload.message || '').trim()
      : '';

    if (code === 'invalid_season_id') return serverMsg || 'Identificador de temporada inválido.';
    if (code === 'season_not_found') return serverMsg || 'Temporada não encontrada.';
    if (code === 'run_not_found') return serverMsg || 'Partida (run_id) não encontrada.';
    if (code === 'server_misconfigured') return serverMsg || 'Servidor sem ARCADE_ADMIN_KEY configurada.';
    if (serverMsg) return serverMsg;
    return `Erro HTTP ${status || 'desconhecido'} na comunicação com o servidor.`;
  }

  /* ==================== UTILITÁRIOS DOM SEGUROS ==================== */
  function el(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function setStatusBanner(node, message, kind = 'info') {
    if (!node) return;
    if (!message) {
      node.textContent = '';
      node.className = 'status-banner hidden';
      return;
    }
    node.textContent = String(message);
    node.className = 'status-banner'
      + (kind === 'error' ? ' is-error' : '')
      + (kind === 'success' ? ' is-success' : '');
  }

  async function copyTextWithFeedback(doc, text, btn) {
    const value = String(text || '');
    if (!value) return false;
    let ok = false;
    try {
      if (root.navigator && root.navigator.clipboard && typeof root.navigator.clipboard.writeText === 'function') {
        await root.navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch (_) {
      ok = false;
    }
    if (!ok && doc && doc.body) {
      try {
        const ta = doc.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        doc.body.appendChild(ta);
        ta.select();
        ok = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false;
        doc.body.removeChild(ta);
      } catch (_) {
        ok = false;
      }
    }
    if (btn) {
      const original = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = original;
      btn.textContent = ok ? '✓ Copiado!' : 'Copie manualmente';
      btn.classList.toggle('is-copied', ok);
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('is-copied');
      }, 1800);
    }
    return ok;
  }

  function getLeaderboardConfig(overrideCfg) {
    const baseCfg = (root.OETR && root.OETR.CONFIG && root.OETR.CONFIG.leaderboard) || {};
    const merged = { ...baseCfg, ...(overrideCfg || {}) };
    return {
      supabaseFunctionUrl: String(merged.supabaseFunctionUrl || '').trim(),
      supabaseAnonKey: String(merged.supabaseAnonKey || '').trim(),
      seasonId: sanitizeSeasonId(merged.seasonId || 'default', 'default'),
    };
  }

  function readSeasonFromQuery(fallbackSeason) {
    try {
      const search = root.location && root.location.search ? root.location.search : '';
      const params = new URLSearchParams(search);
      const raw = params.get('season_id') || params.get('season');
      if (raw && isValidSeasonId(raw)) {
        return raw.trim();
      }
    } catch (_) {
      // ignore
    }
    return sanitizeSeasonId(fallbackSeason || 'default', 'default');
  }

  function rankMedalLabel(rank) {
    if (rank === 1) return '🥇 #1';
    if (rank === 2) return '🥈 #2';
    if (rank === 3) return '🥉 #3';
    return `#${rank}`;
  }

  /* ==================== CONTROLADOR: RANKING AO VIVO ==================== */
  function initRankingPage(options = {}) {
    const doc = options.document || root.document;
    if (!doc) return null;

    const fetchFn = options.fetch || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
    const cfg = getLeaderboardConfig(options.config);
    let activeSeasonId = readSeasonFromQuery(cfg.seasonId);
    let allEntries = [];
    let autoTimer = null;
    let loading = false;

    const seasonTitleEl = doc.getElementById('ranking-season-title');
    const seasonStatusEl = doc.getElementById('ranking-season-status');
    const totalPlayersEl = doc.getElementById('ranking-total-players');
    const statusBannerEl = doc.getElementById('ranking-status');
    const searchInput = doc.getElementById('ranking-search');
    const seasonInput = doc.getElementById('ranking-season-input');
    const applySeasonBtn = doc.getElementById('btn-apply-season');
    const refreshBtn = doc.getElementById('btn-refresh-ranking');
    const autoCheck = doc.getElementById('chk-auto-refresh');
    const lastUpdatedEl = doc.getElementById('ranking-last-updated');
    const podiumGrid = doc.getElementById('podium-grid');
    const podiumEmptyEl = doc.getElementById('podium-empty');
    const tableBody = doc.getElementById('ranking-table-body');
    const tableEmptyEl = doc.getElementById('ranking-table-empty');
    const filterCountEl = doc.getElementById('ranking-filter-count');

    if (seasonInput) seasonInput.value = activeSeasonId;

    function renderPodium(entries) {
      if (!podiumGrid) return;
      podiumGrid.replaceChildren();
      const top3 = entries.slice(0, 3);
      if (top3.length === 0) {
        if (podiumEmptyEl) podiumEmptyEl.classList.remove('hidden');
        return;
      }
      if (podiumEmptyEl) podiumEmptyEl.classList.add('hidden');

      top3.forEach((entry, idx) => {
        const rank = Number(entry.rank) || (idx + 1);
        const card = el(doc, 'article', `podium-card rank-${rank}`);
        const rankEl = el(doc, 'div', 'podium-rank', rankMedalLabel(rank));
        const nameEl = el(doc, 'div', 'podium-name', entry.nicknameTag || 'Agente');
        const metrics = el(doc, 'div', 'podium-metrics');
        metrics.appendChild(el(doc, 'span', 'podium-score', `${formatScore(entry.score)} pts`));
        metrics.appendChild(el(doc, 'span', 'podium-time', formatDurationMs(entry.durationMs)));

        const foot = el(doc, 'div', 'podium-foot');
        foot.appendChild(el(doc, 'span', '', formatPlatformLabel(entry.platform)));
        foot.appendChild(el(doc, 'span', '', rank === 1 ? 'Líder atual' : `Top ${rank}`));

        card.appendChild(rankEl);
        card.appendChild(nameEl);
        card.appendChild(metrics);
        card.appendChild(foot);
        podiumGrid.appendChild(card);
      });
    }

    function renderTable() {
      if (!tableBody) return;
      const query = searchInput ? searchInput.value : '';
      const filtered = filterRankingEntries(allEntries, query);
      tableBody.replaceChildren();

      if (filterCountEl) {
        filterCountEl.textContent = query.trim()
          ? `Exibindo ${filtered.length} de ${allEntries.length} jogador(es)`
          : `${allEntries.length} jogador(es) classificados`;
      }

      if (filtered.length === 0) {
        if (tableEmptyEl) {
          tableEmptyEl.textContent = allEntries.length === 0
            ? 'Nenhum jogador pontuou nesta temporada ainda.'
            : 'Nenhum jogador corresponde ao filtro informado.';
          tableEmptyEl.classList.remove('hidden');
        }
        return;
      }

      if (tableEmptyEl) tableEmptyEl.classList.add('hidden');

      filtered.forEach((entry, idx) => {
        const rank = Number(entry.rank) || (idx + 1);
        const tr = doc.createElement('tr');
        if (rank <= 3) tr.className = `row-rank-${rank}`;

        tr.appendChild(el(doc, 'td', 'cell-pos', rankMedalLabel(rank)));
        tr.appendChild(el(doc, 'td', 'cell-player', entry.nicknameTag || 'Agente'));
        tr.appendChild(el(doc, 'td', 'cell-score', `${formatScore(entry.score)} pts`));
        tr.appendChild(el(doc, 'td', 'cell-time', formatDurationMs(entry.durationMs)));
        tr.appendChild(el(doc, 'td', 'cell-platform hide-xs', formatPlatformLabel(entry.platform)));
        tableBody.appendChild(tr);
      });
    }

    function renderHeaderMeta(data) {
      const season = data && data.season ? data.season : null;
      const total = data && Number.isFinite(Number(data.totalPlayers))
        ? Number(data.totalPlayers)
        : allEntries.length;

      if (seasonTitleEl) {
        seasonTitleEl.textContent = season && season.title
          ? season.title
          : `Temporada: ${activeSeasonId}`;
      }
      if (seasonStatusEl) {
        if (!season) {
          seasonStatusEl.textContent = '⚪ Temporada não cadastrada';
          seasonStatusEl.className = 'meta-pill';
        } else if (season.isOpen) {
          seasonStatusEl.textContent = '🟢 Aberta';
          seasonStatusEl.className = 'meta-pill is-open';
        } else {
          seasonStatusEl.textContent = '🔴 Encerrada';
          seasonStatusEl.className = 'meta-pill is-closed';
        }
      }
      if (totalPlayersEl) {
        totalPlayersEl.textContent = `👥 ${total} ${total === 1 ? 'jogador' : 'jogadores'}`;
      }
    }

    async function loadLeaderboard() {
      if (loading) return;
      if (!cfg.supabaseFunctionUrl || !fetchFn) {
        setStatusBanner(statusBannerEl, 'Endpoint do placar não configurado neste ambiente.', 'error');
        return;
      }

      loading = true;
      if (refreshBtn) refreshBtn.disabled = true;
      setStatusBanner(statusBannerEl, 'Carregando classificação ao vivo...', 'info');

      try {
        const url = buildLeaderboardUrl(cfg.supabaseFunctionUrl, activeSeasonId, 100);
        const res = await fetchFn(url, {
          method: 'GET',
          headers: buildApiHeaders(cfg.supabaseAnonKey, '', false),
        });
        const raw = await res.text();
        let data = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch (_) {
          data = { error: raw };
        }

        if (!res.ok) {
          throw new Error(extractAdminError(res.status, data));
        }

        allEntries = Array.isArray(data.entries)
          ? data.entries.map((e, idx) => ({
            rank: Number(e.rank) || (idx + 1),
            nicknameTag: String(e.nicknameTag || 'Agente'),
            score: Number(e.score) || 0,
            durationMs: Number(e.durationMs) || 0,
            platform: e.platform === 'mobile' ? 'mobile' : 'desktop',
            seasonId: e.seasonId || activeSeasonId,
          }))
          : [];

        renderHeaderMeta(data);
        renderPodium(allEntries);
        renderTable();
        setStatusBanner(statusBannerEl, '', 'info');

        if (lastUpdatedEl) {
          lastUpdatedEl.textContent = `Última atualização: ${new Date().toLocaleTimeString('pt-BR')}`;
        }
      } catch (err) {
        setStatusBanner(
          statusBannerEl,
          `Falha ao carregar placar: ${err && err.message ? err.message : 'erro de rede'}`,
          'error'
        );
      } finally {
        loading = false;
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }

    function syncAutoRefresh() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
      if (autoCheck && autoCheck.checked) {
        autoTimer = setInterval(() => {
          loadLeaderboard();
        }, AUTO_REFRESH_MS);
      }
    }

    function applySeason() {
      if (!seasonInput) return;
      const candidate = seasonInput.value.trim();
      if (!isValidSeasonId(candidate)) {
        setStatusBanner(statusBannerEl, 'season_id inválido. Use apenas letras, números, "_" ou "-".', 'error');
        return;
      }
      activeSeasonId = candidate;
      loadLeaderboard();
    }

    if (searchInput) searchInput.addEventListener('input', renderTable);
    if (refreshBtn) refreshBtn.addEventListener('click', loadLeaderboard);
    if (applySeasonBtn) applySeasonBtn.addEventListener('click', applySeason);
    if (seasonInput) {
      seasonInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          applySeason();
        }
      });
    }
    if (autoCheck) autoCheck.addEventListener('change', syncAutoRefresh);

    syncAutoRefresh();
    loadLeaderboard();

    return {
      reload: loadLeaderboard,
      destroy: () => {
        if (autoTimer) clearInterval(autoTimer);
      },
    };
  }

  /* ==================== CONTROLADOR: VALIDADOR DO ORGANIZADOR ==================== */
  function initValidatorPage(options = {}) {
    const doc = options.document || root.document;
    if (!doc) return null;

    const fetchFn = options.fetch || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
    const cfg = getLeaderboardConfig(options.config);

    let activeAdminKey = '';
    let activeSeasonId = readSeasonFromQuery(cfg.seasonId);
    let currentExportData = null;
    let pendingSeasonAction = null;
    let pendingInvalidateRunId = '';

    const authCard = doc.getElementById('auth-card');
    const authForm = doc.getElementById('auth-form');
    const authSeasonInput = doc.getElementById('admin-season-input');
    const authKeyInput = doc.getElementById('admin-key-input');
    const toggleKeyBtn = doc.getElementById('btn-toggle-key');
    const rememberSessionChk = doc.getElementById('chk-remember-session');
    const authLoginBtn = doc.getElementById('btn-admin-login');
    const authErrorEl = doc.getElementById('auth-error');

    const workspaceEl = doc.getElementById('admin-workspace');
    const workspaceMetaEl = doc.getElementById('admin-session-meta');
    const workspaceBannerEl = doc.getElementById('admin-status-banner');
    const reloadBtn = doc.getElementById('btn-admin-reload');
    const downloadCsvBtn = doc.getElementById('btn-download-csv');
    const lockBtn = doc.getElementById('btn-lock-session');

    const claimInput = doc.getElementById('claim-search-input');
    const claimValidateBtn = doc.getElementById('btn-claim-validate');
    const claimClearBtn = doc.getElementById('btn-claim-clear');
    const validatorResultEl = doc.getElementById('validator-result');

    const winnersGrid = doc.getElementById('admin-winners-grid');
    const winnersEmptyEl = doc.getElementById('admin-winners-empty');
    const tableBody = doc.getElementById('admin-table-body');
    const tableEmptyEl = doc.getElementById('admin-table-empty');

    const btnCloseSeason = doc.getElementById('btn-season-close');
    const btnOpenSeason = doc.getElementById('btn-season-open');
    const seasonConfirmBox = doc.getElementById('season-confirm-box');
    const seasonConfirmText = doc.getElementById('season-confirm-text');
    const btnSeasonConfirm = doc.getElementById('btn-season-confirm');
    const btnSeasonCancel = doc.getElementById('btn-season-cancel');

    const invalidateRunInput = doc.getElementById('invalidate-run-id');
    const refundAttemptChk = doc.getElementById('chk-refund-attempt');
    const btnPrepareInvalidate = doc.getElementById('btn-prepare-invalidate');
    const invalidateConfirmBox = doc.getElementById('invalidate-confirm-box');
    const invalidateConfirmText = doc.getElementById('invalidate-confirm-text');
    const btnInvalidateConfirm = doc.getElementById('btn-invalidate-confirm');
    const btnInvalidateCancel = doc.getElementById('btn-invalidate-cancel');
    const manageResultBanner = doc.getElementById('manage-result-banner');

    if (authSeasonInput) authSeasonInput.value = activeSeasonId;

    function getSessionStorageSafe() {
      try {
        return root.sessionStorage || null;
      } catch (_) {
        return null;
      }
    }

    function clearStoredSessionKey() {
      const ss = getSessionStorageSafe();
      if (!ss) return;
      try {
        ss.removeItem(SESSION_KEY_STORAGE);
        ss.removeItem(SESSION_SEASON_STORAGE);
      } catch (_) {
        // ignore
      }
    }

    function persistSessionKeyIfChecked() {
      const ss = getSessionStorageSafe();
      if (!ss) return;
      try {
        if (rememberSessionChk && rememberSessionChk.checked && activeAdminKey) {
          ss.setItem(SESSION_KEY_STORAGE, activeAdminKey);
          ss.setItem(SESSION_SEASON_STORAGE, activeSeasonId);
        } else {
          clearStoredSessionKey();
        }
      } catch (_) {
        // ignore
      }
    }

    function lockSession(message = '') {
      activeAdminKey = '';
      currentExportData = null;
      pendingSeasonAction = null;
      pendingInvalidateRunId = '';
      clearStoredSessionKey();

      if (authKeyInput) {
        authKeyInput.value = '';
        authKeyInput.type = 'password';
      }
      if (toggleKeyBtn) toggleKeyBtn.textContent = '👁️ Mostrar';
      if (rememberSessionChk) rememberSessionChk.checked = false;
      if (claimInput) claimInput.value = '';
      if (invalidateRunInput) invalidateRunInput.value = '';
      if (validatorResultEl) {
        validatorResultEl.replaceChildren();
        validatorResultEl.className = 'validator-result-card hidden';
      }
      if (winnersGrid) winnersGrid.replaceChildren();
      if (tableBody) tableBody.replaceChildren();
      if (seasonConfirmBox) seasonConfirmBox.classList.add('hidden');
      if (invalidateConfirmBox) invalidateConfirmBox.classList.add('hidden');
      setStatusBanner(manageResultBanner, '', 'info');
      setStatusBanner(workspaceBannerEl, '', 'info');

      if (workspaceEl) workspaceEl.classList.add('hidden');
      if (authCard) authCard.classList.remove('hidden');
      setStatusBanner(authErrorEl, message, message ? 'error' : 'info');
      if (authKeyInput) authKeyInput.focus();
    }

    function createDetailItem(label, value, isMono = false, extraNode = null) {
      const box = el(doc, 'div', 'detail-item');
      box.appendChild(el(doc, 'span', 'detail-label', label));
      const valNode = el(doc, 'span', isMono ? 'detail-value mono' : 'detail-value', value);
      box.appendChild(valNode);
      if (extraNode) box.appendChild(extraNode);
      return box;
    }

    function renderValidEntryCard(entry) {
      if (!validatorResultEl || !entry) return;
      const rank = Number(entry.rank) || 0;
      const isTop1 = rank === 1;
      validatorResultEl.replaceChildren();
      validatorResultEl.className = `validator-result-card is-valid${isTop1 ? ' is-top1' : ''}`;

      let podiumNote = '';
      if (rank === 1) podiumNote = ' · 🥇 LÍDER TOP 1';
      else if (rank === 2) podiumNote = ' · 🥈 TOP 2';
      else if (rank === 3) podiumNote = ' · 🥉 TOP 3';

      const badge = el(
        doc,
        'div',
        'validator-badge',
        `✅ COMPROVANTE VÁLIDO — POSIÇÃO #${rank}${podiumNote}`
      );
      validatorResultEl.appendChild(badge);

      const grid = el(doc, 'div', 'detail-grid');
      grid.appendChild(createDetailItem('Jogador (#TAG)', entry.nickname_tag || 'Agente'));

      const copyCodeBtn = el(doc, 'button', 'copy-btn', '📋 Copiar código');
      copyCodeBtn.type = 'button';
      copyCodeBtn.addEventListener('click', () => copyTextWithFeedback(doc, entry.claim_code || '', copyCodeBtn));
      grid.appendChild(createDetailItem('Código Comprovante', entry.claim_code || '—', true, copyCodeBtn));

      grid.appendChild(createDetailItem('Pontuação (best_score)', `${formatScore(entry.best_score)} pts`));
      grid.appendChild(createDetailItem('Tempo (best_duration_ms)', formatDurationMs(entry.best_duration_ms)));
      grid.appendChild(createDetailItem('Tentativas usadas', String(entry.attempts_used ?? '—')));
      grid.appendChild(createDetailItem('Plataforma', formatPlatformLabel(entry.platform)));
      grid.appendChild(createDetailItem('Concluída em', formatDateTimePtBr(entry.best_finished_at)));

      const runActions = el(doc, 'div', 'btn-row');
      const copyRunBtn = el(doc, 'button', 'copy-btn', '📋 Copiar run_id');
      copyRunBtn.type = 'button';
      copyRunBtn.addEventListener('click', () => copyTextWithFeedback(doc, entry.best_run_id || '', copyRunBtn));
      runActions.appendChild(copyRunBtn);

      if (entry.best_run_id) {
        const fillInvalidBtn = el(doc, 'button', 'copy-btn', '⚠️ Selecionar p/ Invalidar');
        fillInvalidBtn.type = 'button';
        fillInvalidBtn.addEventListener('click', () => {
          if (invalidateRunInput) invalidateRunInput.value = entry.best_run_id;
          const detailsEl = doc.getElementById('admin-manage-details');
          if (detailsEl) detailsEl.open = true;
          if (invalidateRunInput) invalidateRunInput.focus();
        });
        runActions.appendChild(fillInvalidBtn);
      }

      grid.appendChild(createDetailItem('best_run_id', entry.best_run_id || '—', true, runActions));
      validatorResultEl.appendChild(grid);
    }

    function renderClaimSearchResult() {
      if (!validatorResultEl) return;
      const entries = (currentExportData && Array.isArray(currentExportData.entries))
        ? currentExportData.entries
        : [];
      const query = claimInput ? claimInput.value : '';

      if (!query.trim()) {
        validatorResultEl.replaceChildren();
        validatorResultEl.className = 'validator-result-card hidden';
        return;
      }

      const result = searchValidatorEntries(entries, query);

      if (result.exactEntry) {
        renderValidEntryCard(result.exactEntry);
        return;
      }

      if (result.matches.length > 1) {
        validatorResultEl.replaceChildren();
        validatorResultEl.className = 'validator-result-card';
        validatorResultEl.appendChild(
          el(doc, 'div', 'validator-badge', `🔎 ${result.matches.length} JOGADORES ENCONTRADOS PARA "${result.query}"`)
        );
        const list = el(doc, 'div', 'match-list');
        result.matches.forEach((m) => {
          const btn = el(doc, 'button', 'match-row-btn');
          btn.type = 'button';
          btn.appendChild(el(doc, 'strong', '', `${rankMedalLabel(m.rank)} ${m.nickname_tag || 'Agente'}`));
          btn.appendChild(el(doc, 'span', 'code-chip', m.claim_code || '—'));
          btn.appendChild(el(doc, 'span', '', `${formatScore(m.best_score)} pts · ${formatDurationMs(m.best_duration_ms)}`));
          btn.addEventListener('click', () => {
            if (claimInput && m.claim_code) claimInput.value = m.claim_code;
            renderValidEntryCard(m);
          });
          list.appendChild(btn);
        });
        validatorResultEl.appendChild(list);
        return;
      }

      validatorResultEl.replaceChildren();
      validatorResultEl.className = 'validator-result-card is-invalid';
      validatorResultEl.appendChild(
        el(doc, 'div', 'validator-badge', '❌ CÓDIGO NÃO ENCONTRADO NESTA TEMPORADA')
      );
      const hint = looksLikeClaimCode(query) || /^[a-zA-Z0-9]{4}$/.test(query.trim())
        ? `Código consultado: ${result.normalizedCode} (temporada "${activeSeasonId}").`
        : `Nenhum comprovante ou jogador encontrado para "${query.trim()}" na temporada "${activeSeasonId}".`;
      validatorResultEl.appendChild(el(doc, 'p', 'hero-sub', hint));
    }

    function renderWinners(winners) {
      if (!winnersGrid) return;
      winnersGrid.replaceChildren();
      if (!Array.isArray(winners) || winners.length === 0) {
        if (winnersEmptyEl) winnersEmptyEl.classList.remove('hidden');
        return;
      }
      if (winnersEmptyEl) winnersEmptyEl.classList.add('hidden');

      winners.slice(0, 3).forEach((w, idx) => {
        const rank = Number(w.rank) || (idx + 1);
        const card = el(doc, 'article', `podium-card rank-${rank}`);
        card.appendChild(el(doc, 'div', 'podium-rank', rankMedalLabel(rank)));
        card.appendChild(el(doc, 'div', 'podium-name', w.nickname_tag || 'Agente'));

        const metrics = el(doc, 'div', 'podium-metrics');
        metrics.appendChild(el(doc, 'span', 'podium-score', `${formatScore(w.best_score)} pts`));
        metrics.appendChild(el(doc, 'span', 'podium-time', formatDurationMs(w.best_duration_ms)));
        card.appendChild(metrics);

        const foot = el(doc, 'div', 'podium-foot');
        const chip = el(doc, 'span', 'code-chip', w.claim_code || '—');
        const copyBtn = el(doc, 'button', 'copy-btn', '📋 Copiar');
        copyBtn.type = 'button';
        copyBtn.addEventListener('click', () => copyTextWithFeedback(doc, w.claim_code || '', copyBtn));
        foot.appendChild(chip);
        foot.appendChild(copyBtn);
        card.appendChild(foot);

        winnersGrid.appendChild(card);
      });
    }

    function renderOfficialTable(entries) {
      if (!tableBody) return;
      tableBody.replaceChildren();

      if (!Array.isArray(entries) || entries.length === 0) {
        if (tableEmptyEl) tableEmptyEl.classList.remove('hidden');
        return;
      }
      if (tableEmptyEl) tableEmptyEl.classList.add('hidden');

      entries.forEach((entry, idx) => {
        const rank = Number(entry.rank) || (idx + 1);
        const tr = doc.createElement('tr');
        if (rank <= 3) tr.className = `row-rank-${rank}`;

        tr.appendChild(el(doc, 'td', 'cell-pos', rankMedalLabel(rank)));
        tr.appendChild(el(doc, 'td', 'cell-player', entry.nickname_tag || 'Agente'));

        const codeTd = doc.createElement('td');
        const codeCell = el(doc, 'div', 'code-cell-inline');
        const codeWrap = el(doc, 'span', 'code-chip', entry.claim_code || '—');
        const copyCodeBtn = el(doc, 'button', 'copy-btn', '📋');
        copyCodeBtn.type = 'button';
        copyCodeBtn.title = 'Copiar código comprovante';
        copyCodeBtn.setAttribute('aria-label', `Copiar código ${entry.claim_code || ''}`);
        copyCodeBtn.addEventListener('click', () => copyTextWithFeedback(doc, entry.claim_code || '', copyCodeBtn));
        codeCell.appendChild(codeWrap);
        codeCell.appendChild(copyCodeBtn);
        codeTd.appendChild(codeCell);
        tr.appendChild(codeTd);

        tr.appendChild(el(doc, 'td', 'cell-score', `${formatScore(entry.best_score)} pts`));
        tr.appendChild(el(doc, 'td', 'cell-time hide-sm', formatDurationMs(entry.best_duration_ms)));
        tr.appendChild(el(doc, 'td', 'hide-sm', String(entry.attempts_used ?? '—')));
        tr.appendChild(el(doc, 'td', 'cell-platform hide-sm', formatPlatformLabel(entry.platform)));

        const actionTd = doc.createElement('td');
        const validateBtn = el(doc, 'button', 'copy-btn', '🔍 Validar');
        validateBtn.type = 'button';
        validateBtn.addEventListener('click', () => {
          if (claimInput) claimInput.value = entry.claim_code || '';
          renderValidEntryCard({ ...entry, rank });
          if (validatorResultEl && typeof validatorResultEl.scrollIntoView === 'function') {
            validatorResultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
        actionTd.appendChild(validateBtn);
        tr.appendChild(actionTd);

        tableBody.appendChild(tr);
      });
    }

    async function fetchAdminExportJson(seasonId, adminKey) {
      if (!cfg.supabaseFunctionUrl || !fetchFn) {
        throw new Error('Endpoint administrativo não configurado.');
      }
      const url = buildAdminExportUrl(cfg.supabaseFunctionUrl, seasonId, 'json');
      const res = await fetchFn(url, {
        method: 'GET',
        headers: buildApiHeaders(cfg.supabaseAnonKey, adminKey, false),
      });
      const raw = await res.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch (_) {
        data = { error: raw };
      }
      if (!res.ok) {
        const err = new Error(extractAdminError(res.status, data));
        err.status = res.status;
        throw err;
      }
      return data;
    }

    async function loadAndShowWorkspace(adminKey, seasonId) {
      const safeSeason = sanitizeSeasonId(seasonId, 'default');
      const data = await fetchAdminExportJson(safeSeason, adminKey);

      activeAdminKey = adminKey;
      activeSeasonId = data.seasonId || safeSeason;
      currentExportData = data;
      persistSessionKeyIfChecked();

      if (authCard) authCard.classList.add('hidden');
      if (workspaceEl) workspaceEl.classList.remove('hidden');
      setStatusBanner(authErrorEl, '', 'info');

      const entries = Array.isArray(data.entries) ? data.entries : [];
      const winners = Array.isArray(data.winners) ? data.winners : entries.slice(0, 3);

      if (workspaceMetaEl) {
        workspaceMetaEl.textContent =
          `Temporada: ${activeSeasonId} · ${entries.length} registro(s) · Exportado em ${formatDateTimePtBr(data.exportedAt)}`;
      }

      renderWinners(winners);
      renderOfficialTable(entries);
      renderClaimSearchResult();
      setStatusBanner(workspaceBannerEl, '', 'info');
    }

    async function handleAuthSubmit(ev) {
      if (ev) ev.preventDefault();
      const seasonCandidate = authSeasonInput ? authSeasonInput.value.trim() : activeSeasonId;
      if (!isValidSeasonId(seasonCandidate)) {
        setStatusBanner(authErrorEl, 'season_id inválido. Use apenas letras, números, "_" ou "-".', 'error');
        return;
      }
      const keyCandidate = authKeyInput ? authKeyInput.value.trim() : '';
      if (!keyCandidate) {
        setStatusBanner(authErrorEl, 'Informe a ARCADE_ADMIN_KEY para autenticar.', 'error');
        return;
      }

      if (authLoginBtn) authLoginBtn.disabled = true;
      setStatusBanner(authErrorEl, 'Validando credencial administrativa...', 'info');

      try {
        await loadAndShowWorkspace(keyCandidate, seasonCandidate);
      } catch (err) {
        if (err && err.status === 401) {
          clearStoredSessionKey();
        }
        setStatusBanner(
          authErrorEl,
          err && err.message ? err.message : 'Falha na autenticação.',
          'error'
        );
      } finally {
        if (authLoginBtn) authLoginBtn.disabled = false;
      }
    }

    async function handleDownloadCsv() {
      if (!activeAdminKey || !cfg.supabaseFunctionUrl || !fetchFn) return;
      if (downloadCsvBtn) downloadCsvBtn.disabled = true;
      setStatusBanner(workspaceBannerEl, 'Gerando download do CSV oficial...', 'info');

      try {
        const url = buildAdminExportUrl(cfg.supabaseFunctionUrl, activeSeasonId, 'csv');
        const res = await fetchFn(url, {
          method: 'GET',
          headers: buildApiHeaders(cfg.supabaseAnonKey, activeAdminKey, false),
        });

        if (!res.ok) {
          const raw = await res.text();
          let data = {};
          try {
            data = raw ? JSON.parse(raw) : {};
          } catch (_) {
            data = { error: raw };
          }
          if (res.status === 401) {
            lockSession(extractAdminError(401, data));
            return;
          }
          throw new Error(extractAdminError(res.status, data));
        }

        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        try {
          const link = doc.createElement('a');
          link.href = objectUrl;
          link.download = `arcade-export-${activeSeasonId}.csv`;
          link.style.display = 'none';
          doc.body.appendChild(link);
          link.click();
          doc.body.removeChild(link);
        } finally {
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        }
        setStatusBanner(workspaceBannerEl, `CSV "arcade-export-${activeSeasonId}.csv" baixado com sucesso.`, 'success');
      } catch (err) {
        setStatusBanner(
          workspaceBannerEl,
          `Falha ao baixar CSV: ${err && err.message ? err.message : 'erro de rede'}`,
          'error'
        );
      } finally {
        if (downloadCsvBtn) downloadCsvBtn.disabled = false;
      }
    }

    async function postAdminSeason(payload) {
      if (!activeAdminKey || !cfg.supabaseFunctionUrl || !fetchFn) {
        throw new Error('Sessão administrativa inativa.');
      }
      const url = buildAdminSeasonUrl(cfg.supabaseFunctionUrl);
      const res = await fetchFn(url, {
        method: 'POST',
        headers: buildApiHeaders(cfg.supabaseAnonKey, activeAdminKey, true),
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch (_) {
        data = { error: raw };
      }
      if (!res.ok) {
        if (res.status === 401) {
          lockSession(extractAdminError(401, data));
        }
        throw new Error(extractAdminError(res.status, data));
      }
      return data;
    }

    function openSeasonConfirm(action) {
      pendingSeasonAction = action;
      if (seasonConfirmText) {
        seasonConfirmText.textContent = action === 'close'
          ? `Confirma ENCERRAR a temporada "${activeSeasonId}"? Novos envios oficiais serão bloqueados.`
          : `Confirma REABRIR a temporada "${activeSeasonId}"?`;
      }
      if (seasonConfirmBox) seasonConfirmBox.classList.remove('hidden');
    }

    async function executeSeasonAction() {
      if (!pendingSeasonAction) return;
      const action = pendingSeasonAction;
      if (btnSeasonConfirm) btnSeasonConfirm.disabled = true;
      setStatusBanner(manageResultBanner, 'Aplicando alteração da temporada...', 'info');
      try {
        const res = await postAdminSeason({ action, season_id: activeSeasonId });
        if (seasonConfirmBox) seasonConfirmBox.classList.add('hidden');
        pendingSeasonAction = null;
        const openState = res && res.season && res.season.isOpen ? 'ABERTA' : 'ENCERRADA';
        setStatusBanner(manageResultBanner, `Temporada "${activeSeasonId}" atualizada: ${openState}.`, 'success');
        await loadAndShowWorkspace(activeAdminKey, activeSeasonId);
      } catch (err) {
        setStatusBanner(manageResultBanner, err && err.message ? err.message : 'Erro ao alterar temporada.', 'error');
      } finally {
        if (btnSeasonConfirm) btnSeasonConfirm.disabled = false;
      }
    }

    function prepareInvalidateRun() {
      const runId = invalidateRunInput ? invalidateRunInput.value.trim() : '';
      if (!isValidUuid(runId)) {
        setStatusBanner(manageResultBanner, 'Informe um run_id UUID válido para invalidar.', 'error');
        return;
      }
      pendingInvalidateRunId = runId;
      const refund = !!(refundAttemptChk && refundAttemptChk.checked);
      if (invalidateConfirmText) {
        invalidateConfirmText.textContent =
          `Confirmar invalidação permanente da run ${runId}`
          + (refund ? ' (com devolução de 1 tentativa)' : ' (sem devolver tentativa)')
          + '?';
      }
      if (invalidateConfirmBox) invalidateConfirmBox.classList.remove('hidden');
      setStatusBanner(manageResultBanner, '', 'info');
    }

    async function executeInvalidateRun() {
      if (!pendingInvalidateRunId) return;
      const runId = pendingInvalidateRunId;
      const refund = !!(refundAttemptChk && refundAttemptChk.checked);
      if (btnInvalidateConfirm) btnInvalidateConfirm.disabled = true;
      setStatusBanner(manageResultBanner, 'Invalidando run e recalculando pódio...', 'info');

      try {
        const res = await postAdminSeason({
          action: 'invalidate_run',
          run_id: runId,
          refund_attempt: refund,
        });
        if (invalidateConfirmBox) invalidateConfirmBox.classList.add('hidden');
        pendingInvalidateRunId = '';
        if (invalidateRunInput) invalidateRunInput.value = '';
        const newScore = res && res.new_best_score !== null && res.new_best_score !== undefined
          ? `${formatScore(res.new_best_score)} pts`
          : 'sem pontuação válida restante';
        setStatusBanner(
          manageResultBanner,
          `Run ${res.invalidated_run_id || runId} invalidada. Nova melhor marca: ${newScore}.`,
          'success'
        );
        await loadAndShowWorkspace(activeAdminKey, activeSeasonId);
      } catch (err) {
        setStatusBanner(manageResultBanner, err && err.message ? err.message : 'Erro ao invalidar run.', 'error');
      } finally {
        if (btnInvalidateConfirm) btnInvalidateConfirm.disabled = false;
      }
    }

    if (toggleKeyBtn && authKeyInput) {
      toggleKeyBtn.addEventListener('click', () => {
        const showing = authKeyInput.type === 'text';
        authKeyInput.type = showing ? 'password' : 'text';
        toggleKeyBtn.textContent = showing ? '👁️ Mostrar' : '🙈 Ocultar';
      });
    }

    if (authForm) authForm.addEventListener('submit', handleAuthSubmit);
    if (reloadBtn) {
      reloadBtn.addEventListener('click', async () => {
        if (!activeAdminKey) return;
        reloadBtn.disabled = true;
        try {
          await loadAndShowWorkspace(activeAdminKey, activeSeasonId);
          setStatusBanner(workspaceBannerEl, 'Dados recarregados do servidor.', 'success');
        } catch (err) {
          if (err && err.status === 401) {
            lockSession(err.message);
          } else {
            setStatusBanner(workspaceBannerEl, err && err.message ? err.message : 'Falha ao recarregar.', 'error');
          }
        } finally {
          reloadBtn.disabled = false;
        }
      });
    }
    if (downloadCsvBtn) downloadCsvBtn.addEventListener('click', handleDownloadCsv);
    if (lockBtn) lockBtn.addEventListener('click', () => lockSession('Sessão bloqueada e chave removida da memória.'));

    if (claimInput) {
      claimInput.addEventListener('input', renderClaimSearchResult);
      claimInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          renderClaimSearchResult();
        }
      });
    }
    if (claimValidateBtn) claimValidateBtn.addEventListener('click', renderClaimSearchResult);
    if (claimClearBtn) {
      claimClearBtn.addEventListener('click', () => {
        if (claimInput) {
          claimInput.value = '';
          claimInput.focus();
        }
        renderClaimSearchResult();
      });
    }

    if (btnCloseSeason) btnCloseSeason.addEventListener('click', () => openSeasonConfirm('close'));
    if (btnOpenSeason) btnOpenSeason.addEventListener('click', () => openSeasonConfirm('open'));
    if (btnSeasonConfirm) btnSeasonConfirm.addEventListener('click', executeSeasonAction);
    if (btnSeasonCancel) {
      btnSeasonCancel.addEventListener('click', () => {
        pendingSeasonAction = null;
        if (seasonConfirmBox) seasonConfirmBox.classList.add('hidden');
      });
    }

    if (btnPrepareInvalidate) btnPrepareInvalidate.addEventListener('click', prepareInvalidateRun);
    if (btnInvalidateConfirm) btnInvalidateConfirm.addEventListener('click', executeInvalidateRun);
    if (btnInvalidateCancel) {
      btnInvalidateCancel.addEventListener('click', () => {
        pendingInvalidateRunId = '';
        if (invalidateConfirmBox) invalidateConfirmBox.classList.add('hidden');
      });
    }

    // Restaura chave apenas se já salva voluntariamente nesta aba (sessionStorage)
    const ss = getSessionStorageSafe();
    if (ss) {
      try {
        const savedKey = ss.getItem(SESSION_KEY_STORAGE);
        const savedSeason = ss.getItem(SESSION_SEASON_STORAGE);
        if (savedKey) {
          if (authKeyInput) authKeyInput.value = savedKey;
          if (authSeasonInput && savedSeason && isValidSeasonId(savedSeason)) {
            authSeasonInput.value = savedSeason;
          }
          if (rememberSessionChk) rememberSessionChk.checked = true;
          loadAndShowWorkspace(savedKey, (savedSeason && isValidSeasonId(savedSeason)) ? savedSeason : activeSeasonId)
            .catch((err) => {
              if (err && err.status === 401) clearStoredSessionKey();
              setStatusBanner(authErrorEl, err && err.message ? err.message : 'Sessão expirada.', 'error');
            });
        }
      } catch (_) {
        // ignore
      }
    }

    return {
      lockSession,
    };
  }

  /* ==================== AUTO-BOOT NO BROWSER ==================== */
  if (root.document && typeof root.document.addEventListener === 'function') {
    const boot = () => {
      const page = root.document.body && root.document.body.dataset
        ? root.document.body.dataset.oetrPage
        : '';
      if (page === 'ranking') initRankingPage();
      else if (page === 'validar') initValidatorPage();
    };
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  return {
    SEASON_ID_REGEX,
    UUID_REGEX,
    normalizeClaimCode,
    looksLikeClaimCode,
    findByClaimCode,
    searchValidatorEntries,
    filterRankingEntries,
    formatDurationMs,
    formatDateTimePtBr,
    formatScore,
    formatPlatformLabel,
    sanitizeSeasonId,
    isValidSeasonId,
    isValidUuid,
    buildLeaderboardUrl,
    buildAdminExportUrl,
    buildAdminSeasonUrl,
    buildApiHeaders,
    extractAdminError,
    initRankingPage,
    initValidatorPage,
  };
});
