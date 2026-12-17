/**
 * ============================================================================
 * MAPAS E TILESETS 16-BIT DE SALVADOR (TEXTURAS, SOMBRAS, COQUEIROS E LUZ)
 * ============================================================================
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Maps = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const W = 800;
  const H = 450;

  // ==================== CACHE OFFSCREEN PARA CAMADAS ESTÁTICAS ====================
  const staticLayerCache = new Map();
  const MAX_STATIC_CACHE_ENTRIES = 6;

  function isMobileViewportProfile() {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      return true;
    }
    return window.innerWidth <= 540;
  }

  function resolveCacheScale(ctx) {
    if (isMobileViewportProfile()) return 1;
    let raw = 1;
    if (ctx && typeof ctx.getTransform === 'function') {
      const m = ctx.getTransform();
      raw = Math.max(Math.abs(m.a || 1), Math.abs(m.d || 1));
    }
    const clamped = Math.min(2, Math.max(1, raw));
    return Math.round(clamped * 1000) / 1000;
  }

  function getReadyStampSafe() {
    const oetrRoot = (typeof window !== 'undefined' ? window : globalThis).OETR;
    const Sprites = oetrRoot && oetrRoot.Sprites;
    if (Sprites && typeof Sprites.getAssetReadyStamp === 'function') {
      return Sprites.getAssetReadyStamp();
    }
    return 0;
  }

  function getStaticLayerCanvas(cacheId, cacheKey, scale, drawStaticFn) {
    if (typeof document === 'undefined') return null;
    const existing = staticLayerCache.get(cacheId);
    if (existing && existing.key === cacheKey) {
      return existing.canvas;
    }
    const c = (existing && existing.canvas) ? existing.canvas : document.createElement('canvas');
    const targetW = Math.max(1, Math.round(W * scale));
    const targetH = Math.max(1, Math.round(H * scale));
    if (c.width !== targetW) c.width = targetW;
    if (c.height !== targetH) c.height = targetH;
    const offCtx = c.getContext('2d');
    if (!offCtx) return null;
    offCtx.setTransform(scale, 0, 0, scale, 0, 0);
    offCtx.imageSmoothingEnabled = false;
    offCtx.clearRect(0, 0, W, H);
    drawStaticFn(offCtx);

    if (staticLayerCache.has(cacheId)) staticLayerCache.delete(cacheId);
    staticLayerCache.set(cacheId, { key: cacheKey, canvas: c });
    if (staticLayerCache.size > MAX_STATIC_CACHE_ENTRIES) {
      const oldestKey = staticLayerCache.keys().next().value;
      if (oldestKey !== cacheId) staticLayerCache.delete(oldestKey);
    }
    return c;
  }

  function drawCachedStaticLayer(ctx, cacheId, cacheKey, drawStaticFn, opts = {}) {
    if (typeof document === 'undefined') {
      drawStaticFn(ctx);
      return;
    }
    const scale = resolveCacheScale(ctx);
    const fullKey = `${cacheKey}|s=${scale}|r=${getReadyStampSafe()}`;
    const layer = getStaticLayerCanvas(cacheId, fullKey, scale, drawStaticFn);
    if (!layer) {
      drawStaticFn(ctx);
      return;
    }
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevQuality = ctx.imageSmoothingQuality;
    if (opts.smoothBlit) {
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'low';
    } else {
      ctx.imageSmoothingEnabled = scale > 1.05;
      if (ctx.imageSmoothingEnabled && 'imageSmoothingQuality' in ctx) {
        ctx.imageSmoothingQuality = 'low';
      }
    }
    ctx.drawImage(layer, 0, 0, W, H);
    ctx.imageSmoothingEnabled = prevSmooth;
    if (prevQuality !== undefined && 'imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = prevQuality;
    }
  }

  function clearStaticCache() {
    staticLayerCache.clear();
  }

  // ==================== TEXTURAS OFICIAIS 64x64 + FALLBACK PROCEDURAL ====================
  const patternImgs = {};
  const fallbackPatterns = {};
  const TILE_BG_KEYS = {
    sidewalk: 'tile_sidewalk',
    asphalt: 'tile_asphalt',
    grass: 'tile_grass',
    wood: 'tile_office',
    office: 'tile_office',
  };

  function getPattern(name, ctx) {
    if (patternImgs[name]) return patternImgs[name];
    const Sprites = window.OETR && window.OETR.Sprites;
    if (Sprites && Sprites.loadAll) Sprites.loadAll();

    const bgKey = TILE_BG_KEYS[name];
    if (bgKey && Sprites && Sprites.getBgImage) {
      const img = Sprites.getBgImage(bgKey);
      if (img) {
        patternImgs[name] = ctx.createPattern(img, 'repeat');
        return patternImgs[name];
      }
    }

    if (fallbackPatterns[name]) return fallbackPatterns[name];
    const c = document.createElement('canvas');
    const p = c.getContext('2d');

    if (name === 'wood') {
      c.width = 48; c.height = 32;
      p.fillStyle = '#dec9a6'; p.fillRect(0, 0, 48, 32);
      // Tábuas com variação quente + veios sutis
      p.fillStyle = '#d3ba92'; p.fillRect(0, 0, 48, 15);
      p.fillStyle = '#e5d4b7'; p.fillRect(0, 16, 48, 15);
      p.fillStyle = '#b99c72';
      p.fillRect(0, 15, 48, 1); p.fillRect(0, 31, 48, 1);
      p.fillRect(24, 0, 1, 15); p.fillRect(8, 16, 1, 15);
      p.fillStyle = 'rgba(120, 82, 36, 0.08)';
      p.fillRect(4, 5, 16, 2); p.fillRect(28, 10, 14, 2);
      p.fillRect(14, 22, 22, 2);
    } else if (name === 'tile') {
      // Piso porcelanato executivo (sem efeito xadrez)
      c.width = 48; c.height = 48;
      p.fillStyle = '#e2e8f0'; p.fillRect(0, 0, 48, 48);
      p.fillStyle = '#e7edf4'; p.fillRect(1, 1, 22, 22); p.fillRect(25, 25, 22, 22);
      p.fillStyle = '#dde5ee'; p.fillRect(25, 1, 22, 22); p.fillRect(1, 25, 22, 22);
      // Veio sutil de mármore + brilho chanfrado
      p.fillStyle = 'rgba(255, 255, 255, 0.42)';
      p.fillRect(1, 1, 22, 1); p.fillRect(25, 1, 22, 1);
      p.fillRect(1, 25, 22, 1); p.fillRect(25, 25, 22, 1);
      p.fillStyle = 'rgba(148, 163, 184, 0.22)';
      p.fillRect(5, 8, 9, 1); p.fillRect(12, 10, 7, 1);
      p.fillRect(29, 32, 11, 1); p.fillRect(35, 34, 8, 1);
      p.fillStyle = '#b6c2cf';
      p.fillRect(0, 23, 48, 1); p.fillRect(0, 47, 48, 1);
      p.fillRect(23, 0, 1, 48); p.fillRect(47, 0, 1, 48);
    } else if (name === 'asphalt') {
      // Asfalto urbano granulado 16-bit
      c.width = 48; c.height = 48;
      p.fillStyle = '#2d394b'; p.fillRect(0, 0, 48, 48);
      p.fillStyle = 'rgba(15, 23, 42, 0.14)';
      p.fillRect(0, 10, 48, 6); p.fillRect(0, 32, 48, 5);
      const specks = [
        [3,5,'#3d4c63'],[14,9,'#232d3d'],[24,4,'#475569'],[8,21,'#232d3d'],
        [20,26,'#3d4c63'],[29,15,'#232d3d'],[11,14,'#475569'],[2,29,'#3d4c63'],
        [36,8,'#3f4f66'],[42,22,'#232d3d'],[34,36,'#475569'],[17,40,'#232d3d'],
        [40,42,'#3d4c63'],[6,42,'#475569'],[28,44,'#232d3d']
      ];
      specks.forEach(([x, y, col]) => { p.fillStyle = col; p.fillRect(x, y, 2, 2); });
    } else if (name === 'sidewalk') {
      // Lajotas de concreto de passeio urbano (sem xadrez cinza/branco!)
      c.width = 48; c.height = 48;
      p.fillStyle = '#dce2ea'; p.fillRect(0, 0, 48, 48);
      // Lajotas em fiada desencontrada com variação suave de pedra
      p.fillStyle = '#e3e8ef'; p.fillRect(1, 1, 22, 22);
      p.fillStyle = '#d7dee7'; p.fillRect(25, 1, 22, 22);
      p.fillStyle = '#dadfe8'; p.fillRect(1, 25, 10, 22); p.fillRect(37, 25, 10, 22);
      p.fillStyle = '#e1e6ee'; p.fillRect(13, 25, 22, 22);
      // Chanfro iluminado superior/esquerdo
      p.fillStyle = 'rgba(255, 255, 255, 0.55)';
      p.fillRect(1, 1, 22, 1); p.fillRect(25, 1, 22, 1);
      p.fillRect(1, 25, 10, 1); p.fillRect(13, 25, 22, 1); p.fillRect(37, 25, 10, 1);
      // Rejunte sutil e grânulos naturais
      p.fillStyle = '#b8c3d0';
      p.fillRect(0, 23, 48, 1); p.fillRect(0, 47, 48, 1);
      p.fillRect(23, 0, 1, 24); p.fillRect(47, 0, 1, 24);
      p.fillRect(11, 24, 1, 24); p.fillRect(35, 24, 1, 24);
      p.fillStyle = 'rgba(100, 116, 139, 0.22)';
      p.fillRect(7, 9, 2, 2); p.fillRect(31, 15, 2, 2); p.fillRect(19, 34, 2, 2); p.fillRect(41, 39, 2, 2);
    } else if (name === 'grass') {
      c.width = 48; c.height = 48;
      p.fillStyle = '#4ec267'; p.fillRect(0, 0, 48, 48);
      p.fillStyle = '#3ca955';
      p.fillRect(4, 6, 3, 2); p.fillRect(5, 4, 2, 2);
      p.fillRect(22, 18, 3, 2); p.fillRect(23, 16, 2, 2);
      p.fillRect(12, 32, 3, 2); p.fillRect(36, 10, 3, 2); p.fillRect(37, 8, 2, 2);
      p.fillStyle = '#7de390';
      p.fillRect(14, 8, 2, 2); p.fillRect(28, 6, 2, 2); p.fillRect(6, 24, 2, 2); p.fillRect(34, 34, 2, 2);
      // Florzinhas tropicais miúdas
      p.fillStyle = '#fef08a'; p.fillRect(18, 38, 2, 2);
      p.fillStyle = '#ffffff'; p.fillRect(40, 26, 2, 2);
    } else if (name === 'grass_dark') {
      c.width = 48; c.height = 48;
      p.fillStyle = '#3bb059'; p.fillRect(0, 0, 48, 48);
      p.fillStyle = '#2d8f46';
      p.fillRect(6, 10, 3, 2); p.fillRect(24, 26, 3, 2); p.fillRect(38, 12, 3, 2);
      p.fillStyle = '#62cf7a';
      p.fillRect(16, 6, 2, 2); p.fillRect(8, 36, 2, 2); p.fillRect(32, 38, 2, 2);
    } else if (name === 'calcadao') {
      // Calçadão de pedras portuguesas (estilo Orla de Salvador!)
      c.width = 32; c.height = 16;
      p.fillStyle = '#f1f5f9'; p.fillRect(0, 0, 32, 16);
      p.fillStyle = '#cbd5e1';
      p.fillRect(0, 0, 8, 4); p.fillRect(8, 4, 8, 4);
      p.fillRect(16, 8, 8, 4); p.fillRect(24, 4, 8, 4);
      p.fillStyle = '#94a3b8';
      p.fillRect(0, 15, 32, 1);
    }

    fallbackPatterns[name] = ctx.createPattern(c, 'repeat');
    return fallbackPatterns[name];
  }

  // ==================== ELEMENTOS ARQUITETÔNICOS DE SALVADOR ====================
  function drawPalmTree(ctx, x, y, t, scale = 1) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const Sprites = window.OETR && window.OETR.Sprites;
    if (Sprites && Sprites.getPropImage && Sprites.getPropImage('prop_coqueiro_salvador')) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath(); ctx.ellipse(4, 3, 20 * scale, 7 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(Math.sin(t * 2.1 + x * 0.05) * 0.03);
      Sprites.drawPixelSprite(ctx, 'prop_coqueiro_salvador', 0, 3, 72 * scale, 104 * scale, 0.5, 0.94);
      ctx.restore();
      return;
    }
    ctx.scale(scale, scale);
    const sway = Math.sin(t * 2.2 + x * 0.05) * 3;

    // Sombra no chão
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath(); ctx.ellipse(4, 3, 18, 7, 0, 0, Math.PI * 2); ctx.fill();

    // Tronco curvado em gomos
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(5 + sway * 0.3, -18, 2 + sway, -36);
    ctx.stroke();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Copa de folhas tropicais
    const tx = 2 + sway, ty = -36;
    const fronds = [-2.5, -1.7, -0.8, 0.2, 1.0, 2.2];
    fronds.forEach((ang, i) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang + Math.sin(t * 3 + i) * 0.06);
      ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#22c55e';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(13, -7, 24, 3);
      ctx.quadraticCurveTo(11, 2, 0, 0);
      ctx.fill();
      ctx.restore();
    });
    // Cocos
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.arc(tx - 2, ty + 3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 3, ty + 3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCurb(ctx, x, y, len, vertical = false, shadowDir = 1) {
    if (!vertical) {
      // Sombra projetada no asfalto
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(x, shadowDir > 0 ? y + 7 : y - 4, len, 4);
      // Meio-fio 3D em blocos com rejunte
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x, y, len, 7);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, y, len, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x, y + 6, len, 1.5);
      ctx.fillStyle = 'rgba(71, 85, 105, 0.5)';
      for (let gx = x + 36; gx < x + len; gx += 38) ctx.fillRect(gx, y, 1.5, 7);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fillRect(shadowDir > 0 ? x + 6 : x - 4, y, 4, len);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x, y, 6, len);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, y, 2, len);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 5, y, 1.5, len);
      ctx.fillStyle = 'rgba(71, 85, 105, 0.5)';
      for (let gy = y + 36; gy < y + len; gy += 38) ctx.fillRect(x, gy, 6, 1.5);
    }
  }

  function drawStormDrain(ctx, x, y) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, 28, 10);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 28, 10);
    ctx.fillStyle = '#0f172a';
    for (let sx = x + 4; sx < x + 25; sx += 5) ctx.fillRect(sx, y + 2, 2.5, 6);
  }

  function drawStreetLampStatic(ctx, x, y) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath(); ctx.ellipse(3, 2, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    const Sprites = window.OETR && window.OETR.Sprites;
    if (Sprites && Sprites.drawPixelSprite && Sprites.drawPixelSprite(ctx, 'prop_poste_urbano', 0, 2, 48, 96, 0.5, 0.96)) {
      ctx.restore();
      return;
    }
    // Fallback procedural
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3.5, -6, 7, 7);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-2, -34, 4, 30);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1, -34, 1.5, 28);
    // Braço + luminária
    ctx.fillStyle = '#334155';
    ctx.fillRect(-2, -35, 12, 3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, -33, 6, 3.5);
    ctx.restore();
  }

  function drawStreetLampGlow(ctx, x, y, t) {
    const glow = 0.72 + 0.14 * Math.sin(t * 3 + x);
    const Sprites = window.OETR && window.OETR.Sprites;
    const hasProp = !!(Sprites && Sprites.getPropImage && Sprites.getPropImage('prop_poste_urbano'));
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = `rgba(254, 240, 138, ${glow * 0.22})`;
    ctx.beginPath();
    if (hasProp) ctx.arc(10, -78, 16, 0, Math.PI * 2);
    else ctx.arc(9, -31, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStreetLamp(ctx, x, y, t) {
    drawStreetLampStatic(ctx, x, y);
    drawStreetLampGlow(ctx, x, y, t);
  }

  function drawHydrant(ctx, x, y) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath(); ctx.ellipse(2, 2, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-5, -13, 10, 13);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-4, -12, 8, 11);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(-3, -11, 2, 9);
    // Bocais e tampa amarela
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-7, -9, 2, 4); ctx.fillRect(5, -9, 2, 4);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -13, 5, Math.PI, 0); ctx.fill();
    ctx.fillRect(-1.5, -19, 3, 2);
    ctx.restore();
  }

  function drawBushCluster(ctx, x, y, w = 26) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + 6, w * 0.52, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y, w * 0.28, 0, Math.PI * 2);
    ctx.arc(x + w * 0.52, y - 3, w * 0.34, 0, Math.PI * 2);
    ctx.arc(x + w * 0.78, y + 1, w * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y - 2, w * 0.18, 0, Math.PI * 2);
    ctx.arc(x + w * 0.52, y - 5, w * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(x + w * 0.44, y - 6, 2.5, 2.5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + w * 0.66, y - 2, 2.5, 2.5);
  }

  function drawBahianHouse(ctx, x, y, w, h, wallColor, roofColor, label, awningColor) {
    // Sombra projetada da casa na calçada
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(x + 5, y + h - 3, w + 2, 12);

    // Parede principal + textura sutil e contorno
    ctx.fillStyle = wallColor;
    ctx.fillRect(x, y + 18, w, h - 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x + 2, y + 20, w - 4, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y + 18, w, h - 18);

    // Sombra profunda do beiral sob o telhado
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(x + 1, y + 19, w - 2, 7);

    // Rodapé colonial + degrau da porta
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillRect(x + 2, y + h - 9, w - 4, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 12, y + h - 2, 24, 4);

    // Telhado colonial com inclinação e telhas em arco 16-bit
    ctx.fillStyle = roofColor || '#b45309';
    ctx.beginPath();
    ctx.roundRect(x - 5, y, w + 10, 22, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x - 2, y + 2, w + 4, 3);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 5, y, w + 10, 22, 4);
    ctx.stroke();

    // Textura de telhas em camadas
    ctx.fillStyle = 'rgba(255, 237, 213, 0.26)';
    for (let rx = x; rx < x + w - 4; rx += 11) {
      ctx.fillRect(rx, y + 5, 6, 4);
      ctx.fillRect(rx + 4, y + 13, 6, 4);
    }
    ctx.fillStyle = 'rgba(69, 26, 3, 0.35)';
    for (let rx = x - 2; rx < x + w + 4; rx += 8) {
      ctx.fillRect(rx, y + 19, 4, 2.5);
    }

    // Porta almofadada de madeira com maçaneta
    const doorX = x + 14;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(doorX, y + h - 32, 20, 30);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(doorX + 2, y + h - 30, 16, 28);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(doorX + 4, y + h - 27, 12, 9);
    ctx.fillRect(doorX + 4, y + h - 15, 12, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(doorX + 14, y + h - 16, 3, 3);

    // Janela com veneziana, moldura branca colonial e reflexo
    const winW = Math.max(18, Math.min(34, w - 58));
    const winX = x + w - winW - 14;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(winX - 2, y + 32, winW + 4, 22);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(winX, y + 34, winW, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(winX + 1, y + 35, winW - 2, 12);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(winX + 2, y + 36, winW * 0.42, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(winX + winW / 2 - 1, y + 34, 2, 18);
    ctx.fillRect(winX, y + 43, winW, 1.5);

    // Toldo listrado para comércios ou fachada indicada
    const isShop = awningColor || (label && /MERCADINHO|PADARIA|FARMÁCIA|BOLANDEIRA|COMÉRCIO/i.test(label));
    if (isShop) {
      const awStripe = awningColor || roofColor || '#dc2626';
      const awY = y + 21;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(x + 4, awY + 8, w - 8, 4);
      for (let sx = x + 4, k = 0; sx < x + w - 8; sx += 8, k++) {
        const sw = Math.min(8, x + w - 4 - sx);
        ctx.fillStyle = k % 2 === 0 ? awStripe : '#f8fafc';
        ctx.fillRect(sx, awY, sw, 9);
      }
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 4, awY, w - 8, 9);
    }

    if (label) {
      const boxW = Math.min(w - 10, Math.max(66, label.length * 5.6 + 14));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath(); ctx.roundRect(x + w / 2 - boxW / 2, y + 3, boxW, 14, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, y + 10);
    }
  }

  function drawWindowOcean(ctx, x, y, w, h, t) {
    // Moldura arquitetônica elegante
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);

    // Céu em gradiente tropical de Salvador
    const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.56);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h * 0.56);

    // Sol suave + nuvem passando
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(x + w - 22, y + 12, 7, 0, Math.PI * 2); ctx.fill();
    const cx = x + ((t * 9) % (w + 26)) - 14;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.roundRect(cx, y + 8, 22, 6, 3);
    ctx.roundRect(cx + 5, y + 4, 12, 5, 3);
    ctx.fill();

    // Mar do Rio Vermelho com reflexo solar animado
    const sea = ctx.createLinearGradient(0, y + h * 0.56, 0, y + h);
    sea.addColorStop(0, '#0369a1');
    sea.addColorStop(1, '#0284c7');
    ctx.fillStyle = sea;
    ctx.fillRect(x, y + h * 0.56, w, h * 0.44);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    for (let i = 0; i < 5; i++) {
      const wx = x + ((i * 29 + Math.sin(t * 2.2 + i) * 7) % (w - 14));
      const wy = y + h * 0.64 + (i % 2) * 8;
      ctx.fillRect(wx, wy, 12, 2);
    }

    // Divisória central + peitoril
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + w / 2 - 2, y, 4, h);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 6, y + h + 2, w + 12, 5);
  }

  function drawPlantPot(ctx, px, py) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.beginPath(); ctx.ellipse(px, py + 12, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    const Sprites = window.OETR && window.OETR.Sprites;
    if (Sprites && Sprites.drawPixelSprite && Sprites.drawPixelSprite(ctx, 'boss_planta_escritorio', px, py + 14, 48, 56, 0.5, 0.9)) {
      return;
    }
    ctx.fillStyle = '#9a3412';
    ctx.beginPath(); ctx.roundRect(px - 10, py - 2, 20, 15, 3); ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(px - 12, py - 4, 24, 5);
    // Folhas exuberantes em camadas
    ctx.fillStyle = '#14532d';
    ctx.beginPath(); ctx.arc(px, py - 10, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.arc(px - 6, py - 13, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 6, py - 12, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(px - 2, py - 17, 6.5, 0, Math.PI * 2); ctx.fill();
  }

  // ==================== 1) RIO VERMELHO — SALA DA RAC ====================
  function drawRioVermelhoStatic(ctx, isAlert, isFinal, doorUnlocked) {
    // Piso madeira texturizada + corredor em porcelanato
    ctx.fillStyle = getPattern('wood', ctx);
    ctx.fillRect(0, 82, 595, H - 82);
    ctx.fillStyle = getPattern('tile', ctx);
    ctx.fillRect(595, 82, W - 595, H - 82);

    // Sombra ambiente projetada pela parede superior sobre o piso
    const wallShadow = ctx.createLinearGradient(0, 82, 0, 108);
    wallShadow.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    wallShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = wallShadow;
    ctx.fillRect(0, 82, W, 26);

    // Tapete corporativo sob a mesa da RAC
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath(); ctx.roundRect(128, 138, 354, 198, 14); ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(136, 146, 338, 182);

    // Tapete azul Embasa no corredor até a Assessoria
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(618, 206, 182, 74);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(618, 211, 182, 4);
    ctx.fillRect(618, 271, 182, 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(618, 241, 182, 2);

    // Parede superior com acabamento de rodapé e friso
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 82);
    wallGrad.addColorStop(0, '#0f172a');
    wallGrad.addColorStop(0.82, '#1e293b');
    wallGrad.addColorStop(1, '#334155');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, 82);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 74, W, 8);

    // Parede divisória Sala da RAC / Corredor com profundidade 3D
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(588, 82, 18, 118);
    ctx.fillRect(588, 288, 18, H - 288);
    ctx.fillStyle = '#475569';
    ctx.fillRect(590, 82, 14, 110);
    ctx.fillRect(590, 288, 14, H - 294);
    // Sombra da divisória
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(606, 82, 10, 118);
    ctx.fillRect(606, 288, 10, H - 288);

    // Feixe de sol suave entrando na sala pela janela
    ctx.save();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.12)';
    ctx.beginPath();
    ctx.moveTo(28, 82); ctx.lineTo(162, 82); ctx.lineTo(204, 175); ctx.lineTo(12, 175);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Telão da RAC (centro da parede) com brilho sutil
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.roundRect(208, 8, 204, 60, 6); ctx.fill();
    ctx.strokeStyle = isAlert && !isFinal ? '#f97316' : isFinal ? '#4ade80' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (!(isAlert && !isFinal)) {
      ctx.fillStyle = '#052e16';
      ctx.fillRect(213, 13, 194, 50);
      const bars = isFinal ? [34, 38, 41, 43, 44] : [20, 25, 29, 31, 35];
      bars.forEach((bh, i) => {
        ctx.fillStyle = isFinal ? '#4ade80' : '#22c55e';
        ctx.fillRect(228 + i * 24, 58 - bh, 15, bh);
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(228 + i * 24, 58 - bh, 15, 3);
      });
      ctx.fillStyle = '#dcfce7';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(isFinal ? 'OETR 2026' : 'PAINEL RAC', 350, 29);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(isFinal ? '247,8 km!' : 'RAC 2026', 350, 44);
    }

    // Quadro Branco na parede
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(438, 12, 118, 50);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
    ctx.strokeRect(438, 12, 118, 50);
    ctx.fillStyle = isAlert && !isFinal ? '#dc2626' : '#0284c7';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isAlert && !isFinal ? '1º SEM: DL!' : (isFinal ? 'RAC 2026 OK' : 'METAS OETR'), 497, 27);
    ctx.fillStyle = '#334155';
    ctx.fillRect(450, 35, 92, 3);
    ctx.fillRect(450, 43, 68, 3);
    ctx.fillRect(450, 51, 80, 3);

    // Placa Institucional OETR no Corredor
    ctx.fillStyle = '#0369a1';
    ctx.beginPath(); ctx.roundRect(622, 16, 156, 42, 6); ctx.fill();
    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OETR • EMBASA', 700, 34);
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('GERÊNCIA DE REDES E RAMAIS', 700, 49);

    // Cantinho do Café com balcão 3D + cafeteira
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(28, 124, 68, 8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(26, 92, 68, 34);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(28, 94, 64, 18);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(26, 116, 68, 10);
    // Cafeteira
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(40, 80, 24, 26, 3); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.fillRect(44, 84, 5, 4);
    ctx.fillStyle = '#92400e'; ctx.fillRect(46, 94, 13, 10);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(72, 97, 10, 9);

    // Cadeiras corporativas ao redor da mesa da RAC
    [[196, 162], [410, 162], [196, 304], [410, 304]].forEach(([cx, cy]) => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(cx - 14, cy - 10, 28, 20, 6); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    });

    // Mesa Grande de Mogno da RAC (com profundidade 3D e sombra)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath(); ctx.roundRect(162, 176, 290, 128, 12); ctx.fill();
    ctx.fillStyle = '#5c2408';
    ctx.beginPath(); ctx.roundRect(158, 166, 288, 128, 10); ctx.fill();
    const tblGrad = ctx.createLinearGradient(158, 166, 158, 282);
    tblGrad.addColorStop(0, '#b45309');
    tblGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = tblGrad;
    ctx.beginPath(); ctx.roundRect(162, 170, 280, 114, 8); ctx.fill();
    // Brilho sutil na borda superior da mesa
    ctx.fillStyle = 'rgba(254, 243, 199, 0.25)';
    ctx.fillRect(172, 172, 260, 3);

    // Mapa Tático de Salvador sobre a mesa
    ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.roundRect(244, 192, 120, 72, 6); ctx.fill();
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.roundRect(258, 202, 92, 52, 14); ctx.fill();
    [[278, 218], [322, 215], [286, 240], [328, 238]].forEach(([px, py]) => {
      ctx.fillStyle = isFinal ? '#16a34a' : (isAlert ? '#ef4444' : '#facc15');
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    });

    // Laptops + pranchetas
    [[184, 184], [184, 254], [396, 184], [396, 254]].forEach(([lx, ly]) => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(lx, ly, 26, 18, 3); ctx.fill();
      ctx.fillStyle = isAlert && !isFinal ? '#f97316' : '#38bdf8';
      ctx.fillRect(lx + 3, ly + 3, 20, 11);
    });

    // Porta Dupla da Sala da Assessoria
    ctx.fillStyle = doorUnlocked ? '#ca8a04' : '#475569';
    ctx.fillRect(770, 194, 30, 98);
    ctx.fillStyle = doorUnlocked ? '#fef08a' : '#64748b';
    ctx.fillRect(776, 200, 18, 40);
    ctx.fillRect(776, 246, 18, 40);
    ctx.save();
    ctx.translate(758, 244);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = doorUnlocked ? '#facc15' : '#334155';
    ctx.fillText(doorUnlocked ? '★ ASSESSORIA ▶' : '🔒 ASSESSORIA', 0, 0);
    ctx.restore();

    // Plantinhas de escritório
    drawPlantPot(ctx, 36, 400);
    drawPlantPot(ctx, 550, 108);
    drawPlantPot(ctx, 550, 402);
  }

  function drawRioVermelho(ctx, state, t) {
    const isAlert = !!state.modernizaAlert;
    const isFinal = !!state.allMissionsDone;
    const doorUnlocked = !!state.hasNotaTecnica;

    drawCachedStaticLayer(
      ctx,
      'rio_vermelho',
      `a=${isAlert ? 1 : 0}|f=${isFinal ? 1 : 0}|d=${doorUnlocked ? 1 : 0}`,
      (offCtx) => drawRioVermelhoStatic(offCtx, isAlert, isFinal, doorUnlocked)
    );

    // Janela animada com vista para o mar
    drawWindowOcean(ctx, 28, 14, 134, 48, t);

    // Telão piscante no alerta
    if (isAlert && !isFinal) {
      const flash = Math.sin(t * 14) > 0;
      ctx.fillStyle = flash ? '#991b1b' : '#7c2d12';
      ctx.fillRect(213, 13, 194, 50);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ 1º SEM: EFEITO DOMINÓ', 310, 33);
      ctx.fillStyle = '#fed7aa';
      ctx.font = 'bold 8.5px monospace';
      ctx.fillText('DL + TRANSIÇÃO → VIRADA!', 310, 50);
    }

    // Vapor animado do café
    const steam = (t * 16) % 12;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(52, 74 - steam, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(57, 77 - ((steam + 6) % 12), 2.5, 0, Math.PI * 2); ctx.fill();

    if (isFinal && !state.hasNotaTecnica) {
      const glow = 0.5 + 0.5 * Math.sin(t * 7);
      const rg = ctx.createRadialGradient(304, 228, 6, 304, 228, 42 + glow * 8);
      rg.addColorStop(0, `rgba(250, 204, 21, ${0.55 + glow * 0.25})`);
      rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(304, 228, 42 + glow * 8, 0, Math.PI * 2); ctx.fill();
    }

    // Luz de alerta do Moderniza
    if (isAlert && !isFinal) {
      const a = 0.06 + 0.14 * Math.abs(Math.sin(t * 7));
      ctx.fillStyle = `rgba(234, 88, 12, ${a})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ==================== 2) OVERWORLD — MAPA ILUSTRADO DE SALVADOR ====================
  const OVERWORLD_NODES = [
    { id: 'bolandeira',   step: '1',   name: 'Bolandeira',   x: 648, y: 124, unit: 'OETR-1 · UMB',      company: 'Consórcio Bolandeira', tag: 'Missão 1 • OETR-1 UMB • Cons. Bolandeira • Lavagens', icon: '💧' },
    { id: 'piraja',       step: '2',   name: 'Pirajá',       x: 468, y: 88,  unit: 'OETR-3 · UMJ',      company: 'Hydrossistem',         tag: 'Missão 2 • OETR-3 UMJ • Hydrossistem • IVRE',         icon: '🔧' },
    { id: 'federacao',    step: '3',   name: 'Federação',    x: 312, y: 274, unit: 'OETR-2 · UMF',      company: 'Consórcio EL',         tag: 'Missão 3 • OETR-2 UMF • Consórcio EL • ISE',          icon: '🏘️' },
    { id: 'cabula',       step: '4',   name: 'Cabula',       x: 515, y: 184, unit: 'OETR-4 · UML',      company: 'Consórcio EL',         tag: 'Missão 4 • OETR-4 UML • Consórcio EL • IRE',          icon: '⏱️' },
    { id: 'rio_vermelho', step: 'RAC', name: 'Rio Vermelho', x: 512, y: 318, unit: 'Base da Gerência', company: 'Sala da RAC & Assessoria', tag: 'Base RAC / Assessoria',                              icon: '🌊' },
  ];

  // Curvas limpas sem cruzamentos em X: 1 Bolandeira -> 2 Pirajá -> 3 Federação -> 4 Cabula -> Rio Vermelho (Base RAC)
  const OVERWORLD_ROUTE_CURVES = [
    ['bolandeira', 'piraja',       560, 82,  'bolandeira'],
    ['piraja',     'federacao',    355, 152, 'piraja'],
    ['federacao',  'cabula',       418, 245, 'federacao'],
    ['cabula',     'rio_vermelho', 548, 250, 'cabula'],
  ];

  // Brilhos discretos apenas sobre áreas abertas de mar (longe da ilha verde, navios, porto e terra)
  const OVERWORLD_SEA_SPARKLES = [
    [22, 82], [58, 114], [30, 142], [18, 218], [32, 266], [24, 308],
    [138, 108], [164, 78], [188, 112],
    [245, 424], [340, 428], [460, 426], [565, 412],
    [668, 286], [718, 304], [752, 254], [744, 184], [760, 112], [705, 392], [635, 382],
  ];

  function drawVectorStar(ctx, cx, cy, outerR, innerR, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.restore();
  }

  function drawVectorPadlock(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 1.2, 2.6, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(cx - 3.6, cy - 0.8, 7.2, 5.2, 1.3);
    ctx.fill();
    ctx.restore();
  }

  function drawOverworldBgStatic(ctx, opts) {
    const oetrRoot = (typeof window !== 'undefined' ? window : globalThis).OETR;
    const bg = oetrRoot && oetrRoot.Sprites && oetrRoot.Sprites.getBgImage && oetrRoot.Sprites.getBgImage('overworld');
    if (bg) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      const prevQuality = ctx.imageSmoothingQuality;
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bg, 0, 0, W, H);
      ctx.imageSmoothingEnabled = prevSmooth;
      if (prevQuality !== undefined && 'imageSmoothingQuality' in ctx) {
        ctx.imageSmoothingQuality = prevQuality;
      }

      // Continuidade natural de oceano nas bordas quando exibido fora do quadro exato 800x450 (mobile)
      if (opts.seamlessEdges) {
        const topFade = ctx.createLinearGradient(0, 0, 0, 20);
        topFade.addColorStop(0, 'rgba(78, 179, 206, 0.85)');
        topFade.addColorStop(1, 'rgba(78, 179, 206, 0)');
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, W, 20);

        const botFade = ctx.createLinearGradient(0, H - 24, 0, H);
        botFade.addColorStop(0, 'rgba(46, 126, 170, 0)');
        botFade.addColorStop(1, 'rgba(46, 126, 170, 0.94)');
        ctx.fillStyle = botFade;
        ctx.fillRect(0, H - 24, W, 24);

        const leftFade = ctx.createLinearGradient(0, 0, 26, 0);
        leftFade.addColorStop(0, 'rgba(61, 152, 192, 0.72)');
        leftFade.addColorStop(1, 'rgba(61, 152, 192, 0)');
        ctx.fillStyle = leftFade;
        ctx.fillRect(0, 0, 26, H);

        const rightFade = ctx.createLinearGradient(W - 26, 0, W, 0);
        rightFade.addColorStop(0, 'rgba(54, 146, 184, 0)');
        rightFade.addColorStop(1, 'rgba(54, 146, 184, 0.72)');
        ctx.fillStyle = rightFade;
        ctx.fillRect(W - 26, 0, 26, H);
      }
    } else {
      // Fallback procedural caso a imagem ainda esteja carregando
      const seaGrad = ctx.createLinearGradient(0, 0, 0, H);
      seaGrad.addColorStop(0, '#4eb3ce');
      seaGrad.addColorStop(0.5, '#3b95be');
      seaGrad.addColorStop(1, '#2b6ea3');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // Rótulos geográficos náuticos em mar aberto (sem cobrir ilha verde, navios nem porto)
    ctx.save();
    ctx.font = '800 10.5px "Fredoka", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillText('BAÍA DE TODOS OS SANTOS', 29, 99);
    ctx.fillText('OCEANO ATLÂNTICO', 625, 353);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('BAÍA DE TODOS OS SANTOS', 28, 98);
    ctx.fillText('OCEANO ATLÂNTICO', 624, 352);
    ctx.restore();

    // Placa de título do mapa (Desktop)
    if (!opts.skipTitlePlate) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath(); ctx.roundRect(14, 12, 268, 34, 9); ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('MAPA OPERACIONAL — SALVADOR', 26, 29.5);
      ctx.restore();
    }
  }

  function drawOverworld(ctx, state, t, selectedId, opts = {}) {
    const oetrRoot = (typeof window !== 'undefined' ? window : globalThis).OETR;
    const bg = oetrRoot && oetrRoot.Sprites && oetrRoot.Sprites.getBgImage && oetrRoot.Sprites.getBgImage('overworld');
    drawCachedStaticLayer(
      ctx,
      'overworld_bg',
      `seam=${opts.seamlessEdges ? 1 : 0}|notitle=${opts.skipTitlePlate ? 1 : 0}|bg=${bg ? 1 : 0}`,
      (offCtx) => drawOverworldBgStatic(offCtx, opts),
      { smoothBlit: true }
    );

    if (bg) {
      // Brilhos cintilantes sutis apenas sobre água livre
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      OVERWORLD_SEA_SPARKLES.forEach(([sx, sy], i) => {
        const alpha = Math.max(0, Math.sin(t * 3.2 + i * 1.15));
        if (alpha > 0.52) {
          ctx.fillRect(sx, sy, 6, 2);
        }
      });
    }

    // Rotas tracejadas curvas sem cruzamento em X (1 Bolandeira -> 2 Pirajá -> 3 Federação -> 4 Cabula -> Rio Vermelho)
    OVERWORLD_ROUTE_CURVES.forEach(([aId, bId, cpx, cpy, doneKey]) => {
      const a = OVERWORLD_NODES.find(n => n.id === aId);
      const b = OVERWORLD_NODES.find(n => n.id === bId);
      if (!a || !b) return;
      const lit = doneKey === 'cabula' ? (!!state.completed.cabula || !!state.allMissionsDone) : !!state.completed[doneKey];
      ctx.save();
      ctx.lineCap = 'round';
      // Halo escuro para leitura nítida sobre o mapa HD
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.lineWidth = lit ? 7 : 6;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -t * 16;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = lit ? '#38bdf8' : '#fde68a';
      ctx.lineWidth = lit ? 3.8 : 2.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
      ctx.stroke();
      ctx.restore();
    });

    // Pinos vetoriais modernos e nítidos das 5 regiões
    const nextMission = state.nextMissionId;
    OVERWORLD_NODES.forEach(node => {
      const isBase = node.id === 'rio_vermelho';
      const done = isBase ? false : !!state.completed[node.id];
      const isNext = node.id === nextMission || (isBase && state.allMissionsDone);
      const isSel = node.id === selectedId;
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);

      if (isNext || isSel) {
        const rg = ctx.createRadialGradient(node.x, node.y, 10, node.x, node.y, 32 + pulse * 5);
        rg.addColorStop(0, isNext ? 'rgba(250, 204, 21, 0.72)' : 'rgba(255, 255, 255, 0.45)');
        rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(node.x, node.y, 32 + pulse * 5, 0, Math.PI * 2); ctx.fill();
      }

      // Sombra do pino
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath(); ctx.ellipse(node.x, node.y + 19, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();

      // Ponteira inferior vetorial do pino
      const fillCol = done ? '#16a34a' : (isNext ? '#ea580c' : (isBase ? '#0369a1' : '#334155'));
      const ringCol = isSel ? '#fde047' : (done ? '#bbf7d0' : '#ffffff');
      ctx.save();
      ctx.fillStyle = ringCol;
      ctx.beginPath();
      ctx.moveTo(node.x - 7, node.y + 13);
      ctx.lineTo(node.x + 7, node.y + 13);
      ctx.lineTo(node.x, node.y + 21);
      ctx.closePath();
      ctx.fill();

      // Disco vetorial do pino
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = isSel ? 3.6 : 2.8;
      ctx.beginPath(); ctx.arc(node.x, node.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Brilho interno sutil no topo do disco
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(node.x, node.y, 14.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore();

      // Conteúdo vetorial nítido dentro do pino (1..4, ★ quando concluída, RAC na base)
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (done) {
        drawVectorStar(ctx, node.x, node.y, 9.5, 4.4, '#fef08a', '#14532d');
      } else if (isBase) {
        ctx.font = '800 9.5px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = state.allMissionsDone ? '#fef08a' : '#f8fafc';
        ctx.fillText('RAC', node.x, node.y + 0.5);
        if (!state.allMissionsDone) {
          drawVectorPadlock(ctx, node.x + 14, node.y - 13);
        }
      } else {
        ctx.font = '800 15px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(node.step, node.x + 0.8, node.y + 1.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(node.step, node.x, node.y + 0.5);
      }
      ctx.restore();

      // Placa do bairro abaixo do pino
      ctx.save();
      ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const nw = ctx.measureText(node.name).width + 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath(); ctx.roundRect(node.x - nw / 2, node.y + 23, nw, 19, 6.5); ctx.fill();
      ctx.strokeStyle = done ? '#4ade80' : (isNext ? '#facc15' : (isSel ? '#38bdf8' : '#64748b'));
      ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = done ? '#86efac' : (isNext ? '#fde047' : '#f8fafc');
      ctx.fillText(node.name, node.x, node.y + 33);
      ctx.restore();

      // Pill PRÓXIMA / FINAL elevada acima do pino (0 px colisão com Marília)
      if (isNext) {
        ctx.save();
        const labelTxt = isBase ? 'FINAL' : 'PRÓXIMA';
        ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const pillW = ctx.measureText(labelTxt).width + 18;
        const pillH = 16;
        const pillY = Math.round(node.y - 39 - pulse * 2);
        const pillTop = Math.round(pillY - pillH / 2);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.beginPath(); ctx.roundRect(node.x - pillW / 2, pillTop, pillW, pillH, 6); ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Pontinha vetorial apontando para baixo
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(node.x - 4, pillTop + pillH);
        ctx.lineTo(node.x + 4, pillTop + pillH);
        ctx.lineTo(node.x, pillTop + pillH + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.fillText(labelTxt, node.x, pillY + 0.5);
        ctx.restore();
      }
    });

    // Painel panorâmico de roteiro no Retrato Mobile (evita faixas vazias e orienta toque)
    if (opts.portraitMode) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Faixa de roteiro das 5 etapas logo abaixo do mapa (acima de #overworld-bar)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath(); ctx.roundRect(44, 474, 712, 126, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)'; ctx.lineWidth = 2.4; ctx.stroke();

      ctx.fillStyle = '#93c5fd';
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('ROTEIRO DA MISSÃO MODERNIZA (TOQUE NA ETAPA)', W / 2, 498);

      const chipW = 128;
      const chipGap = 12;
      const startX = W / 2 - (OVERWORLD_NODES.length * chipW + (OVERWORLD_NODES.length - 1) * chipGap) / 2;
      OVERWORLD_NODES.forEach((n, idx) => {
        const cx = startX + idx * (chipW + chipGap);
        const cy = 518;
        const isBase = n.id === 'rio_vermelho';
        const done = isBase ? false : !!state.completed[n.id];
        const isNext = n.id === state.nextMissionId || (isBase && state.allMissionsDone);
        const isSel = n.id === selectedId;

        ctx.fillStyle = isSel ? 'rgba(30, 64, 175, 0.92)' : 'rgba(15, 23, 42, 0.95)';
        ctx.beginPath(); ctx.roundRect(cx, cy, chipW, 66, 11); ctx.fill();
        ctx.strokeStyle = isSel ? '#fde047' : (done ? '#4ade80' : (isNext ? '#fb923c' : '#475569'));
        ctx.lineWidth = isSel ? 2.8 : 1.8;
        ctx.stroke();

        ctx.fillStyle = done ? '#86efac' : (isNext ? '#fde047' : '#e2e8f0');
        ctx.font = '800 16px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.fillText(done ? `★ ${n.step}` : n.step, cx + chipW / 2, cy + 21);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(n.name, cx + chipW / 2, cy + 45);
      });

      // Em telas retrato altas (ex.: 390x844), exibe resumo de metas v9 para preencher com utilidade acima de #overworld-bar
      if (opts.portraitTall) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.beginPath(); ctx.roundRect(44, 620, 712, 112, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 2; ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('METAS OFICIAIS RAC OETR 2026', W / 2, 646);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('1 Lavagem ≥ 40 km   •   2 IVRE ≤ 4,80 OS/km', W / 2, 678);
        ctx.fillText('3 ISE ≤ 6,36 OS/km  •   4 IRE ≤ 20,0 h/SS', W / 2, 706);
      }
      ctx.restore();
    }
  }

  function getOverworldPortraitChipAt(wx, wy) {
    if (wy < 518 || wy > 584) return null;
    const chipW = 128;
    const chipGap = 12;
    const startX = W / 2 - (OVERWORLD_NODES.length * chipW + (OVERWORLD_NODES.length - 1) * chipGap) / 2;
    for (let idx = 0; idx < OVERWORLD_NODES.length; idx++) {
      const cx = startX + idx * (chipW + chipGap);
      if (wx >= cx && wx <= cx + chipW) return OVERWORLD_NODES[idx];
    }
    return null;
  }

  // ==================== 3) BOLANDEIRA — CONSÓRCIO BOLANDEIRA / HIDROJATO ====================
  function drawBolandeiraStatic(ctx, allClean, hasPartial) {
    // Calçadas em pavimento 16-bit real (lajotas de concreto)
    ctx.fillStyle = getPattern('sidewalk', ctx);
    ctx.fillRect(0, 0, W, H);

    // Comércio local baiano ao topo com toldos listrados
    drawBahianHouse(ctx, 18,  8, 120, 82, '#fbbf24', '#b45309', 'MERCADINHO', '#dc2626');
    drawBahianHouse(ctx, 150, 8, 124, 82, '#38bdf8', '#0369a1', 'PADARIA', '#0284c7');
    drawBahianHouse(ctx, 286, 8, 134, 82, '#fb7185', '#9f1239', 'FARMÁCIA', '#e11d48');
    drawBahianHouse(ctx, 434, 8, 146, 82, '#34d399', '#065f46', 'CONS. BOLANDEIRA', '#059669');
    drawBahianHouse(ctx, 594, 8, 188, 82, '#c084fc', '#6b21a8', 'COMÉRCIO LOCAL', '#7c3aed');

    // Ruas asfaltadas + meio-fio 3D e bocas de lobo nas sarjetas
    ctx.fillStyle = getPattern('asphalt', ctx);
    ctx.fillRect(0, 128, W, 178);
    ctx.fillRect(290, 128, 145, 322);

    drawCurb(ctx, 0, 121, W, false, 1);
    drawCurb(ctx, 0, 306, 290, false, -1);
    drawCurb(ctx, 435, 306, W - 435, false, -1);
    drawCurb(ctx, 284, 306, 144, true, 1);
    drawCurb(ctx, 435, 306, 144, true, -1);

    drawStormDrain(ctx, 72, 128);
    drawStormDrain(ctx, 512, 128);
    drawStormDrain(ctx, 640, 296);

    // Faixa de pedestre (crosswalk) limpa + faixas amarelas com borda escura
    for (let y = 138; y < 294; y += 22) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(249, y + 2, 28, 12);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
      ctx.fillRect(248, y, 28, 12);
    }
    ctx.fillStyle = '#facc15';
    for (let x = 20; x < W; x += 48) {
      if (x > 240 && x < 435) continue;
      ctx.fillRect(x, 214, 26, 4);
    }

    // Tubulação sob o asfalto (corte técnico com sombra + cor base)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = allClean ? 16 : 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(110, 175); ctx.lineTo(680, 175);
    ctx.moveTo(362, 175); ctx.lineTo(362, 392);
    ctx.moveTo(170, 265); ctx.lineTo(620, 265);
    ctx.stroke();

    ctx.strokeStyle = allClean ? '#0284c7' : (hasPartial ? '#0ea5e9' : '#78350f');
    ctx.lineWidth = allClean ? 11 : 7;
    ctx.stroke();

    // Praça arborizada inferior direita com coqueiros, arbustos e canteiro
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath(); ctx.roundRect(468, 330, 314, 108, 12); ctx.fill();
    ctx.fillStyle = getPattern('grass', ctx);
    ctx.beginPath(); ctx.roundRect(466, 326, 314, 108, 12); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.stroke();
    drawBushCluster(ctx, 560, 405, 32);
    drawBushCluster(ctx, 645, 344, 28);

    // Mobiliário urbano estático (postes e hidrante)
    drawStreetLampStatic(ctx, 18, 326);
    drawStreetLampStatic(ctx, 444, 322);
    drawHydrant(ctx, 268, 322);

    // Cones de sinalização detalhados
    [[96, 134], [234, 134], [520, 294], [690, 294]].forEach(([cx, cy]) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 5, 9.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 8, cy + 2, 16, 3);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.moveTo(cx, cy - 13); ctx.lineTo(cx - 7.5, cy + 3); ctx.lineTo(cx + 7.5, cy + 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 4.2, cy - 5, 8.4, 3);
    });
  }

  function drawBolandeira(ctx, state, t, mgState) {
    const allClean = !!(state.completed.bolandeira || (mgState && mgState.cleanedCount >= 5));
    const hasPartial = !!(mgState && mgState.cleanedCount > 0);

    drawCachedStaticLayer(
      ctx,
      'bolandeira',
      `clean=${allClean ? 1 : 0}|part=${hasPartial ? 1 : 0}`,
      (offCtx) => drawBolandeiraStatic(offCtx, allClean, hasPartial)
    );

    if (allClean) {
      ctx.save();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([14, 14]);
      ctx.lineDashOffset = -t * 50;
      ctx.beginPath();
      ctx.moveTo(110, 175); ctx.lineTo(680, 175);
      ctx.moveTo(362, 175); ctx.lineTo(362, 392);
      ctx.moveTo(170, 265); ctx.lineTo(620, 265);
      ctx.stroke();
      ctx.restore();
    }

    drawPalmTree(ctx, 502, 380, t, 0.9);
    drawPalmTree(ctx, 738, 395, t + 1.5, 0.9);
    drawStreetLampGlow(ctx, 18, 326, t);
    drawStreetLampGlow(ctx, 444, 322, t + 1.2);

    // Caminhão Hidrojato do Consórcio Bolandeira
    window.OETR.Sprites.drawTruck(ctx, 118, 372, 'barcino', t, 1);

    // 5 PVs da Bolandeira
    const pvs = (mgState && mgState.pvs) || [
      { x: 170, y: 175, type: 'critical',   cleaned: state.completed.bolandeira, label: 'PV-01' },
      { x: 362, y: 175, type: 'critical',   cleaned: state.completed.bolandeira, label: 'PV-02' },
      { x: 615, y: 175, type: 'critical',   cleaned: state.completed.bolandeira, label: 'PV-03' },
      { x: 245, y: 265, type: 'preventive', cleaned: state.completed.bolandeira, label: 'PV-04' },
      { x: 545, y: 265, type: 'preventive', cleaned: state.completed.bolandeira, label: 'PV-05' },
    ];
    pvs.forEach(pv => {
      window.OETR.Sprites.drawPV(ctx, pv.x, pv.y, pv.cleaned ? 'clean' : pv.type, pv.label, t, pv.pressure || 0.75);
    });
  }

  // ==================== 4) PIRAJÁ — LADEIRAS / HYDROSSISTEM ====================
  function drawPirajaStatic(ctx, done) {
    // Patamares de vegetação em declive com bordas de pedra
    ctx.fillStyle = getPattern('grass', ctx);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = getPattern('grass_dark', ctx);
    ctx.fillRect(290, 0, 250, 275);
    ctx.fillStyle = 'rgba(21, 128, 61, 0.22)';
    ctx.fillRect(540, 0, 260, 450);

    // Muros de contenção de pedra lavrada com rejunte e sombra
    const drawRetainingWall = (wx, wy, ww) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.fillRect(wx, wy + 15, ww, 5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(wx, wy, ww, 16);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx, wy, ww, 4);
      ctx.fillStyle = '#64748b';
      for (let bx = wx + 4; bx < wx + ww - 14; bx += 22) {
        ctx.fillRect(bx, wy + 5, 18, 9);
      }
      ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
      ctx.fillRect(wx + 24, wy + 12, 16, 3);
      ctx.fillRect(wx + 128, wy + 12, 22, 3);
    };
    drawRetainingWall(0, 178, 290);
    drawRetainingWall(290, 266, 250);

    // Escadarias de Pirajá com espelho sombreado e corrimão
    const drawStaircase = (sx, sy) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(sx - 2, sy - 2, 52, 62);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx, sy + i * 10 + 6, 48, 4);
        ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#f8fafc';
        ctx.fillRect(sx, sy + i * 10, 48, 7);
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 2, sy, 3, 58);
      ctx.fillRect(sx + 47, sy, 3, 58);
    };
    drawStaircase(195, 165);
    drawStaircase(465, 252);

    // Ladeira asfaltada descendo de Pirajá Alta até o Coletor Tronco com bordas claras
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(32, 92); ctx.lineTo(258, 92); ctx.lineTo(758, 318);
    ctx.lineTo(758, 439); ctx.lineTo(532, 439); ctx.lineTo(32, 215);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(36, 95); ctx.lineTo(254, 95); ctx.lineTo(754, 320);
    ctx.lineTo(754, 435); ctx.lineTo(536, 435); ctx.lineTo(36, 212);
    ctx.closePath();
    ctx.fillStyle = getPattern('asphalt', ctx);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();

    // Setas pintadas de declive na pista
    ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DECLIVE ↘', 240, 198);
    ctx.fillText('DECLIVE ↘', 445, 290);

    // Casinhas coloridas no alto da ladeira de Pirajá
    drawBahianHouse(ctx, 20,  10, 82, 66, '#fb923c', '#9a3412');
    drawBahianHouse(ctx, 112, 10, 82, 66, '#38bdf8', '#0369a1');
    drawBahianHouse(ctx, 204, 10, 82, 66, '#facc15', '#a16207');
    drawBahianHouse(ctx, 340, 10, 92, 66, '#f472b6', '#9d174d');
    drawBahianHouse(ctx, 444, 10, 92, 66, '#2dd4bf', '#115e59');

    // Arbustos e poste estático
    drawBushCluster(ctx, 640, 210, 32);
    drawBushCluster(ctx, 26, 405, 30);
    drawStreetLampStatic(ctx, 560, 260);

    // Tubulação mestre descendo a ladeira
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(115, 145); ctx.lineTo(665, 378); ctx.stroke();

    ctx.strokeStyle = done ? '#0284c7' : '#92400e';
    ctx.lineWidth = 9.5;
    ctx.stroke();

    // Painel Tático da Rede (Hydrossistem) com eletroduto
    ctx.fillStyle = '#334155';
    ctx.fillRect(626, 174, 8, 22);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(588, 122, 92, 58);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(584, 116, 92, 58, 8); ctx.fill();
    ctx.strokeStyle = done ? '#4ade80' : '#22d3ee'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.font = '800 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HYDROSSISTEM', 630, 136);
    ctx.fillStyle = done ? '#4ade80' : '#fde047';
    ctx.fillText(done ? 'IVRE: OK ✓' : 'GIRA-CANOS', 630, 152);
  }

  function drawPiraja(ctx, state, t) {
    const done = !!state.completed.piraja;

    drawCachedStaticLayer(
      ctx,
      'piraja',
      `done=${done ? 1 : 0}`,
      (offCtx) => drawPirajaStatic(offCtx, done)
    );

    drawPalmTree(ctx, 738, 128, t, 0.95);
    drawPalmTree(ctx, 74, 310, t + 1, 0.85);
    drawStreetLampGlow(ctx, 560, 260, t + 0.5);

    if (done) {
      ctx.save();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -t * 54;
      ctx.beginPath(); ctx.moveTo(115, 145); ctx.lineTo(665, 378); ctx.stroke();
      ctx.restore();
    } else {
      const pulse = Math.sin(t * 5) * 4;
      ctx.fillStyle = 'rgba(146, 64, 14, 0.82)';
      ctx.beginPath(); ctx.ellipse(655, 385, 50 + pulse, 25 + pulse * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ EXTRAVASAMENTO', 655, 389);
    }

    // LEDs piscando no painel
    ctx.fillStyle = (Math.sin(t * 8) > 0) ? '#22c55e' : '#065f46';
    ctx.fillRect(596, 160, 5, 5);
    ctx.fillStyle = done ? '#22c55e' : ((Math.sin(t * 10) > 0) ? '#f97316' : '#7c2d12');
    ctx.fillRect(605, 160, 5, 5);

    window.OETR.Sprites.drawTruck(ctx, 132, 365, 'hydrosistem', t, 1);

    window.OETR.Sprites.drawPV(ctx, 135, 152, done ? 'clean' : 'critical', 'ALTA', t, 0.8);
    window.OETR.Sprites.drawPV(ctx, 395, 264, done ? 'clean' : 'preventive', 'MEIO', t, 0.65);
    window.OETR.Sprites.drawPV(ctx, 665, 378, done ? 'clean' : 'critical', 'TRONCO', t, 0.9);
  }

  // ==================== 5) FEDERAÇÃO — REDES & RAMAIS (ISE) ====================
  function drawFederacaoStatic(ctx, done) {
    // Calçadas em pavimento concreto 16-bit (zero xadrez)
    ctx.fillStyle = getPattern('sidewalk', ctx);
    ctx.fillRect(0, 0, W, H);

    // Faixa tática azulada nas calçadas (área dos ramais prediais)
    ctx.fillStyle = 'rgba(37, 99, 235, 0.11)';
    ctx.fillRect(0, 108, W, 36);
    ctx.fillRect(0, 306, W, 36);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.fillRect(0, 108, W, 2);
    ctx.fillRect(0, 340, W, 2);

    // Via Principal asfaltada com meio-fio 3D e bocas de lobo
    ctx.fillStyle = getPattern('asphalt', ctx);
    ctx.fillRect(0, 150, W, 150);
    drawCurb(ctx, 0, 144, W, false, 1);
    drawCurb(ctx, 0, 300, W, false, -1);
    drawStormDrain(ctx, 118, 150);
    drawStormDrain(ctx, 648, 290);

    // Faixa amarela central tracejada
    ctx.fillStyle = '#facc15';
    for (let x = 18; x < W; x += 50) ctx.fillRect(x, 223, 26, 4);

    // Tubulação coletora central com brilho de fluxo
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(28, 225); ctx.lineTo(772, 225); ctx.stroke();
    ctx.strokeStyle = done ? '#38bdf8' : 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Casinhas coloridas da Federação no topo com caixas de inspeção na calçada
    const topHouses = [
      { x: 40,  c: '#fb923c', r: '#9a3412', name: 'CASA 101' },
      { x: 205, c: '#38bdf8', r: '#0369a1', name: 'CASA 102' },
      { x: 385, c: '#c084fc', r: '#6b21a8', name: 'CASA 103' },
      { x: 565, c: '#34d399', r: '#065f46', name: 'CASA 104' },
    ];
    topHouses.forEach(h => {
      drawBahianHouse(ctx, h.x, 8, 122, 88, h.c, h.r, h.name);
      ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(h.x + 60, 96); ctx.lineTo(h.x + 60, 126); ctx.stroke();
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.roundRect(h.x + 47, 118, 26, 21, 5); ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.roundRect(h.x + 49, 120, 22, 17, 4); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(h.x + 54, 125, 12, 7);
    });

    // Base Operacional da Federação (inferior esquerda) com piso de pátio e cobertura
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.roundRect(21, 348, 294, 94, 10); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(18, 344, 294, 94, 10); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 366, 282, 66);
    ctx.fillStyle = '#334155';
    ctx.fillRect(164, 370, 2, 58);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BASE CONSÓRCIO EL — FEDERAÇÃO', 165, 358);

    // Casinhas inferiores à direita
    drawBahianHouse(ctx, 400, 348, 122, 88, '#f472b6', '#9d174d', 'CASA 201');
    drawBahianHouse(ctx, 585, 348, 122, 88, '#facc15', '#a16207', 'CASA 202');
    [450, 635].forEach(bx => {
      ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx + 11, 332); ctx.lineTo(bx + 11, 348); ctx.stroke();
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.roundRect(bx - 2, 312, 26, 21, 5); ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.roundRect(bx, 314, 22, 17, 4); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#dbeafe'; ctx.fillRect(bx + 5, 319, 12, 7);
    });

    drawStreetLampStatic(ctx, 355, 144);
    drawHydrant(ctx, 344, 318);

    // Legendas didáticas em pílulas legíveis
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath(); ctx.roundRect(10, 314, 152, 18, 5); ctx.fill();
    ctx.beginPath(); ctx.roundRect(10, 274, 156, 18, 5); ctx.fill();
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('🔵 CALÇADAS = RAMAIS', 16, 326);
    ctx.fillStyle = '#fdba74';
    ctx.fillText('🟠 VIA CENTRAL = REDES', 16, 286);
  }

  function drawFederacao(ctx, state, t) {
    const done = !!state.completed.federacao;
    drawCachedStaticLayer(
      ctx,
      'federacao',
      `done=${done ? 1 : 0}`,
      (offCtx) => drawFederacaoStatic(offCtx, done)
    );

    window.OETR.Sprites.drawTruck(ctx, 88, 402, 'rede', t, 1);
    window.OETR.Sprites.drawTruck(ctx, 232, 402, 'ramal', t, 1);
    drawStreetLampGlow(ctx, 355, 144, t);
    drawPalmTree(ctx, 756, 392, t, 0.85);
  }

  // ==================== 6) CABULA — LINHA EXPRESSA DA SS (IRE) ====================
  function drawCabulaStatic(ctx) {
    // Calçadas 16-bit em concreto polido (sem xadrez)
    ctx.fillStyle = getPattern('sidewalk', ctx);
    ctx.fillRect(0, 0, W, H);

    // Avenidas em cruz asfaltadas + meios-fios 3D
    ctx.fillStyle = getPattern('asphalt', ctx);
    ctx.fillRect(0, 185, W, 110);
    ctx.fillRect(285, 70, 120, 380);
    ctx.fillRect(555, 70, 125, 380);

    drawCurb(ctx, 0, 179, 285, false, 1);
    drawCurb(ctx, 405, 179, 150, false, 1);
    drawCurb(ctx, 680, 179, 120, false, 1);
    drawCurb(ctx, 0, 295, 285, false, -1);
    drawCurb(ctx, 405, 295, 150, false, -1);
    drawCurb(ctx, 680, 295, 120, false, -1);

    drawCurb(ctx, 279, 70, 110, true, 1);
    drawCurb(ctx, 279, 300, 150, true, 1);
    drawCurb(ctx, 405, 70, 110, true, -1);
    drawCurb(ctx, 405, 300, 150, true, -1);
    drawCurb(ctx, 549, 70, 110, true, 1);
    drawCurb(ctx, 549, 300, 150, true, 1);
    drawCurb(ctx, 680, 70, 110, true, -1);
    drawCurb(ctx, 680, 300, 150, true, -1);

    drawStormDrain(ctx, 224, 186);
    drawStormDrain(ctx, 476, 285);

    // Faixas brancas e faixas de pedestre com sombra sutil
    ctx.fillStyle = 'rgba(248, 250, 252, 0.56)';
    for (let x = 20; x < W; x += 48) ctx.fillRect(x, 238, 22, 4);
    for (let y = 195; y < 285; y += 18) ctx.fillRect(250, y, 22, 9);
    for (let y = 195; y < 285; y += 18) ctx.fillRect(516, y, 22, 9);

    // Praça arborizada inferior esquerda com arbustos
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath(); ctx.roundRect(24, 317, 230, 118, 12); ctx.fill();
    ctx.fillStyle = getPattern('grass', ctx);
    ctx.beginPath(); ctx.roundRect(22, 314, 230, 118, 12); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.stroke();
    drawBushCluster(ctx, 118, 396, 30);
    ctx.fillStyle = '#14532d';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CABULA — CONSÓRCIO EL', 136, 336);

    // Prédio moderno espelhado do Cabula à direita com cobertura e reflexos
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath(); ctx.roundRect(698, 25, 92, 148, 6); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.roundRect(694, 20, 92, 148, 6); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(700, 14, 26, 7);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(746, 15, 22, 6);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(694, 20, 92, 148, 6); ctx.stroke();
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#7dd3fc' : '#0ea5e9';
        ctx.fillRect(705 + c * 24, 34 + r * 30, 15, 18);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(707 + c * 24, 36 + r * 30, 4, 12);
      }
    }

    drawStreetLampStatic(ctx, 538, 180);
    drawHydrant(ctx, 436, 316);
  }

  function drawCabula(ctx, state, t, mgState) {
    drawCachedStaticLayer(ctx, 'cabula', 'base', (offCtx) => drawCabulaStatic(offCtx));

    drawPalmTree(ctx, 56, 400, t, 0.85);
    drawPalmTree(ctx, 212, 404, t + 1.2, 0.85);
    drawStreetLampGlow(ctx, 538, 180, t);

    // 1) POLO TERMINAL DA SS (Esquerda) com console estilizado e beacon pulsante
    const termActive = mgState && mgState.step === 0;
    const termPulse = 0.5 + 0.5 * Math.sin(t * 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.roundRect(23, 94, 166, 84, 10); ctx.fill();
    ctx.fillStyle = termActive ? '#1e3a8a' : '#0f172a';
    ctx.beginPath(); ctx.roundRect(20, 90, 166, 84, 10); ctx.fill();
    ctx.strokeStyle = termActive ? '#facc15' : '#38bdf8';
    ctx.lineWidth = termActive ? 3.5 + termPulse : 2.5; ctx.stroke();
    // Tela CRT e forma de onda
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.roundRect(34, 103, 52, 34, 5); ctx.fill();
    ctx.fillStyle = termActive && Math.sin(t * 10) > 0 ? '#0ea5e9' : '#0369a1';
    ctx.beginPath(); ctx.roundRect(37, 106, 46, 28, 3); ctx.fill();
    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(41, 122); ctx.lineTo(48, 116); ctx.lineTo(56, 125); ctx.lineTo(64, 112); ctx.lineTo(78, 120);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1. TERMINAL', 92, 119);
    ctx.fillStyle = '#fde047';
    ctx.fillText('GERAÇÃO SS', 92, 134);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '9px monospace';
    ctx.fillText('ENCOSTE P/ PEGAR', 34, 159);

    // 2) POLO PROGRAMAÇÃO (Centro) com painel carimbador e LEDs
    const progActive = mgState && mgState.step === 1;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.roundRect(343, 78, 186, 74, 10); ctx.fill();
    ctx.fillStyle = progActive ? '#065f46' : '#0f172a';
    ctx.beginPath(); ctx.roundRect(340, 74, 186, 74, 10); ctx.fill();
    ctx.strokeStyle = progActive ? '#4ade80' : '#a78bfa';
    ctx.lineWidth = progActive ? 3.5 + termPulse : 2.5; ctx.stroke();
    ctx.fillStyle = progActive ? '#4ade80' : '#a78bfa';
    ctx.beginPath(); ctx.arc(356, 98, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2. PROGRAMAÇÃO', 436, 102);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('CARIMBAR DESPACHO!', 433, 122);

    // Ponto de entrega / extravasamento ativo (cabula_entrega_ss.png 52x52 + fallback drawPV)
    if (mgState && mgState.target) {
      const { x, y } = mgState.target;
      const doneStep = mgState.step < 2;
      const pvLabel = mgState.arcadeDirect ? 'ENTREGA SS' : `SS #0${mgState.ssIndex + 1}`;
      const Sprites = window.OETR && window.OETR.Sprites;
      if (Sprites && Sprites.getPropImage && Sprites.getPropImage('cabula_entrega_ss')) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.beginPath(); ctx.ellipse(x, y + 18, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = doneStep ? `rgba(250, 204, 21, ${0.45 + pulse * 0.4})` : `rgba(34, 197, 94, ${0.55 + pulse * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(x, y + 14, 25 + pulse * 4, 9 + pulse * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
        Sprites.drawPixelSprite(ctx, 'cabula_entrega_ss', x, y + 16, 52, 52, 0.5, 0.88);
        ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lw = ctx.measureText(pvLabel).width + 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath(); ctx.roundRect(x - lw / 2, y + 21, lw, 14, 5); ctx.fill();
        ctx.strokeStyle = doneStep ? '#eab308' : '#4ade80'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = doneStep ? '#fef08a' : '#dcfce7';
        ctx.fillText(pvLabel, x, y + 28.2);
      } else {
        window.OETR.Sprites.drawPV(ctx, x, y, doneStep ? 'preventive' : 'critical', pvLabel, t, 0.9);
      }
    } else if (state.completed.cabula) {
      window.OETR.Sprites.drawPV(ctx, 620, 355, 'clean', 'CABULA OK', t, 0);
    }
  }

  // ==================== 7) SALA DA ASSESSORIA (ARENA DO BOSS) ====================
  function drawAssessoriaStatic(ctx, bossActive) {
    // Piso executivo oficial 64x64 (tile_piso_escritorio.png com fallback procedural)
    ctx.fillStyle = getPattern('office', ctx);
    ctx.fillRect(0, 82, W, H - 82);

    // Parede nobre com lambris de mogno e friso dourado
    const wGrad = ctx.createLinearGradient(0, 0, 0, 82);
    wGrad.addColorStop(0, '#0f172a');
    wGrad.addColorStop(0.74, '#1e293b');
    wGrad.addColorStop(1, '#5c2408');
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, 0, W, 82);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 62, W, 20);
    for (let wx = 12; wx < W; wx += 48) {
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.55)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(wx, 65, 36, 14);
    }
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 61, W, 2);

    // Sombra suave da parede sobre o porcelanato
    const sh = ctx.createLinearGradient(0, 82, 0, 108);
    sh.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    sh.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 82, W, 26);

    // Tapete executivo bordado (vermelho rubi + moldura dourada + franjas)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath(); ctx.roundRect(35, 154, 658, 190, 10); ctx.fill();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.roundRect(32, 150, 658, 190, 10); ctx.fill();
    // Franjas laterais do tapete
    ctx.fillStyle = '#fef3c7';
    for (let fy = 158; fy < 334; fy += 8) {
      ctx.fillRect(27, fy, 5, 3);
      ctx.fillRect(690, fy, 5, 3);
    }
    ctx.strokeStyle = '#eab308'; ctx.lineWidth = 3.5;
    ctx.strokeRect(40, 158, 642, 174);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.38)'; ctx.lineWidth = 2;
    ctx.strokeRect(48, 166, 626, 158);
    // Medalhões sutis no centro do tapete
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.14)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(360, 245, 118, 52, 0, 0, Math.PI * 2); ctx.stroke();

    // Armário de carimbos oficiais (boss_armario_carimbos.png 108x68 + fallback procedural)
    const SpritesAssessoria = window.OETR && window.OETR.Sprites;
    if (!SpritesAssessoria || !SpritesAssessoria.drawPixelSprite || !SpritesAssessoria.drawPixelSprite(ctx, 'boss_armario_carimbos', 34, 12, 108, 68, 0, 0)) {
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.roundRect(34, 12, 108, 64, 4); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(40, 18, 96, 22);
      ctx.fillRect(40, 44, 96, 22);
      const binderCols = ['#ef4444', '#38bdf8', '#facc15', '#22c55e', '#a855f7', '#fb923c'];
      for (let b = 0; b < 6; b++) {
        ctx.fillStyle = binderCols[b];
        ctx.fillRect(44 + b * 14, 20, 10, 18);
        ctx.fillStyle = binderCols[(b + 2) % 6];
        ctx.fillRect(44 + b * 14, 46, 10, 18);
      }
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ARQUIVO OETR', 88, 9.5);

    // Relógio de parede (mostrador e ponteiro das horas estáticos)
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.arc(690, 34, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(690, 34, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(690, 34); ctx.lineTo(690, 25); ctx.stroke();

    // Quadro institucional (oculto quando a barra do Boss ocupa o centro-topo)
    if (!bossActive) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.roundRect(306, 10, 188, 48, 6); ctx.fill();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '800 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ASSESSORIA TÉCNICA', 400, 30);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText('PROTOCOLO FINAL OETR', 400, 46);
    }

    // Pilhas de processos + plantas nobres nas laterais
    [[265, 104], [435, 104], [565, 104], [180, 384], [380, 384], [540, 384]].forEach(([px, py]) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fillRect(px + 3, py + 4, 28, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px, py, 28, 22);
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.strokeRect(px, py, 28, 22);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px + 3, py + 4, 22, 3);
      ctx.fillRect(px + 3, py + 10, 18, 3);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px + 18, py + 15, 8, 5);
    });
    drawPlantPot(ctx, 42, 112);
    drawPlantPot(ctx, 42, 402);
    drawPlantPot(ctx, 762, 112);
    drawPlantPot(ctx, 762, 402);

    // Mesa Executiva do Assessor (boss_mesa_executiva.png 84x150 na lateral direita + fallback procedural)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath(); ctx.roundRect(644, 174, 84, 148, 8); ctx.fill();
    const drewDesk = SpritesAssessoria && SpritesAssessoria.drawPixelSprite &&
      SpritesAssessoria.drawPixelSprite(ctx, 'boss_mesa_executiva', 638, 168, 84, 150, 0, 0);
    if (!drewDesk) {
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.roundRect(642, 168, 76, 148, 8); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.roundRect(648, 174, 64, 134, 6); ctx.fill();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = '#064e3b';
      ctx.beginPath(); ctx.roundRect(654, 212, 40, 62, 4); ctx.fill();
      ctx.strokeStyle = '#10b981'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(682, 182, 22, 26);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(684, 184, 14, 22);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.roundRect(658, 280, 22, 14, 3); ctx.fill();
      ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 1; ctx.stroke();

      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.roundRect(665, 230, 18, 18, 4); ctx.fill();
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(667, 247, 14, 5);
    }
  }

  function drawAssessoria(ctx, state, t, bossActive) {
    const isBoss = !!bossActive;
    drawCachedStaticLayer(
      ctx,
      'assessoria',
      `boss=${isBoss ? 1 : 0}`,
      (offCtx) => drawAssessoriaStatic(offCtx, isBoss)
    );

    // Ponteiro animado do relógio
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(690, 34); ctx.lineTo(690 + Math.cos(t * 1.5) * 9, 34 + Math.sin(t * 1.5) * 9); ctx.stroke();

    // Aura dourada pulsante do protocolo na mesa
    const glow = 0.5 + 0.5 * Math.sin(t * 7);
    const rg = ctx.createRadialGradient(679, 242, 4, 679, 242, 28 + glow * 5);
    rg.addColorStop(0, `rgba(250, 204, 21, ${0.42 + glow * 0.2})`);
    rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(679, 242, 28 + glow * 5, 0, Math.PI * 2); ctx.fill();

    if (isBoss) {
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 + glow * 0.45})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(596, 180, 44, 126);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ENTREGAR', 618, 173);
    }
  }

  // ==================== 8) ORLA DO RIO VERMELHO (TÍTULO & COMEMORAÇÃO) ====================
  function drawCelebration(ctx, t, isTitle = false) {
    const bg = window.OETR.Sprites.getBgImage && window.OETR.Sprites.getBgImage('title');
    if (bg) {
      drawCachedStaticLayer(
        ctx,
        'celebration_bg',
        'title_bg',
        (offCtx) => {
          offCtx.save();
          offCtx.imageSmoothingEnabled = true;
          if ('imageSmoothingQuality' in offCtx) offCtx.imageSmoothingQuality = 'high';
          offCtx.drawImage(bg, 0, 0, W, H);
          offCtx.restore();
        },
        { smoothBlit: true }
      );
      // Leve cintilação dourada nas águas do pôr do sol
      ctx.fillStyle = 'rgba(254, 249, 195, 0.55)';
      for (let i = 0; i < 12; i++) {
        const rx = 180 + ((i * 29 + Math.sin(t * 2 + i) * 14) % 120);
        const ry = 235 + (i % 5) * 14;
        if (Math.sin(t * 4 + i * 1.7) > 0.25) {
          ctx.fillRect(rx, ry, 10, 2);
        }
      }
      // Em modo comemoração: fogos de artifício e bandeirinhas festivas no céu!
      if (!isTitle) {
        const bursts = [
          { x: 185, y: 82, col: '#facc15', ph: 0 },
          { x: 405, y: 68, col: '#4ade80', ph: 1.2 },
          { x: 615, y: 86, col: '#38bdf8', ph: 2.3 },
        ];
        bursts.forEach(b => {
          const cycle = (t + b.ph) % 2.4;
          if (cycle < 1.35) {
            const r = cycle * 34;
            const a = Math.max(0, 1 - cycle / 1.35);
            ctx.fillStyle = b.col;
            ctx.globalAlpha = a;
            for (let k = 0; k < 12; k++) {
              const ang = (k / 12) * Math.PI * 2;
              ctx.fillRect(b.x + Math.cos(ang) * r, b.y + Math.sin(ang) * r, 4, 4);
            }
            ctx.globalAlpha = 1;
          }
        });
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(400, 26, 800, 10); ctx.stroke();
        const colors = ['#0284c7', '#16a34a', '#facc15', '#ea580c', '#a855f7'];
        for (let x = 18; x < W - 18; x += 34) {
          const sag = Math.sin((x / W) * Math.PI) * 10;
          ctx.fillStyle = colors[(x / 34 | 0) % colors.length];
          ctx.beginPath();
          ctx.moveTo(x, 10 + sag);
          ctx.lineTo(x + 22, 10 + sag);
          ctx.lineTo(x + 11, 28 + sag + Math.sin(t * 4 + x) * 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      return;
    }

    // Fallback procedural caso a imagem ainda esteja carregando
    const sky = ctx.createLinearGradient(0, 0, 0, 165);
    if (isTitle) {
      sky.addColorStop(0, '#082f49');
      sky.addColorStop(0.55, '#0284c7');
      sky.addColorStop(1, '#fb923c');
    } else {
      sky.addColorStop(0, '#082f49');
      sky.addColorStop(0.65, '#0369a1');
      sky.addColorStop(1, '#38bdf8');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 165);

    // Sol / Lua refletindo na água
    ctx.fillStyle = isTitle ? 'rgba(254, 240, 138, 0.92)' : 'rgba(224, 242, 254, 0.85)';
    ctx.beginPath(); ctx.arc(isTitle ? 650 : 120, isTitle ? 112 : 66, isTitle ? 32 : 20, 0, Math.PI * 2); ctx.fill();

    // Nuvens suaves deslizando
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    [0, 240, 510].forEach((ox, i) => {
      const cx = ((ox + t * (10 + i * 3)) % (W + 140)) - 70;
      const cy = 44 + (i % 2) * 28;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 78, 16, 8);
      ctx.roundRect(cx + 16, cy - 9, 44, 14, 7);
      ctx.fill();
    });

    // Fogos de artifício animados na comemoração!
    if (!isTitle) {
      const bursts = [
        { x: 170, y: 66, col: '#facc15', ph: 0 },
        { x: 400, y: 52, col: '#4ade80', ph: 1.4 },
        { x: 645, y: 74, col: '#38bdf8', ph: 2.7 },
      ];
      bursts.forEach(b => {
        const cycle = (t + b.ph) % 2.4;
        if (cycle < 1.3) {
          const r = cycle * 32;
          const a = Math.max(0, 1 - cycle / 1.3);
          ctx.fillStyle = b.col;
          ctx.globalAlpha = a;
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            ctx.fillRect(b.x + Math.cos(ang) * r, b.y + Math.sin(ang) * r, 3.5, 3.5);
          }
          ctx.globalAlpha = 1;
        }
      });
    }

    // Silhueta distante da orla de Salvador no horizonte
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    [[20, 118, 34, 18], [60, 110, 26, 26], [96, 120, 42, 16], [670, 112, 32, 24], [712, 104, 28, 32], [748, 118, 38, 18]].forEach(([bx, by, bw, bh]) => {
      ctx.fillRect(bx, by, bw, bh);
    });

    // Mar do Rio Vermelho com reflexo cintilante
    const sea = ctx.createLinearGradient(0, 134, 0, 204);
    sea.addColorStop(0, '#0369a1');
    sea.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 134, W, 70);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    for (let i = 0; i < 20; i++) {
      const wx = ((i * 59 + t * 24) % (W + 30)) - 15;
      ctx.fillRect(wx, 144 + (i % 3) * 18, 22, 3);
    }

    // Mureta da orla + Calçadão em pedras portuguesas!
    ctx.fillStyle = getPattern('calcadao', ctx);
    ctx.fillRect(0, 202, W, H - 202);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 196, W, 10);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 205, W, 3);

    // Coqueiros nas extremidades do calçadão do Rio Vermelho
    drawPalmTree(ctx, 56, 238, t, 1.15);
    drawPalmTree(ctx, 748, 242, t + 1.1, 1.15);

    // Postes da orla com halo de luz quente
    [205, 595].forEach(lx => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(lx - 2, 148, 4, 52);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(lx, 146, 5, 0, Math.PI * 2); ctx.fill();
      const lg = ctx.createRadialGradient(lx, 146, 3, lx, 146, 26);
      lg.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
      lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, 146, 26, 0, Math.PI * 2); ctx.fill();
    });

    // Bandeirinhas festivas (só na celebração)
    if (!isTitle) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(400, 26, 800, 12); ctx.stroke();
      const colors = ['#0284c7', '#16a34a', '#facc15', '#ea580c', '#a855f7'];
      for (let x = 18; x < W - 18; x += 34) {
        const sag = Math.sin((x / W) * Math.PI) * 10;
        ctx.fillStyle = colors[(x / 34 | 0) % colors.length];
        ctx.beginPath();
        ctx.moveTo(x, 12 + sag);
        ctx.lineTo(x + 22, 12 + sag);
        ctx.lineTo(x + 11, 30 + sag + Math.sin(t * 4 + x) * 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  return {
    W,
    H,
    OVERWORLD_NODES,
    clearStaticCache,
    getOverworldPortraitChipAt,
    drawRioVermelho,
    drawOverworld,
    drawBolandeira,
    drawPiraja,
    drawFederacao,
    drawCabula,
    drawAssessoria,
    drawCelebration,
  };
});
