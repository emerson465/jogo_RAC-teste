/**
 * ============================================================================
 * SPRITES, RETRATOS E PROPS EM PIXEL ART 16-BIT (QUALIDADE STARDEW / GBA)
 * ============================================================================
 * Inclui contornos nítidos (outlines), sombreamento multi-tom, iluminação,
 * animação de respiração/caminhada e retratos expressivos de alta definição.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Sprites = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  // Polyfill leve para ctx.roundRect em navegadores sem suporte nativo
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      let r = [0, 0, 0, 0];
      if (typeof radii === 'number') {
        r = [radii, radii, radii, radii];
      } else if (Array.isArray(radii)) {
        if (radii.length === 1) r = [radii[0], radii[0], radii[0], radii[0]];
        else if (radii.length === 2) r = [radii[0], radii[1], radii[0], radii[1]];
        else if (radii.length === 3) r = [radii[0], radii[1], radii[2], radii[1]];
        else if (radii.length >= 4) r = [radii[0], radii[1], radii[2], radii[3]];
      }
      const maxR = Math.min(Math.abs(w) / 2, Math.abs(h) / 2);
      const [tl, tr, br, bl] = r.map(v => Math.max(0, Math.min(v || 0, maxR)));
      this.moveTo(x + tl, y);
      this.lineTo(x + w - tr, y);
      this.quadraticCurveTo(x + w, y, x + w, y + tr);
      this.lineTo(x + w, y + h - br);
      this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
      this.lineTo(x + bl, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - bl);
      this.lineTo(x, y + tl);
      this.quadraticCurveTo(x, y, x + tl, y);
      this.closePath();
      return this;
    };
  }

  const portraitCache = {};
  const failedPortraits = new Set();

  // ==================== PRÉ-CARREGAMENTO DOS ASSETS PIXEL ART ====================
  const ASSET_PORTRAITS = ['gerente', 'bolandeira', 'piraja', 'federacao', 'cabula', 'rafael', 'assessor'];
  const ASSET_SPRITES = [
    'gerente', 'bolandeira', 'piraja', 'federacao', 'cabula', 'rafael', 'assessor',
    'barcino', 'hydrosistem', 'ramalOp', 'programador',
  ];
  const ASSET_TRUCKS = ['barcino', 'hydrosistem', 'rede', 'ramal'];
  const ASSET_VER = '?v=sups8';
  const ASSET_BGS = {
    title: `assets/bg/title_salvador.jpg${ASSET_VER}`,
    overworld: `assets/bg/overworld_salvador.jpg${ASSET_VER}`,
    tile_sidewalk: `assets/bg/tile_calcada_pedra.png${ASSET_VER}`,
    tile_asphalt: `assets/bg/tile_asfalto.png${ASSET_VER}`,
    tile_grass: `assets/bg/tile_grama.png${ASSET_VER}`,
    tile_office: `assets/bg/tile_piso_escritorio.png${ASSET_VER}`,
  };
  const ASSET_PROPS = {
    obstacle_obra: 'assets/sprites/cabula_obra_cavalete.png',
    obstacle_docs: 'assets/sprites/cabula_pilha_papeis.png',
    obstacle_rain: 'assets/sprites/cabula_nuvem_chuva.png',
    pickup_coffee: 'assets/sprites/cabula_cafe_expresso.png',
    cabula_entrega_ss: 'assets/sprites/cabula_entrega_ss.png',
    pv_bueiro: 'assets/sprites/bolandeira_pv_bueiro.png',
    marker_rede: 'assets/sprites/federacao_beacon_rede.png',
    marker_ramal: 'assets/sprites/federacao_beacon_ramal.png',
    boss_nota_tecnica: 'assets/sprites/boss_nota_tecnica.png',
    boss_mesa_executiva: 'assets/sprites/boss_mesa_executiva.png',
    boss_armario_carimbos: 'assets/sprites/boss_armario_carimbos.png',
    boss_planta_escritorio: 'assets/sprites/boss_planta_escritorio.png',
    prop_coqueiro_salvador: 'assets/sprites/prop_coqueiro_salvador.png',
    prop_poste_urbano: 'assets/sprites/prop_poste_urbano.png',
  };

  const sheetImgs = {};
  const spriteImgs = {};
  const truckImgs = {};
  const bgImgs = {};
  const propImgs = {};

  const VERSIONED_ROLES = new Set(['gerente', 'bolandeira', 'piraja', 'federacao', 'cabula', 'rafael', 'assessor']);
  let assetsLoadedOnce = false;
  let assetReadyStamp = 0;

  function bumpAssetReadyStamp() {
    assetReadyStamp += 1;
  }

  function getAssetReadyStamp() {
    return assetReadyStamp;
  }

  function isMobileSheetProfile() {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      return true;
    }
    return window.innerWidth <= 640;
  }

  function getMaxSheetWidth() {
    return isMobileSheetProfile() ? 1024 : 2048;
  }

  function getImgWidth(im) {
    if (!im) return 0;
    return im.naturalWidth !== undefined ? im.naturalWidth : (im.width || 0);
  }

  function getImgHeight(im) {
    if (!im) return 0;
    return im.naturalHeight !== undefined ? im.naturalHeight : (im.height || 0);
  }

  function downscaleSheetIfNeeded(im) {
    if (typeof document === 'undefined' || !im) return null;
    const nw = getImgWidth(im);
    const nh = getImgHeight(im);
    const maxW = getMaxSheetWidth();
    if (nw <= 0 || nh <= 0 || nw <= maxW) return null;
    const scale = maxW / nw;
    const targetW = maxW;
    const targetH = Math.max(1, Math.round(nh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const cctx = canvas.getContext('2d');
    if (!cctx) return null;
    cctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in cctx) cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(im, 0, 0, targetW, targetH);
    canvas._isDownscaledSheet = true;
    return canvas;
  }

  // Mapa multi-role de spritesheets animados (HD / sequenciais: idle, running, celebrate)
  const ROLE_ANIM_SHEETS = {
    gerente: {
      running: {
        src: `assets/spritesheets/marilia_correndo_sheet_hd.png${ASSET_VER}`,
        layout: 'directional',
        cols: 8,
        rows: 4,
        animScale: 1.2,
        footRatio: 261 / 288,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/marilia_parado_comemorando_sheet_hd.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.92,
        footRatio: 552 / 576,
        zeroCelebJump: true,
      },
    },
    bolandeira: {
      idle: {
        src: `assets/spritesheets/supervisor_bolandeira_idle_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_bolandeira_idle_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.93,
        footRatio: 536 / 576,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/supervisor_bolandeira_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_bolandeira_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9449,
        footRatio: 566 / 576,
        zeroCelebJump: true,
      },
    },
    piraja: {
      idle: {
        src: `assets/spritesheets/supervisor_piraja_idle_provisorio_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/piraja_sheet.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9375,
        footRatio: 540 / 576,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/supervisor_piraja_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_piraja_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 1.0165,
        footRatio: 545 / 576,
        zeroCelebJump: true,
      },
    },
    federacao: {
      idle: {
        src: `assets/spritesheets/supervisor_federacao_idle_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_federacao_idle_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.92,
        footRatio: 537 / 576,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/supervisor_federacao_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_federacao_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 1.0938,
        footRatio: 613 / 672,
        zeroCelebJump: true,
      },
    },
    cabula: {
      idle: {
        src: `assets/spritesheets/supervisor_cabula_idle_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_cabula_idle_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9467,
        footRatio: 525 / 576,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/supervisor_cabula_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/supervisor_cabula_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9524,
        footRatio: 534 / 576,
        zeroCelebJump: true,
      },
    },
    rafael: {
      idle: {
        src: `assets/spritesheets/gerente_rafael_idle_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/gerente_rafael_idle_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9621,
        footRatio: 544 / 576,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/gerente_rafael_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/gerente_rafael_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 1.1267,
        footRatio: 613 / 672,
        zeroCelebJump: true,
      },
    },
    assessor: {
      default: {
        src: `assets/spritesheets/assessor_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/assessor_sheet.png${ASSET_VER}`,
        layout: 'directional',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 1.0094,
        footRatio: 715 / 768,
        zeroCelebJump: false,
        walkStartCol: 1,
      },
      idle: {
        src: `assets/spritesheets/assessor_idle_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/assessor_idle_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 0.9335,
        footRatio: 932 / 960,
        zeroCelebJump: false,
      },
      celebrate: {
        src: `assets/spritesheets/assessor_comemorando_sheet_hd.png${ASSET_VER}`,
        fallbackSrc: `assets/spritesheets/assessor_comemorando_sheet_512x384.png${ASSET_VER}`,
        layout: 'sequential',
        cols: 8,
        rows: 4,
        fps: 6.0,
        animScale: 1.0268,
        footRatio: 1038 / 1056,
        zeroCelebJump: true,
      },
    },
  };

  function loadImg(src, callbacks = null) {
    if (typeof Image === 'undefined') {
      return { src, complete: false, naturalWidth: 0, naturalHeight: 0 };
    }
    const im = new Image();
    const onLoad = callbacks && callbacks.onLoad;
    const onError = callbacks && callbacks.onError;
    im.onload = () => {
      bumpAssetReadyStamp();
      if (onLoad) onLoad(im);
    };
    im.onerror = () => {
      bumpAssetReadyStamp();
      if (onError) onError(im);
    };
    im.src = src;
    // Suporte a MockImage síncrono em testes Node sem disparo automático de onload/onerror
    if (im.complete) {
      bumpAssetReadyStamp();
      if (im.naturalWidth > 0) {
        if (onLoad) onLoad(im);
      } else if (onError) {
        onError(im);
      }
    }
    return im;
  }

  function isImgReady(im) {
    if (!im) return false;
    if (im._isDownscaledSheet || (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement)) {
      return im.width > 0 && im.height > 0;
    }
    return !!(im.complete && getImgWidth(im) > 0);
  }

  const roleAnimImgs = {};
  function getAssetVersionForRole(role) {
    return VERSIONED_ROLES.has(role) ? ASSET_VER : '';
  }

  function loadAll() {
    if (assetsLoadedOnce) return;
    assetsLoadedOnce = true;
    ASSET_SPRITES.forEach(k => {
      const ver = getAssetVersionForRole(k);
      sheetImgs[k] = loadImg(`assets/spritesheets/${k}_sheet.png${ver}`, {
        onLoad: (im) => {
          const prepared = downscaleSheetIfNeeded(im);
          if (prepared) {
            sheetImgs[k] = prepared;
          }
        },
      });
      spriteImgs[k] = loadImg(`assets/sprites/${k}.png${ver}`);
    });
    Object.keys(ROLE_ANIM_SHEETS).forEach(role => {
      roleAnimImgs[role] = {};
      const modes = ROLE_ANIM_SHEETS[role];
      Object.keys(modes).forEach(mode => {
        const spec = modes[mode];
        const entry = {
          primary: null,
          fallback: null,
          prepared: null,
          downscaled: false,
          fallbackRequested: false,
          spec,
        };
        const triggerFallback = () => {
          if (entry.fallbackRequested || !spec.fallbackSrc) return;
          entry.fallbackRequested = true;
          entry.fallback = loadImg(spec.fallbackSrc);
        };
        roleAnimImgs[role][mode] = entry;
        entry.primary = loadImg(spec.src, {
          onLoad: (im) => {
            const prepared = downscaleSheetIfNeeded(im);
            if (prepared) {
              entry.prepared = prepared;
              entry.downscaled = true;
              entry.primary = null;
            }
          },
          onError: triggerFallback,
        });
      });
    });
    ASSET_TRUCKS.forEach(k => { truckImgs[k] = loadImg(`assets/sprites/truck_${k}.png`); });
    Object.keys(ASSET_BGS).forEach(k => { bgImgs[k] = loadImg(ASSET_BGS[k]); });
    Object.keys(ASSET_PROPS).forEach(k => {
      if (!propImgs[k]) propImgs[k] = loadImg(ASSET_PROPS[k]);
    });
  }
  loadAll();

  function getRoleAnimSpec(role, mode) {
    const modes = ROLE_ANIM_SHEETS[role];
    if (!modes) return null;
    if (modes[mode]) return modes[mode];
    if (mode === 'idle_hd' && modes.idle) return modes.idle;
    if (mode === 'idle' && modes.idle_hd) return modes.idle_hd;
    return null;
  }

  function resolveRoleAnim(role, opts = {}, frame = 0, dir = 'down') {
    const roleImgs = roleAnimImgs[role];
    const roleSpecs = ROLE_ANIM_SHEETS[role];
    if (!roleImgs || !roleSpecs) return null;

    const idleKey = roleSpecs.idle ? 'idle' : (roleSpecs.idle_hd ? 'idle_hd' : null);
    let mode = null;
    if (opts.celebrate && roleSpecs.celebrate) {
      mode = 'celebrate';
    } else if (opts.celebrate && !roleSpecs.celebrate && frame === 0 && dir === 'down' && idleKey) {
      mode = idleKey;
    } else if (opts.running && frame > 0 && roleSpecs.running) {
      mode = 'running';
    } else if (!opts.celebrate && frame === 0 && dir === 'down' && idleKey) {
      mode = idleKey;
    } else if (roleSpecs.default) {
      mode = 'default';
    }
    if (!mode || !roleImgs[mode]) return null;

    const entry = roleImgs[mode];
    if (entry.prepared && isImgReady(entry.prepared)) {
      return { mode, sheet: entry.prepared, spec: entry.spec, isFallback: false, isDownscaled: entry.downscaled };
    }
    if (isImgReady(entry.primary)) {
      const prepared = downscaleSheetIfNeeded(entry.primary);
      if (prepared) {
        entry.prepared = prepared;
        entry.downscaled = true;
        entry.primary = null;
        return { mode, sheet: prepared, spec: entry.spec, isFallback: false, isDownscaled: true };
      }
      return { mode, sheet: entry.primary, spec: entry.spec, isFallback: false, isDownscaled: false };
    }
    if (entry.primary && entry.primary.complete && getImgWidth(entry.primary) === 0 && !entry.fallbackRequested && entry.spec.fallbackSrc) {
      entry.fallbackRequested = true;
      entry.fallback = loadImg(entry.spec.fallbackSrc);
    }
    if (entry.fallback && isImgReady(entry.fallback)) {
      return { mode, sheet: entry.fallback, spec: entry.spec, isFallback: true, isDownscaled: false };
    }
    return null;
  }

  function getRoleAssetUrls(role) {
    const ver = getAssetVersionForRole(role);
    const anims = {};
    if (ROLE_ANIM_SHEETS[role]) {
      Object.keys(ROLE_ANIM_SHEETS[role]).forEach(mode => {
        anims[mode] = { ...ROLE_ANIM_SHEETS[role][mode] };
      });
    }
    return {
      portrait: ASSET_PORTRAITS.includes(role) ? `assets/portraits/${role}.png${ver}` : null,
      sprite: ASSET_SPRITES.includes(role) ? `assets/sprites/${role}.png${ver}` : null,
      sheet: ASSET_SPRITES.includes(role) ? `assets/spritesheets/${role}_sheet.png${ver}` : null,
      anims,
    };
  }

  const DIR_TO_ROW = { down: 0, left: 1, right: 2, up: 3 };

  function getBgImage(key) {
    const im = bgImgs[key];
    return im && im.complete && im.naturalWidth > 0 ? im : null;
  }

  function getPropImage(key) {
    const im = propImgs[key];
    return isImgReady(im) ? im : null;
  }

  function registerPropAsset(key, src) {
    if (!key || !src) return;
    propImgs[key] = loadImg(src);
  }

  function drawPixelSprite(ctx, key, x, y, w, h, anchorX = 0.5, anchorY = 0.5) {
    const im = propImgs[key];
    if (!isImgReady(im)) return false;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, Math.round(x - w * anchorX), Math.round(y - h * anchorY), Math.round(w), Math.round(h));
    ctx.imageSmoothingEnabled = prevSmooth;
    return true;
  }

  function tryDrawPropAsset(ctx, key, x, y, w, h) {
    return drawPixelSprite(ctx, key, x, y, w, h, 0.5, 0.5);
  }

  const STYLES = {
    gerente: {
      skin: '#f4c7a1', skinHi: '#fde0c4', skinShade: '#d59a72',
      hair: '#2a1b18', hairMid: '#432b24', hairHi: '#6b453a', hairStyle: 'long',
      outfit: '#0284c7', outfitHi: '#38bdf8', outfitDark: '#035388',
      shirt: '#f8fafc', accent: '#facc15', pants: '#1e293b', shoe: '#0f172a',
      glasses: false, hat: null,
      bgTop: '#0369a1', bgBot: '#082f49', ring: '#38bdf8',
    },
    bolandeira: {
      skin: '#c48358', skinHi: '#dc9d72', skinShade: '#9a5f3b',
      hair: '#94a3b8', hairMid: '#cbd5e1', hairHi: '#e2e8f0', hairStyle: 'short',
      outfit: '#476b99', outfitHi: '#e2e8f0', outfitDark: '#2c486e',
      shirt: '#f8fafc', accent: '#1d4ed8', pants: '#1e3a5f', shoe: '#f8fafc',
      glasses: true, beard: true, plaid: true, hat: null,
      bgTop: '#1d4ed8', bgBot: '#0f294a', ring: '#60a5fa',
    },
    piraja: {
      skin: '#d4956a', skinHi: '#e8ae84', skinShade: '#a66d46',
      hair: '#1f1715', hairMid: '#3a2b26', hairHi: '#5c463e', hairStyle: 'short',
      outfit: '#bfdbfe', outfitHi: '#f8fafc', outfitDark: '#93c5fd',
      shirt: '#eff6ff', accent: '#3b82f6', pants: '#1b4332', shoe: '#0f172a',
      glasses: false, beard: true, floral: true, rightWatch: true, hat: null,
      bgTop: '#0284c7', bgBot: '#0f172a', ring: '#60a5fa',
    },
    federacao: {
      skin: '#d89b72', skinHi: '#ebb692', skinShade: '#b27752',
      hair: '#231915', hairMid: '#3a2a23', hairHi: '#594238', hairStyle: 'short',
      outfit: '#1e293b', outfitHi: '#334155', outfitDark: '#0f172a',
      shirt: '#1e293b', accent: '#2563eb', pants: '#111827', shoe: '#f8fafc',
      glasses: true, beard: true, hat: null,
      bgTop: '#1d4ed8', bgBot: '#172554', ring: '#60a5fa',
    },
    cabula: {
      skin: '#c6875c', skinHi: '#de9f74', skinShade: '#9c623d',
      hair: '#64748b', hairMid: '#94a3b8', hairHi: '#cbd5e1', hairStyle: 'bald',
      outfit: '#6b705c', outfitHi: '#8a9078', outfitDark: '#4a4e3f',
      shirt: '#585d4b', accent: '#2563eb', pants: '#1e293b', shoe: '#f8fafc',
      glasses: true, beard: true, smartwatch: true, hat: null,
      bgTop: '#365314', bgBot: '#1a2e05', ring: '#84cc16',
    },
    rafael: {
      skin: '#cf8e63', skinHi: '#e4a77d', skinShade: '#a66842',
      hair: '#3f3f46', hairMid: '#64748b', hairHi: '#cbd5e1', hairStyle: 'short',
      outfit: '#93c5fd', outfitHi: '#f8fafc', outfitDark: '#60a5fa',
      shirt: '#e0f2fe', accent: '#78350f', pants: '#1d4ed8', shoe: '#451a03',
      glasses: true, beard: false, striped: true, pocketPen: true, watch: true, hat: null,
      bgTop: '#0284c7', bgBot: '#0f294a', ring: '#7dd3fc',
    },
    assessor: {
      skin: '#d99e73', skinHi: '#efb991', skinShade: '#b0754d',
      hair: '#27272a', hairMid: '#3f3f46', hairHi: '#71717a', hairSides: '#94a3b8', hairStyle: 'slick',
      outfit: '#cbd5e1', outfitHi: '#f8fafc', outfitDark: '#94a3b8',
      shirt: '#f8fafc', stripeColor: '#64748b', striped: true,
      accent: '#475569', pants: '#1e293b', shoe: '#0f172a',
      glasses: true, glassesShade: 'rgba(15, 23, 42, 0.35)',
      beard: true, beardColor: '#94a3b8', mustache: true, hat: null,
      bgTop: '#1e3a5f', bgBot: '#0f172a', ring: '#94a3b8',
    },
    barcino: {
      skin: '#d4956a', skinHi: '#e8ae84', skinShade: '#a66d46',
      hair: '#1f2937', hairMid: '#374151', hairHi: '#4b5563', hairStyle: 'short',
      outfit: '#f97316', outfitHi: '#fdba74', outfitDark: '#c2410c',
      shirt: '#38bdf8', accent: '#fef08a', pants: '#1e3a8a', shoe: '#0f172a',
      glasses: false, hat: 'helmet_yellow',
      bgTop: '#c2410c', bgBot: '#431407', ring: '#fdba74',
    },
    hydrosistem: {
      skin: '#e5b18a', skinHi: '#f5caa7', skinShade: '#be8962',
      hair: '#1c1917', hairMid: '#3f3f46', hairHi: '#52525b', hairStyle: 'short',
      outfit: '#0891b2', outfitHi: '#22d3ee', outfitDark: '#164e63',
      shirt: '#e0f2fe', accent: '#bae6fd', pants: '#0f172a', shoe: '#020617',
      glasses: false, hat: 'helmet_blue',
      bgTop: '#0e7490', bgBot: '#083344', ring: '#22d3ee',
    },
    ramalOp: {
      skin: '#b87a52', skinHi: '#d19168', skinShade: '#8c5634',
      hair: '#18181b', hairMid: '#3f3f46', hairHi: '#52525b', hairStyle: 'short',
      outfit: '#0284c7', outfitHi: '#38bdf8', outfitDark: '#075985',
      shirt: '#e0f2fe', accent: '#bae6fd', pants: '#1e293b', shoe: '#0f172a',
      glasses: false, hat: 'cap_blue',
      bgTop: '#0369a1', bgBot: '#082f49', ring: '#38bdf8',
    },
    programador: {
      skin: '#ecc09d', skinHi: '#fad6b9', skinShade: '#c79772',
      hair: '#292524', hairMid: '#44403c', hairHi: '#78716c', hairStyle: 'parted',
      outfit: '#334155', outfitHi: '#475569', outfitDark: '#1e293b',
      shirt: '#dcfce7', accent: '#22c55e', pants: '#0f172a', shoe: '#020617',
      glasses: true, hat: null,
      bgTop: '#166534', bgBot: '#052e16', ring: '#4ade80',
    },
    morador1: {
      skin: '#c6865c', skinHi: '#dd9d73', skinShade: '#9a5f39',
      hair: '#1c1917', hairMid: '#3f3f46', hairHi: '#57534e', hairStyle: 'bun',
      outfit: '#16a34a', outfitHi: '#4ade80', outfitDark: '#166534',
      shirt: '#fef08a', accent: '#ffffff', pants: '#334155', shoe: '#1e293b',
      glasses: false, hat: null,
      bgTop: '#15803d', bgBot: '#052e16', ring: '#4ade80',
    },
    morador2: {
      skin: '#e3ae85', skinHi: '#f6c8a2', skinShade: '#bc865e',
      hair: '#27272a', hairMid: '#3f3f46', hairHi: '#71717a', hairStyle: 'short',
      outfit: '#eab308', outfitHi: '#fde047', outfitDark: '#a16207',
      shirt: '#ffffff', accent: '#38bdf8', pants: '#1d4ed8', shoe: '#0f172a',
      glasses: false, hat: null,
      bgTop: '#a16207', bgBot: '#422006', ring: '#fde047',
    },
    sistema: {
      bgTop: '#991b1b', bgBot: '#270a0a', ring: '#f97316',
    },
  };

  function rr(ctx, x, y, w, h, r, fill, stroke, lw = 2) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  /**
   * Personagem 16-bit Chibi-RPG detalhado com contorno escuro, sombreamento e respiração
   */
  function drawCharacter(ctx, cx, cy, role, opts = {}) {
    const s = STYLES[role] || STYLES.gerente;
    const dir = opts.dir || 'down';
    const frame = opts.frame || 0;
    const t = opts.time || 0;
    const isMoving = frame !== 0;
    const idleBreath = !isMoving && !opts.celebrate ? Math.sin(t * 3.0 + cx * 0.1) * 1.1 : 0;
    const jumpBob = opts.celebrate ? Math.abs(Math.sin(t * 6.4 + cx * 0.05)) * 9 : (frame % 2 === 1 ? 3 : 0);
    const walkSwing = frame === 1 ? -2.4 : frame === 3 ? 2.4 : 0;
    const OL = '#0f172a'; // Outline 16-bit nítido

    // Se temos o Spritesheet carregado:
    // - `ROLE_ANIM_SHEETS` (multi-role): suporta sheets HD/sequenciais por role (`idle` / `idle_hd`, `running`, `celebrate`)
    //   - `gerente`: `marilia_parado_comemorando_sheet_hd.png` (8x4 = 3072x2304), `marilia_correndo_sheet_hd.png` (8x4 = 1536x1152)
    //   - `bolandeira`: `supervisor_bolandeira_idle_sheet_hd.png` (3072x2304) e `supervisor_bolandeira_comemorando_sheet_hd.png` (3072x2304), ambos com fallback 512x384
    //   - `piraja`: `supervisor_piraja_idle_provisorio_sheet_hd.png` (3072x2304, fallback `piraja_sheet.png`) e `supervisor_piraja_comemorando_sheet_hd.png` (3072x2304, fallback 512x384)
    //   - `federacao`: `supervisor_federacao_idle_sheet_hd.png` (3072x2304) e `supervisor_federacao_comemorando_sheet_hd.png` (3584x2688), ambos com fallback 512x384
    //   - `cabula`: `supervisor_cabula_idle_sheet_hd.png` (3072x2304) e `supervisor_cabula_comemorando_sheet_hd.png` (3072x2304), ambos com fallback 512x384
    //   - `rafael`: `gerente_rafael_idle_sheet_hd.png` (3072x2304) e `gerente_rafael_comemorando_sheet_hd.png` (3584x2688), ambos com fallback 512x384
    //   - `assessor`: `assessor_sheet_hd.png` (4096x3072, 4-dir), `assessor_idle_sheet_hd.png` (5120x3840, 8x4), `assessor_comemorando_sheet_hd.png` (5632x4224, 8x4), todos com fallback 512x384
    // - `gerente_sheet.png` (8x7 = 1280x1680, células 160x240): Rows 0..3 Walk (8 quadros), Rows 4..6 Marília Parado Idle (24 quadros)
    // - Demais personagens (8x4 = 512x384, células 64x96): Col 0 Idle, Cols 1..6 Walk 6 quadros, Col 7 Celebrate!
    const resolvedAnim = resolveRoleAnim(role, opts, frame, dir);
    let sheet = resolvedAnim ? resolvedAnim.sheet : sheetImgs[role];
    const animMode = resolvedAnim ? resolvedAnim.mode : 'default';
    const animSpec = resolvedAnim ? resolvedAnim.spec : null;

    if (isImgReady(sheet)) {
      const sheetW = getImgWidth(sheet);
      const sheetH = getImgHeight(sheet);
      const isDownscaled = !!(sheet && sheet._isDownscaledSheet);
      const isHdSheet = sheetW >= 1024 && sheetW % 8 === 0;
      const cellW = isHdSheet ? sheetW / 8 : 64;
      const cellH = isHdSheet ? Math.round(cellW * 1.5) : 96;
      const maxCols = Math.max(1, Math.floor(sheetW / cellW));
      const maxRows = Math.max(1, Math.floor(sheetH / cellH));
      let row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
      let col = 0;

      const celebWave = opts.celebrate ? Math.abs(Math.sin(t * 5.8 + cx * 0.05)) : 0;
      const celebJump = (animSpec && animSpec.zeroCelebJump) ? 0 : celebWave * 9;

      if (animSpec && animSpec.layout === 'sequential') {
        // Quadros sequenciais em grade 8x4 (varrendo linhas x colunas de forma fluida)
        const totalSeq = maxCols * maxRows;
        const seqFps = animSpec.fps || 6.0;
        const seqIdx = Math.floor(t * seqFps) % totalSeq;
        row = Math.floor(seqIdx / maxCols);
        col = seqIdx % maxCols;
      } else if (animSpec && animSpec.layout === 'directional') {
        // 4 direções x 8 frames em grade 8x4
        row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
        if (frame > 0) {
          const walkStart = animSpec.walkStartCol || 0;
          const walkSpan = Math.max(1, maxCols - walkStart);
          col = walkStart + ((frame - 1) % walkSpan);
        } else {
          col = 0;
        }
      } else if (role === 'gerente' && maxRows >= 7) {
        // Sheet HD 8x7 da Marília (andando nas 4 direções + 24 quadros de marilia_parado)
        if (opts.celebrate) {
          row = 4;
          col = celebWave > 0.4 ? 2 : 0;
        } else if (frame > 0) {
          row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
          col = (frame - 1) % maxCols;
        } else if (dir === 'down') {
          const idleTotal = (maxRows - 4) * maxCols;
          const idleIdx = Math.floor(t * 6.0) % idleTotal;
          row = 4 + Math.floor(idleIdx / maxCols);
          col = idleIdx % maxCols;
        } else {
          row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
          col = 0;
        }
      } else if (role === 'gerente' && maxRows === 5) {
        // Fallback legado 8x5
        if (opts.celebrate) {
          row = 0;
          col = celebWave > 0.4 ? 7 : 0;
        } else if (frame > 0) {
          row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
          col = 1 + ((frame - 1) % 6);
        } else if (dir === 'down') {
          row = 4;
          col = Math.floor(t * 3.2) % 8;
        } else {
          row = DIR_TO_ROW[dir] !== undefined ? DIR_TO_ROW[dir] : 0;
          col = 0;
        }
      } else {
        // Sheet 8x4 dos demais personagens
        if (opts.celebrate) {
          col = celebWave > 0.45 && maxCols >= 8 ? 7 : 0;
        } else if (frame > 0) {
          col = maxCols >= 7 ? (1 + ((frame - 1) % 6)) : (frame % maxCols);
        }
      }

      const scale = opts.scale || 1;
      const animScale = (animSpec && animSpec.animScale) || 1;
      const drawW = Math.round(48 * scale * animScale);
      const drawH = Math.round(72 * scale * animScale);

      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));

      // Sombra dinâmica sincronizada com a passada
      const isEightFrameWalk = role === 'gerente' && (animMode === 'running' || (maxRows >= 7 && frame > 0));
      const isPeakStep = isEightFrameWalk ? (col === 2 || col === 6) : (col === 3 || col === 6);
      const isContactStep = isEightFrameWalk ? (col === 0 || col === 4) : (col === 1 || col === 4);
      const strideShadow = isMoving ? (isPeakStep ? 0.88 : (isContactStep ? 1.08 : 1.0)) : 1.0;
      const shScale = Math.max(0.65, (1 - celebJump * 0.035) * strideShadow);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 14 * shScale * scale, 5.5 * shScale * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Aura de Boss no Assessor
      if (opts.bossAura) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
        const grad = ctx.createRadialGradient(0, -24, 8, 0, -24, 34 + pulse * 7);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, -24, 34 + pulse * 7, 0, Math.PI * 2); ctx.fill();
      }

      // Quadro exato (col, row) do spritesheet + respiração sutil quando parado
      ctx.save();
      ctx.translate(0, -celebJump);
      const suppressIdleBreath = !!(animSpec && animSpec.layout === 'sequential') || (role === 'gerente' && maxRows >= 7 && dir === 'down');
      if (!isMoving && !opts.celebrate && !suppressIdleBreath) {
        const b = idleBreath * 0.011;
        ctx.scale(1 + b, 1 - b);
      }
      if (isHdSheet) {
        ctx.imageSmoothingEnabled = true;
        if ('imageSmoothingQuality' in ctx) {
          ctx.imageSmoothingQuality = isDownscaled
            ? (isMobileSheetProfile() ? 'low' : 'medium')
            : 'high';
        }
      } else {
        ctx.imageSmoothingEnabled = false;
      }
      const footRatio = (animSpec && animSpec.footRatio) || (90 / 96);
      const footOffset = Math.round(drawH * footRatio);
      ctx.drawImage(
        sheet,
        col * cellW, row * cellH, cellW, cellH,
        Math.round(-drawW / 2), -footOffset, drawW, drawH
      );
      ctx.restore();

      // Nota Técnica dourada brilhante nas mãos da Gerente no Ato 3
      if (opts.holdingDoc) {
        const glow = 0.55 + 0.45 * Math.sin(t * 7);
        const docX = dir === 'left' ? -16 : 16;
        const docY = -24 - celebJump;
        const gg = ctx.createRadialGradient(docX, docY, 2, docX, docY, 15);
        gg.addColorStop(0, `rgba(250, 204, 21, ${0.7 * glow})`);
        gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(docX, docY, 15, 0, Math.PI * 2); ctx.fill();
        rr(ctx, docX - 5, docY - 7, 11, 14, 2, '#eab308', '#713f12', 1.6);
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(docX - 3, docY - 5, 7, 10);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(docX - 2, docY - 3, 5, 1.5);
        ctx.fillStyle = '#16a34a'; ctx.fillRect(docX - 2, docY, 5, 1.5);
      }

      // Placa de nome nítida
      if (opts.tag) {
        ctx.font = '700 10px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(opts.tag).width + 12;
        rr(ctx, -tw / 2, 6, tw, 15, 7, 'rgba(15, 23, 42, 0.88)', 'rgba(148, 163, 184, 0.55)', 1);
        ctx.fillStyle = opts.tagColor || '#f8fafc';
        ctx.fillText(opts.tag, 0, 13.8);
      }

      ctx.restore();
      return;
    }

    // Fallback para sprite estático único se o spritesheet ainda estiver carregando
    const img = spriteImgs[role];
    if (img && img.complete && img.naturalWidth > 0) {
      const targetH = opts.scale ? Math.round(58 * opts.scale) : 58;
      const targetW = Math.round((img.naturalWidth / img.naturalHeight) * targetH);

      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));

      // Sombra suave no chão
      const shScale = Math.max(0.65, 1 - jumpBob * 0.035);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 15 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Aura de Boss no Assessor
      if (opts.bossAura) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
        const grad = ctx.createRadialGradient(0, -24, 8, 0, -24, 34 + pulse * 7);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, -24, 34 + pulse * 7, 0, Math.PI * 2); ctx.fill();
      }

      // Animação estilo Stardew / Paper RPG: pulo de passo, balanço lateral e respiração
      ctx.save();
      ctx.translate(0, -jumpBob);
      const tilt = isMoving ? (frame === 1 ? -0.075 : frame === 3 ? 0.075 : 0) : (opts.celebrate ? Math.sin(t * 9 + cx) * 0.06 : 0);
      if (tilt) ctx.rotate(tilt);
      const sx = (dir === 'left' ? -1 : 1) * (1 + idleBreath * 0.014);
      const sy = 1 - idleBreath * 0.016;
      ctx.scale(sx, sy);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(-targetW / 2), -targetH, targetW, targetH);
      ctx.restore();

      // Nota Técnica dourada brilhante nas mãos da Gerente no Ato 3
      if (opts.holdingDoc) {
        const glow = 0.55 + 0.45 * Math.sin(t * 7);
        const gg = ctx.createRadialGradient(16, -24 - jumpBob, 2, 16, -24 - jumpBob, 15);
        gg.addColorStop(0, `rgba(250, 204, 21, ${0.7 * glow})`);
        gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(16, -24 - jumpBob, 15, 0, Math.PI * 2); ctx.fill();
        rr(ctx, 11, -31 - jumpBob, 11, 14, 2, '#eab308', '#713f12', 1.6);
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(13, -29 - jumpBob, 7, 10);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(14, -27 - jumpBob, 5, 1.5);
        ctx.fillStyle = '#16a34a'; ctx.fillRect(14, -24 - jumpBob, 5, 1.5);
      }

      // Placa de nome nítida
      if (opts.tag) {
        ctx.font = '700 10px "Fredoka", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(opts.tag).width + 12;
        rr(ctx, -tw / 2, 6, tw, 15, 7, 'rgba(15, 23, 42, 0.88)', 'rgba(148, 163, 184, 0.55)', 1);
        ctx.fillStyle = opts.tagColor || '#f8fafc';
        ctx.fillText(opts.tag, 0, 13.8);
      }

      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));

    // Sombra suave no chão (encolhe ligeiramente quando pula)
    const shScale = Math.max(0.65, 1 - jumpBob * 0.035);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13 * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura de Boss no Assessor
    if (opts.bossAura) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
      const grad = ctx.createRadialGradient(0, -18, 6, 0, -18, 30 + pulse * 6);
      grad.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -18, 30 + pulse * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -jumpBob);

    // ---- PERNAS & SAPATOS ----
    const legLY = Math.max(0, walkSwing * 0.7);
    const legRY = Math.max(0, -walkSwing * 0.7);
    rr(ctx, -7, -9 + legLY, 6, 9, 2, s.pants, OL, 1.8);
    rr(ctx, 1, -9 + legRY, 6, 9, 2, s.pants, OL, 1.8);
    rr(ctx, -7.5, -2.5 + legLY, 7, 3.5, 1.5, s.shoe, OL, 1.5);
    rr(ctx, 0.5, -2.5 + legRY, 7, 3.5, 1.5, s.shoe, OL, 1.5);

    // ---- BRAÇOS (atrás ou ao lado do tronco) ----
    const armLOff = opts.celebrate ? -10 : walkSwing * 0.9;
    const armROff = opts.celebrate ? -10 : -walkSwing * 0.9;
    rr(ctx, -13, -21 + armLOff + idleBreath * 0.5, 5, 11, 2.5, s.outfitDark, OL, 1.8);
    rr(ctx, -12.5, -12 + armLOff + idleBreath * 0.5, 4, 4, 2, s.skin, OL, 1.4);
    rr(ctx, 8, -21 + armROff + idleBreath * 0.5, 5, 11, 2.5, s.outfitDark, OL, 1.8);
    rr(ctx, 8.5, -12 + armROff + idleBreath * 0.5, 4, 4, 2, s.skin, OL, 1.4);
    if (s.smartwatch) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8.5, -13.2 + armROff + idleBreath * 0.5, 4, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(9.5, -12.9 + armROff + idleBreath * 0.5, 2, 1.4);
    } else if (s.watch) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(8.5, -13.2 + armROff + idleBreath * 0.5, 4, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(9.7, -12.9 + armROff + idleBreath * 0.5, 1.8, 1.4);
    }
    if (s.rightWatch) {
      // Relógio no pulso direito do personagem (esquerda na tela quando de frente)
      const watchX = dir === 'up' ? 8.5 : -12.5;
      const watchArmOff = dir === 'up' ? armROff : armLOff;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(watchX, -13.2 + watchArmOff + idleBreath * 0.5, 4, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(watchX + 1, -12.9 + watchArmOff + idleBreath * 0.5, 2, 1.4);
    }

    // ---- TRONCO / UNIFORME ----
    ctx.save();
    ctx.translate(0, idleBreath * 0.6);
    rr(ctx, -9.5, -23, 19, 15.5, 4, s.outfit, OL, 2);
    // Brilho no ombro + sombra inferior
    ctx.fillStyle = s.outfitHi;
    ctx.fillRect(-7.5, -21.5, 15, 2.5);
    ctx.fillStyle = s.outfitDark;
    ctx.fillRect(-8, -10.5, 16, 2.5);

    // Detalhes frontais (blazer/gravata/colete refletivo/crachá Embasa)
    if (dir !== 'up') {
      if (s.striped) {
        // Camisa social listrada cinza/branca (sem paletó/terno e sem gravata)
        const stripe = s.stripeColor || s.outfitDark;
        for (let sx = -7; sx <= 6; sx += 3.2) {
          ctx.fillStyle = stripe;
          ctx.fillRect(sx, -21.5, 1.3, 12.5);
        }
        ctx.fillStyle = s.skin;
        ctx.beginPath();
        ctx.moveTo(-2.6, -22.5); ctx.lineTo(2.6, -22.5); ctx.lineTo(0, -18.5); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = s.outfitHi;
        ctx.fillRect(-0.8, -18.5, 1.6, 9.5);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8.5, -10, 17, 2);
      } else if (role === 'barcino') {
        // Faixas refletivas de alta visibilidade
        ctx.fillStyle = s.accent;
        ctx.fillRect(-8.5, -15, 17, 2.5);
        ctx.fillRect(-5.5, -21.5, 2.4, 11);
        ctx.fillRect(3.1, -21.5, 2.4, 11);
      } else {
        if (s.plaid) {
          // Estampa xadrez azul/branca discreta
          ctx.fillStyle = s.outfitHi;
          ctx.fillRect(-7.5, -19.5, 15, 1.6);
          ctx.fillRect(-7.5, -15.5, 15, 1.6);
          ctx.fillRect(-5.5, -21.5, 1.8, 10.5);
          ctx.fillRect(0.2, -21.5, 1.8, 10.5);
          ctx.fillRect(5.2, -21.5, 1.8, 10.5);
        } else if (s.striped) {
          // Camisa social listrada azul-clara/branca
          ctx.fillStyle = s.outfitHi;
          for (let sx = -7.2; sx <= 6.8; sx += 2.8) {
            ctx.fillRect(sx, -21.5, 1.2, 10.8);
          }
        }
        if (s.floral) {
          // Detalhe floral azul-claro/branco discreto na camisa
          ctx.fillStyle = s.accent;
          ctx.fillRect(-6.8, -19.5, 2.2, 2.2);
          ctx.fillRect(4.2, -18.5, 2.2, 2.2);
          ctx.fillRect(-5.2, -14.5, 2.2, 2.2);
          ctx.fillRect(2.6, -13.8, 2.2, 2.2);
          ctx.fillStyle = s.outfitHi;
          ctx.fillRect(-4.2, -17.5, 1.8, 1.8);
          ctx.fillRect(5.6, -15.2, 1.8, 1.8);
        }
        // Camisa interna + crachá Embasa azul
        ctx.fillStyle = s.shirt;
        ctx.beginPath();
        ctx.moveTo(-3.5, -22); ctx.lineTo(3.5, -22); ctx.lineTo(0, -14); ctx.closePath();
        ctx.fill();
        if (s.pocketPen) {
          // Crachá à esquerda + bolso com caneta à direita (Gerente Rafael)
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-7.2, -18, 4.4, 5.2);
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(-6.7, -17.3, 3.4, 1.8);
          ctx.fillStyle = s.outfitDark;
          ctx.fillRect(3.2, -17.4, 4.2, 4.2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(4.8, -19.2, 1.3, 3.4);
        } else {
          // Crachá
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(3, -18, 4.5, 5.5);
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(3.5, -17.3, 3.5, 2);
        }
        // Cinto sutil
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8.5, -10, 17, 2);
        ctx.fillStyle = s.accent;
        ctx.fillRect(-1.5, -10, 3, 2);
      }
    }

    // Nota Técnica dourada brilhante nas mãos da Gerente no Ato 3
    if (opts.holdingDoc) {
      const glow = 0.55 + 0.45 * Math.sin(t * 7);
      const gg = ctx.createRadialGradient(13, -13, 2, 13, -13, 14);
      gg.addColorStop(0, `rgba(250, 204, 21, ${0.65 * glow})`);
      gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(13, -13, 14, 0, Math.PI * 2); ctx.fill();

      rr(ctx, 8, -20, 11, 14, 2, '#eab308', '#713f12', 1.6);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(10, -18, 7, 10);
      ctx.fillStyle = '#0284c7'; ctx.fillRect(11, -16, 5, 1.5);
      ctx.fillStyle = '#16a34a'; ctx.fillRect(11, -13, 5, 1.5);
      ctx.fillStyle = '#ea580c'; ctx.fillRect(11, -10, 4, 1.5);
    }

    // ---- CABEÇA (Chibi RPG arredondada) ----
    // Cabelo traseiro longo (atrás do pescoço/rosto)
    if (s.hairStyle === 'long') {
      rr(ctx, -11.5, -39, 23, 21, 7, s.hair, OL, 2);
    }
    if (s.hairStyle === 'bun') {
      ctx.beginPath();
      ctx.arc(0, -42.5, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = s.hair; ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = s.hairHi;
      ctx.fillRect(-2, -45, 3, 2);
    }

    // Rosto
    rr(ctx, -9.5, -39.5, 19, 17, 7, s.skin, OL, 2);
    // Iluminação suave na testa + sombra queixo
    ctx.fillStyle = s.skinHi;
    ctx.fillRect(-5, -37.5, 10, 3);
    ctx.fillStyle = s.skinShade;
    ctx.fillRect(-6, -24.5, 12, 1.8);

    // Orelhas laterais
    ctx.fillStyle = s.skinShade;
    ctx.fillRect(-10.5, -31, 2, 4);
    ctx.fillRect(8.5, -31, 2, 4);

    if (dir === 'up') {
      if (s.hairStyle === 'bald') {
        rr(ctx, -10, -40, 20, 16.5, 6.5, s.skin, OL, 2);
        ctx.fillStyle = s.skinHi;
        ctx.fillRect(-4.5, -37.5, 6, 2.2);
        ctx.fillStyle = s.hair;
        ctx.fillRect(-9.5, -29.5, 19, 3.5);
      } else {
        // Costas da cabeça totalmente cobertas por cabelo sombreado
        rr(ctx, -10, -40.5, 20, 17, 6.5, s.hair, OL, 2);
        ctx.fillStyle = s.hairMid;
        ctx.fillRect(-7, -37.5, 14, 4);
        ctx.fillStyle = s.hairHi;
        ctx.fillRect(-4, -36.5, 7, 2);
      }
    } else {
      if (s.hairStyle === 'bald') {
        // Careca com brilho discreto na testa e têmporas grisalhas
        ctx.fillStyle = s.skinHi;
        ctx.fillRect(-4.5, -38.2, 5.5, 2.2);
        ctx.fillStyle = s.hair;
        ctx.fillRect(-9.8, -33.5, 2.2, 4.5);
        ctx.fillRect(7.6, -33.5, 2.2, 4.5);
      } else {
        // Franja / topo do cabelo
        ctx.fillStyle = s.hair;
        ctx.beginPath();
        ctx.roundRect(-10.5, -41.5, 21, 8.5, [7, 7, 3, 3]);
        ctx.fill();
        ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();

        if (s.hairStyle === 'spiky') {
          ctx.fillStyle = s.hair;
          ctx.beginPath();
          ctx.moveTo(-7, -40); ctx.lineTo(-4, -46); ctx.lineTo(0, -41);
          ctx.lineTo(3, -46.5); ctx.lineTo(6, -40); ctx.lineTo(9, -44); ctx.lineTo(10, -39);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (s.hairStyle === 'long') {
          // Mechas laterais emoldurando o rosto
          ctx.fillStyle = s.hair;
          ctx.fillRect(-10.5, -36, 3.2, 14);
          ctx.fillRect(7.3, -36, 3.2, 14);
        }
        // Brilho de cabelo estilo anime/16-bit
        ctx.fillStyle = s.hairHi;
        ctx.fillRect(-5.5, -39.2, 5, 2);
        ctx.fillRect(1.5, -39.2, 3, 2);
        if (s.hairSides) {
          ctx.fillStyle = s.hairSides;
          ctx.fillRect(-10.2, -35.5, 2.4, 5.5);
          ctx.fillRect(7.8, -35.5, 2.4, 5.5);
        }
      }

      // Olhos expressivos com brilho branco + rubor suave
      const ex = dir === 'left' ? -2.2 : dir === 'right' ? 2.2 : 0;
      const blink = Math.sin(t * 0.9 + cx) > 0.985;

      // Rubor sutil nas bochechas
      ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
      ctx.fillRect(-7 + ex * 0.6, -27.5, 3, 1.8);
      ctx.fillRect(4 + ex * 0.6, -27.5, 3, 1.8);

      if (blink) {
        ctx.fillStyle = OL;
        ctx.fillRect(-5.5 + ex, -30, 3.5, 1.5);
        ctx.fillRect(2 + ex, -30, 3.5, 1.5);
      } else {
        // Olho esquerdo e direito
        ctx.fillStyle = OL;
        ctx.fillRect(-5.5 + ex, -32.2, 3.2, 4.4);
        ctx.fillRect(2.3 + ex, -32.2, 3.2, 4.4);
        // Catchlight branco (dá vida imediata!)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5 + ex, -31.8, 1.4, 1.6);
        ctx.fillRect(2.8 + ex, -31.8, 1.4, 1.6);
      }

      if (s.glasses) {
        if (s.glassesShade) {
          ctx.fillStyle = s.glassesShade;
          ctx.fillRect(-6.6 + ex, -33.2, 5.4, 5.6);
          ctx.fillRect(1.2 + ex, -33.2, 5.4, 5.6);
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-6.6 + ex, -33.2, 5.4, 5.6);
        ctx.strokeRect(1.2 + ex, -33.2, 5.4, 5.6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-1.2 + ex, -30.5, 2.4, 1.2);
      }

      if (s.beard) {
        const beardFill = s.beardColor || s.hair;
        ctx.fillStyle = beardFill;
        ctx.beginPath();
        ctx.roundRect(-7.5 + ex * 0.4, -27.2, 15, 4.8, [1, 1, 4, 4]);
        ctx.fill();
        if (s.mustache) {
          ctx.fillRect(-4.5 + ex * 0.5, -27.8, 9, 1.8);
        }
        ctx.fillStyle = s.skin;
        ctx.fillRect(-3.2 + ex * 0.5, -26.5, 6.4, 1.9);
      }

      // Sorriso simpático
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-2 + ex * 0.5, -26.2, 4, 1.4);
    }

    // ---- CAPACETE / BONÉ ----
    if (s.hat === 'helmet_yellow' || s.hat === 'helmet_blue') {
      const hCol = s.hat === 'helmet_yellow' ? '#facc15' : '#38bdf8';
      const hDark = s.hat === 'helmet_yellow' ? '#ca8a04' : '#0284c7';
      const hHi = s.hat === 'helmet_yellow' ? '#fef9c3' : '#e0f2fe';
      rr(ctx, -11, -44.5, 22, 8.5, [8, 8, 2, 2], hCol, OL, 1.8);
      rr(ctx, -12.5, -37.5, 25, 3, 1.5, hDark, OL, 1.5);
      ctx.fillStyle = hHi;
      ctx.fillRect(-5, -42.8, 8, 2.2);
    } else if (s.hat === 'cap_blue') {
      rr(ctx, -10.5, -43.5, 21, 7.5, [7, 7, 2, 2], '#1d4ed8', OL, 1.8);
      rr(ctx, -11, -37.5, 22, 2.8, 1.4, '#60a5fa', OL, 1.4);
    }
    ctx.restore();

    // ---- PLACA DE NOME (estilizada com pílula limpa) ----
    if (opts.tag) {
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(opts.tag).width + 12;
      rr(ctx, -tw / 2, 6, tw, 15, 7, 'rgba(15, 23, 42, 0.86)', 'rgba(148, 163, 184, 0.5)', 1);
      ctx.fillStyle = opts.tagColor || '#f8fafc';
      ctx.fillText(opts.tag, 0, 13.8);
    }

    ctx.restore();
  }

  /**
   * Retrato ilustrado em Pixel Art 96x96 (alto contraste, sombreamento e expressões ricas)
   */
  const GERENTE_EMOTE_PORTRAITS = {
    sorrindo:    'gerente_happy',
    animada:     'gerente_happy',
    aliviada:    'gerente_happy',
    confiante:   'gerente_warm',
    radiante:    'gerente_warm',
    seria:       'gerente_fierce',
    determinada: 'gerente_fierce',
    firme:       'gerente_fierce',
    atenta:      'gerente_thinking',
    analitico:   'gerente_thinking',
    ligada:      'gerente_thinking',
    alerta:      'gerente_surprised',
    choque:      'gerente_surprised',
    assustado:   'gerente_surprised',
    preocupada:  'gerente_worried',
    tenso:       'gerente_stressed',
    comemorando: 'gerente_excited',
    vibrando:    'gerente_excited',
  };

  function getPortraitURL(role, expression = 'normal') {
    let url = null;
    if (role === 'gerente') {
      const file = GERENTE_EMOTE_PORTRAITS[expression] || 'gerente';
      url = `assets/portraits/${file}.png${ASSET_VER}`;
    } else if (ASSET_PORTRAITS.includes(role)) {
      const ver = getAssetVersionForRole(role);
      url = `assets/portraits/${role}.png${ver}`;
    }
    if (url && !failedPortraits.has(url)) {
      return url;
    }
    return getProceduralPortraitURL(role, expression);
  }

  function setPortraitImg(imgEl, role, expression = 'normal') {
    if (!imgEl) return;
    const url = getPortraitURL(role, expression);
    if (url.startsWith('data:')) {
      imgEl.onerror = null;
      imgEl.src = url;
      return;
    }
    imgEl.onerror = () => {
      imgEl.onerror = null;
      failedPortraits.add(url);
      imgEl.src = getProceduralPortraitURL(role, expression);
    };
    imgEl.src = url;
  }

  function getProceduralPortraitURL(role, expression = 'normal') {
    const key = `${role}_${expression}`;
    if (portraitCache[key]) return portraitCache[key];

    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    const s = STYLES[role] || STYLES.gerente;
    const OL = '#0f172a';

    // Fundo com gradiente radial + linhas diagonais sutis estilo anime/RPG
    const bg = ctx.createLinearGradient(0, 0, 0, 96);
    bg.addColorStop(0, s.bgTop || '#0369a1');
    bg.addColorStop(1, s.bgBot || '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 96, 96);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = -96; i < 192; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 6, 0); ctx.lineTo(i - 40, 96); ctx.lineTo(i - 46, 96);
      ctx.closePath(); ctx.fill();
    }

    if (role === 'sistema') {
      // Triângulo de alerta pulsante Moderniza
      ctx.fillStyle = 'rgba(234, 88, 12, 0.32)';
      ctx.beginPath(); ctx.arc(48, 48, 38, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(48, 14); ctx.lineTo(84, 78); ctx.lineTo(12, 78); ctx.closePath();
      ctx.fillStyle = '#ea580c'; ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4; ctx.stroke();
      rr(ctx, 43, 33, 10, 24, 3, '#fef08a');
      rr(ctx, 43, 62, 10, 9, 3, '#fef08a');
      portraitCache[key] = c.toDataURL();
      return portraitCache[key];
    }

    // Ombros e uniforme
    rr(ctx, 12, 66, 72, 36, 18, s.outfit, OL, 3);
    ctx.fillStyle = s.outfitHi;
    ctx.fillRect(20, 69, 56, 5);
    if (s.striped) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(12, 66, 72, 36, 18);
      ctx.clip();
      ctx.fillStyle = s.stripeColor || s.outfitDark;
      for (let px = 18; px <= 78; px += 7) ctx.fillRect(px, 66, 2.5, 36);
      ctx.restore();
      ctx.fillStyle = s.skinShade;
      ctx.beginPath(); ctx.moveTo(41, 66); ctx.lineTo(55, 66); ctx.lineTo(48, 78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.shirt;
      ctx.beginPath(); ctx.moveTo(36, 66); ctx.lineTo(41, 66); ctx.lineTo(46, 76); ctx.lineTo(39, 77); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(60, 66); ctx.lineTo(55, 66); ctx.lineTo(50, 76); ctx.lineTo(57, 77); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.stripeColor || s.outfitDark;
      ctx.fillRect(47.2, 77, 1.6, 22);
    } else if (role === 'barcino') {
      ctx.fillStyle = s.accent;
      ctx.fillRect(25, 68, 8, 28);
      ctx.fillRect(63, 68, 8, 28);
      ctx.fillRect(16, 82, 64, 7);
    } else {
      if (s.plaid) {
        ctx.fillStyle = s.outfitHi;
        for (let px = 22; px <= 70; px += 12) ctx.fillRect(px, 68, 5, 28);
        ctx.fillRect(16, 76, 64, 4);
        ctx.fillRect(16, 88, 64, 4);
      } else if (s.striped) {
        ctx.fillStyle = s.outfitHi;
        for (let px = 18; px <= 76; px += 8) ctx.fillRect(px, 68, 3.5, 28);
      }
      if (s.floral) {
        ctx.fillStyle = s.accent;
        ctx.fillRect(22, 74, 6, 6);
        ctx.fillRect(64, 72, 6, 6);
        ctx.fillRect(30, 86, 6, 6);
        ctx.fillRect(56, 86, 6, 6);
        ctx.fillStyle = s.outfitHi;
        ctx.fillRect(28, 76, 4, 4);
        ctx.fillRect(68, 82, 4, 4);
      }
      ctx.fillStyle = s.shirt;
      ctx.beginPath(); ctx.moveTo(36, 66); ctx.lineTo(60, 66); ctx.lineTo(48, 92); ctx.closePath(); ctx.fill();
      if (s.pocketPen) {
        // Crachá à esquerda + bolso com caneta à direita
        rr(ctx, 23, 75, 11, 14, 2, '#ffffff', OL, 1.5);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(25, 77, 7, 4);
        rr(ctx, 61, 78, 12, 11, 2, s.outfit, OL, 1.4);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(66, 72, 3, 10);
      } else {
        // Crachá
        rr(ctx, 62, 75, 11, 14, 2, '#ffffff', OL, 1.5);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(64, 77, 7, 4);
      }
    }

    // Pescoço
    rr(ctx, 39, 56, 18, 16, 4, s.skinShade, OL, 2.5);

    // Cabelo traseiro longo / coque
    if (s.hairStyle === 'long') {
      rr(ctx, 18, 18, 60, 56, 20, s.hair, OL, 3);
    } else if (s.hairStyle === 'bun') {
      ctx.beginPath(); ctx.arc(48, 12, 13, 0, Math.PI * 2);
      ctx.fillStyle = s.hair; ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = s.hairHi; ctx.fillRect(42, 6, 9, 4);
    }

    // Orelhas
    rr(ctx, 20, 38, 8, 13, 4, s.skinShade, OL, 2.2);
    rr(ctx, 68, 38, 8, 13, 4, s.skinShade, OL, 2.2);

    // Rosto
    rr(ctx, 25, 19, 46, 44, 18, s.skin, OL, 3);
    // Sombreamento facial suave
    ctx.fillStyle = s.skinHi;
    ctx.beginPath(); ctx.ellipse(48, 28, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.skinShade;
    ctx.beginPath(); ctx.roundRect(30, 56, 36, 5, 3); ctx.fill();

    // Rubor suave
    ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
    ctx.beginPath(); ctx.ellipse(33, 46, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(63, 46, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Cabelo frontal / franja (ou careca com têmporas grisalhas)
    if (s.hairStyle === 'bald') {
      ctx.fillStyle = s.skinHi;
      ctx.beginPath(); ctx.ellipse(42, 24, 7, 3.5, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.hair;
      ctx.fillRect(24, 30, 4, 10);
      ctx.fillRect(68, 30, 4, 10);
    } else {
      ctx.fillStyle = s.hair;
      ctx.beginPath();
      ctx.roundRect(22, 14, 52, 19, [18, 18, 8, 8]);
      ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2.8; ctx.stroke();

      if (s.hairStyle === 'long') {
        rr(ctx, 20, 26, 9, 34, 4, s.hair, OL, 2);
        rr(ctx, 67, 26, 9, 34, 4, s.hair, OL, 2);
      } else if (s.hairStyle === 'spiky') {
        ctx.fillStyle = s.hair;
        ctx.beginPath();
        ctx.moveTo(26, 20); ctx.lineTo(34, 5); ctx.lineTo(43, 17);
        ctx.lineTo(52, 4); ctx.lineTo(60, 17); ctx.lineTo(69, 9); ctx.lineTo(72, 22);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      // Faixa de brilho do cabelo
      ctx.fillStyle = s.hairHi;
      rr(ctx, 32, 19, 14, 4, 2, s.hairHi);
      rr(ctx, 52, 19, 10, 4, 2, s.hairHi);
      if (s.hairSides) {
        rr(ctx, 22, 26, 5, 13, 2, s.hairSides, OL, 1.5);
        rr(ctx, 69, 26, 5, 13, 2, s.hairSides, OL, 1.5);
      }
    }

    // Capacete / boné
    if (s.hat === 'helmet_yellow' || s.hat === 'helmet_blue') {
      const hCol = s.hat === 'helmet_yellow' ? '#facc15' : '#38bdf8';
      const hDark = s.hat === 'helmet_yellow' ? '#ca8a04' : '#0284c7';
      const hHi = s.hat === 'helmet_yellow' ? '#fef9c3' : '#e0f2fe';
      rr(ctx, 20, 7, 56, 19, [18, 18, 4, 4], hCol, OL, 2.8);
      rr(ctx, 14, 22, 68, 7, 3, hDark, OL, 2.4);
      rr(ctx, 34, 11, 22, 5, 2.5, hHi);
    } else if (s.hat === 'cap_blue') {
      rr(ctx, 22, 10, 52, 17, [16, 16, 4, 4], '#1d4ed8', OL, 2.6);
      rr(ctx, 16, 23, 64, 6, 3, '#60a5fa', OL, 2.2);
    }

    // Expressões faciais
    const worried = ['assustado', 'tenso', 'incredula', 'incredulo', 'choque', 'preocupada', 'preocupado', 'alerta'].includes(expression);
    const happy = ['sorrindo', 'animada', 'animado', 'aliviado', 'comemorando', 'orgulhoso', 'radiante', 'empolgado', 'vibrando', 'rindo', 'aliviada'].includes(expression);
    const superHappy = ['rindo', 'radiante', 'vibrando', 'comemorando'].includes(expression);
    const serious = ['seria', 'determinada', 'determinado', 'firme', 'focado', 'analitico', 'serio', 'atenta', 'ligada'].includes(expression);
    const cheeky = expression === 'maroto';

    // Olhos
    if (superHappy) {
      ctx.strokeStyle = OL; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(38, 41, 5.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(58, 41, 5.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else if (worried) {
      rr(ctx, 32, 34, 11, 11, 5, '#ffffff', OL, 2);
      rr(ctx, 53, 34, 11, 11, 5, '#ffffff', OL, 2);
      ctx.fillStyle = OL;
      ctx.beginPath(); ctx.arc(37.5, 40, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(58.5, 40, 2.8, 0, Math.PI * 2); ctx.fill();
    } else {
      rr(ctx, 33, 35, 9, 10, 4, '#ffffff', OL, 1.8);
      rr(ctx, 54, 35, 9, 10, 4, '#ffffff', OL, 1.8);
      rr(ctx, 34.8, 36.5, 6, 7.5, 3, '#0f172a');
      rr(ctx, 55.8, 36.5, 6, 7.5, 3, '#0f172a');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(36, 37.5, 2.6, 2.6);
      ctx.fillRect(57, 37.5, 2.6, 2.6);
    }

    // Sobrancelhas expressivas
    ctx.strokeStyle = s.hair; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath();
    if (serious) {
      ctx.moveTo(31, 31); ctx.lineTo(43, 33);
      ctx.moveTo(65, 31); ctx.lineTo(53, 33);
    } else if (cheeky) {
      ctx.moveTo(31, 32); ctx.lineTo(43, 33);
      ctx.moveTo(53, 31); ctx.lineTo(65, 28);
    } else if (worried) {
      ctx.moveTo(31, 32); ctx.lineTo(42, 29);
      ctx.moveTo(65, 32); ctx.lineTo(54, 29);
    } else {
      ctx.moveTo(32, 31); ctx.lineTo(42, 31);
      ctx.moveTo(54, 31); ctx.lineTo(64, 31);
    }
    ctx.stroke();

    // Óculos com reflexo sutil
    if (s.glasses) {
      const lensFill = s.glassesShade || 'rgba(186, 230, 253, 0.22)';
      rr(ctx, 30, 33, 15, 13, 3, lensFill, OL, 2.2);
      rr(ctx, 51, 33, 15, 13, 3, lensFill, OL, 2.2);
      ctx.fillStyle = OL; ctx.fillRect(45, 38, 6, 2.4);
    }

    // Barba curta / cheia com suporte a beardColor distinto do cabelo
    if (s.beard) {
      const beardFill = s.beardColor || s.hair;
      ctx.fillStyle = beardFill;
      ctx.beginPath();
      ctx.roundRect(27, 46, 42, 16, [4, 4, 14, 14]);
      ctx.fill();
      ctx.fillStyle = s.skin;
      ctx.beginPath();
      ctx.roundRect(35, 47, 26, 9, 4);
      ctx.fill();
      if (s.mustache) {
        ctx.fillStyle = beardFill;
        ctx.beginPath();
        ctx.roundRect(37, 46.5, 22, 4.5, 2);
        ctx.fill();
      }
    }

    // Boca
    if (worried) {
      rr(ctx, 41, 49, 14, 9, 4, '#7f1d1d', OL, 2);
      ctx.fillStyle = '#f87171'; ctx.fillRect(44, 54, 8, 3);
    } else if (happy) {
      ctx.beginPath();
      ctx.arc(48, 49, 8.5, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    } else if (cheeky) {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(41, 53); ctx.quadraticCurveTo(50, 54, 56, 49); ctx.stroke();
    } else {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(42, 52); ctx.quadraticCurveTo(48, 55, 54, 52); ctx.stroke();
    }

    // Efeitos de emoção (gota de suor / brilhos dourados)
    if (worried) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(78, 22); ctx.quadraticCurveTo(84, 33, 78, 36); ctx.quadraticCurveTo(72, 33, 78, 22);
      ctx.fill();
      ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (superHappy || expression === 'orgulhoso' || expression === 'aliviada') {
      const star = (sx, sy, r, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.3, sy - r * 0.3);
        ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * 0.3, sy + r * 0.3);
        ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.3, sy + r * 0.3);
        ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.3, sy - r * 0.3);
        ctx.closePath(); ctx.fill();
      };
      star(14, 18, 7, '#facc15');
      star(82, 22, 6, '#fde047');
      star(80, 42, 4, '#4ade80');
    }

    portraitCache[key] = c.toDataURL();
    return portraitCache[key];
  }

  /**
   * Veículos operacionais 16-bit com tanque cilíndrico sombreado, reflexo e giroflex
   */
  function drawTruck(ctx, x, y, type, time = 0, facing = 1) {
    const img = truckImgs[type];
    if (img && img.complete && img.naturalWidth > 0) {
      const targetH = 62;
      const targetW = Math.round((img.naturalWidth / img.naturalHeight) * targetH);
      const rumble = Math.sin(time * 28) * 0.5;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (facing < 0) ctx.scale(-1, 1);

      // Sombra no asfalto
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath(); ctx.ellipse(0, 20, targetW * 0.44, 10, 0, 0, Math.PI * 2); ctx.fill();

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(-targetW / 2), Math.round(-targetH * 0.62 + rumble), targetW, targetH);

      // Brilho animado do giroflex no teto
      const blink = Math.sin(time * 12) > 0;
      if (blink) {
        const bx = targetW * 0.19;
        const by = -targetH * 0.42 + rumble;
        const gg = ctx.createRadialGradient(bx, by, 2, bx, by, 18);
        gg.addColorStop(0, 'rgba(250, 204, 21, 0.78)');
        gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (facing < 0) ctx.scale(-1, 1);

    const cfg = {
      barcino:     { body: '#ea580c', bodyHi: '#fb923c', tank: '#0284c7', tankHi: '#7dd3fc', stripe: '#facc15', label: 'BARCINO' },
      hydrosistem: { body: '#0891b2', bodyHi: '#22d3ee', tank: '#e0f2fe', tankHi: '#ffffff', stripe: '#0284c7', label: 'HYDRO' },
      rede:        { body: '#ea580c', bodyHi: '#fdba74', tank: '#fed7aa', tankHi: '#fff7ed', stripe: '#c2410c', label: 'REDE' },
      ramal:       { body: '#2563eb', bodyHi: '#60a5fa', tank: '#dbeafe', tankHi: '#eff6ff', stripe: '#1d4ed8', label: 'RAMAL' },
    }[type] || { body: '#0284c7', bodyHi: '#38bdf8', tank: '#e2e8f0', tankHi: '#ffffff', stripe: '#facc15', label: 'OETR' };

    // Sombra suave sob o veículo
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath(); ctx.ellipse(0, 14, 38, 8, 0, 0, Math.PI * 2); ctx.fill();

    // Chassi escuro
    rr(ctx, -35, 5, 70, 8, 3, '#1e293b', '#0f172a', 2);

    // Tanque / Carroceria traseira sombreada
    rr(ctx, -35, -16, 46, 24, 6, cfg.tank, '#0f172a', 2);
    // Reflexo metálico superior no tanque
    ctx.fillStyle = cfg.tankHi;
    ctx.fillRect(-31, -13, 38, 4.5);
    // Faixa lateral
    ctx.fillStyle = cfg.stripe;
    ctx.fillRect(-33, -2, 42, 5);
    // Mangueira enrolada na traseira (Barcino)
    if (type === 'barcino') {
      rr(ctx, -39, -9, 6, 14, 3, '#1e293b', '#0f172a', 1.5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-37.5, -6, 3, 8);
    }

    // Cabine com para-brisa reflexivo
    rr(ctx, 10, -13, 25, 22, [4, 9, 3, 2], cfg.body, '#0f172a', 2);
    ctx.fillStyle = cfg.bodyHi;
    ctx.fillRect(13, -11, 16, 3);
    rr(ctx, 17, -9, 15, 10, [2, 5, 2, 2], '#38bdf8', '#0f172a', 1.5);
    // Brilho diagonal no vidro
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(19, -7.5, 5, 2.5);
    // Farol
    rr(ctx, 32, 1, 4, 5, 1.5, '#fef08a', '#b45309', 1);

    // Giroflex no teto com halo luminoso
    const blink = Math.sin(time * 12) > 0;
    rr(ctx, 16, -19, 8, 6, 2.5, blink ? '#fde047' : '#d97706', '#0f172a', 1.5);
    if (blink) {
      const gg = ctx.createRadialGradient(20, -16, 2, 20, -16, 18);
      gg.addColorStop(0, 'rgba(250, 204, 21, 0.72)');
      gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(20, -16, 18, 0, Math.PI * 2); ctx.fill();
    }

    // Rodas detalhadas com calota
    [-21, 21].forEach(wx => {
      ctx.beginPath(); ctx.arc(wx, 12, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(wx, 12, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#cbd5e1'; ctx.fill();
    });

    // Nome no tanque
    ctx.save();
    if (facing < 0) ctx.scale(-1, 1);
    ctx.font = '800 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(cfg.label, facing < 0 ? 12 : -12, -5.5);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Poço de Visita (PV) com sprite 16-bit oficial (bolandeira_pv_bueiro.png) + fallback procedural
   */
  function drawPV(ctx, x, y, state, label, time = 0, pressure = 0) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));

    const pulse = 0.5 + 0.5 * Math.sin(time * 7);

    // Aura radial de status
    const auraColor = state === 'clean'
      ? `rgba(56, 189, 248, ${0.34 + pulse * 0.2})`
      : state === 'critical'
      ? `rgba(239, 68, 68, ${0.38 + pulse * 0.34})`
      : `rgba(234, 179, 8, ${0.3 + pulse * 0.24})`;
    const rad = ctx.createRadialGradient(0, 0, 8, 0, 0, 32 + pulse * 6);
    rad.addColorStop(0, auraColor);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.beginPath(); ctx.arc(0, 0, 32 + pulse * 6, 0, Math.PI * 2); ctx.fill();

    // Sombra projetada no asfalto
    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    ctx.beginPath(); ctx.ellipse(1, 4, 21, 16, 0, 0, Math.PI * 2); ctx.fill();

    const drewImg = drawPixelSprite(ctx, 'pv_bueiro', 0, 0, 48, 44, 0.5, 0.5);
    if (!drewImg) {
      // Fallback procedural enquanto a imagem carrega
      ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
      ctx.fillStyle = '#94a3b8'; ctx.fill();
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2; ctx.stroke();

      ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
      ctx.fillStyle = '#475569'; ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.3;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(Math.cos(a) * 14.8 - 1, Math.sin(a) * 14.8 - 1, 2, 2);
      }

      const lidGrad = ctx.createLinearGradient(-10, -10, 10, 12);
      if (state === 'clean') {
        lidGrad.addColorStop(0, '#38bdf8');
        lidGrad.addColorStop(1, '#0369a1');
      } else {
        lidGrad.addColorStop(0, '#475569');
        lidGrad.addColorStop(1, '#1e293b');
      }
      ctx.beginPath(); ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
      ctx.fillStyle = lidGrad; ctx.fill();
    }

    // Aro indicador de status
    ctx.strokeStyle = state === 'clean' ? '#38bdf8' : state === 'critical' ? '#ef4444' : '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 18, 0, 0, Math.PI * 2); ctx.stroke();

    if (state === 'clean') {
      // Brilho de água limpa sobre o PV lavado
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 7 + pulse * 3, 0.2, 2.3); ctx.stroke();

      rr(ctx, -9.5, -33, 19, 16, 8, '#16a34a', '#ffffff', 1.5);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', 0, -25);
    } else {
      if (!drewImg) {
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8, -4); ctx.lineTo(8, -4);
        ctx.moveTo(-9, 0); ctx.lineTo(9, 0);
        ctx.moveTo(-8, 4); ctx.lineTo(8, 4);
        ctx.moveTo(-3, -8); ctx.lineTo(-3, 8);
        ctx.moveTo(3, -8); ctx.lineTo(3, 8);
        ctx.stroke();
      }

      // Bolhas de refluxo animadas
      const bY = -((time * 20) % 15);
      ctx.fillStyle = state === 'critical' ? '#b45309' : '#d97706';
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(-4, bY, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(5, bY - 5, 2.4, 0, Math.PI * 2); ctx.fill();

      if (pressure > 0) {
        rr(ctx, -21, -33, 42, 9.5, 4, '#0f172a', '#475569', 1.2);
        const pw = Math.max(4, Math.round(38 * Math.min(1, pressure)));
        rr(ctx, -19, -31, pw, 5.5, 2, state === 'critical' ? '#ef4444' : '#f59e0b');
      }
    }

    if (label) {
      ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lw = ctx.measureText(label).width + 10;
      rr(ctx, -lw / 2, 21, lw, 14, 5, 'rgba(15, 23, 42, 0.92)', state === 'clean' ? '#38bdf8' : '#334155', 1);
      ctx.fillStyle = state === 'clean' ? '#bae6fd' : '#f8fafc';
      ctx.fillText(label, 0, 28.2);
    }

    ctx.restore();
  }

  /**
   * Obstáculo pixel-art modular (Cabula): 'obra' (46x46), 'docs' (44x44), 'rain' (48x48)
   */
  function drawObstacle(ctx, kind, x, y, time = 0, opts = {}) {
    const px = Math.round(x);
    const py = Math.round(y);
    const normKind = (kind === 'doc') ? 'docs' : (kind === 'chuva' ? 'rain' : kind);
    const assetKey = `obstacle_${normKind}`;

    ctx.save();
    ctx.translate(px, py);

    // Sombra no asfalto + halo de perigo sutil no Arcade
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath(); ctx.ellipse(0, 17, 19, 6, 0, 0, Math.PI * 2); ctx.fill();

    if (opts.arcadeRing) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 10 + x * 0.05);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.42 + pulse * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 15, 23, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
    }

    const sizes = { obstacle_obra: [46, 46], obstacle_docs: [44, 44], obstacle_rain: [48, 48] };
    const [dw, dh] = sizes[assetKey] || [46, 46];
    if (drawPixelSprite(ctx, assetKey, 0, -1, dw, dh, 0.5, 0.5)) {
      ctx.restore();
      return;
    }

    if (kind === 'docs' || kind === 'doc') {
      // Pilha de processos com folhas em escada, faixa e carimbo vermelho
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-14, -12, 28, 28);
      // Folha inferior
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-13, -6, 25, 21);
      // Folha média
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-11, -10, 25, 22);
      // Folha topo
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-13, -15, 24, 23);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
      ctx.strokeRect(-13, -15, 24, 23);
      // Dobra do canto
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.moveTo(5, -15); ctx.lineTo(11, -9); ctx.lineTo(5, -9); ctx.closePath(); ctx.fill();
      // Linhas de texto
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-9, -10, 12, 2);
      ctx.fillRect(-9, -6, 15, 2);
      ctx.fillRect(-9, -2, 13, 2);
      // Carimbo vermelho inclinado ("AJUSTE")
      ctx.save();
      ctx.rotate(-0.26);
      rr(ctx, -10, 1, 20, 9, 2, 'rgba(220, 38, 38, 0.9)', '#fef2f2', 1);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PEND.', 0, 5.5);
      ctx.restore();
    } else if (kind === 'rain' || kind === 'chuva') {
      // Poça brilhante com ondas + nuvem carregada + gotas animadas
      const rip = (time * 16) % 10;
      ctx.fillStyle = '#0369a1';
      ctx.beginPath(); ctx.ellipse(0, 13, 18, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 13, 8 + rip * 0.7, 2.5 + rip * 0.25, 0, 0, Math.PI * 2); ctx.stroke();

      // Gotas caindo
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 4; i++) {
        const dx = -10 + i * 6.5;
        const dy = ((time * 38 + i * 7) % 14) - 4;
        ctx.fillRect(dx, dy, 2, 5);
      }

      // Nuvem de chuva em blocos 16-bit
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-7, -9, 8, 0, Math.PI * 2);
      ctx.arc(2, -12, 9.5, 0, Math.PI * 2);
      ctx.arc(10, -8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(-6, -11, 5.5, 0, Math.PI * 2);
      ctx.arc(2, -14, 7, 0, Math.PI * 2);
      ctx.arc(9, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(2, -14, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else {
      // 'obra': Cavalete de sinalização + cone refletivo pixel-art
      // Pernas do cavalete
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-15, 16); ctx.moveTo(12, -2); ctx.lineTo(15, 16); ctx.stroke();
      ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-15, 16); ctx.moveTo(12, -2); ctx.lineTo(15, 16); ctx.stroke();

      // Prancha listrada laranja/branca
      rr(ctx, -18, -11, 36, 13, 3, '#ea580c', '#0f172a', 2);
      ctx.save();
      ctx.beginPath(); ctx.roundRect(-16, -9, 32, 9, 2); ctx.clip();
      ctx.fillStyle = '#fef9c3';
      for (let sx = -20; sx < 24; sx += 11) {
        ctx.beginPath();
        ctx.moveTo(sx, -10); ctx.lineTo(sx + 5, -10);
        ctx.lineTo(sx + 1, 1); ctx.lineTo(sx - 4, 1);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Cone auxiliar no topo/lateral
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-5, -20, 10, 3);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(-6, -10); ctx.lineTo(6, -10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-3.2, -16, 6.4, 2.5);
    }

    ctx.restore();
  }

  /**
   * Pickup pixel-art animado (Café Expresso do Cabula — cabula_cafe_expresso.png 40x40)
   */
  function drawPickup(ctx, kind, x, y, time = 0) {
    const px = Math.round(x);
    const py = Math.round(y);
    const bob = Math.sin(time * 6 + x) * 3;
    ctx.save();
    ctx.translate(px, py);

    // Sombra fixa no chão + aura dourada
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.ellipse(0, 14, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, bob);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 21);
    halo.addColorStop(0, 'rgba(250, 204, 21, 0.48)');
    halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();

    if (drawPixelSprite(ctx, `pickup_${kind}`, 0, 0, 40, 40, 0.5, 0.5)) {
      ctx.restore();
      return;
    }

    // Pires
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.ellipse(0, 9, 13, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6; ctx.stroke();

    // Alça da xícara
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.arc(9, 1.5, 4.2, -1.3, 1.3); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(9, 1.5, 4.2, -1.2, 1.2); ctx.stroke();

    // Corpo da xícara
    rr(ctx, -9, -5, 18, 14, 4, '#ffffff', '#0f172a', 1.8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-7, 2, 14, 3);
    // Superfície escura do café + brilho
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(0, -4.5, 7.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-3.5, -5.5, 3, 1.2);

    // Vapor animando para cima
    const s1 = ((time * 18) % 9);
    const s2 = ((time * 18 + 4.5) % 9);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -9 - s1); ctx.quadraticCurveTo(-5, -13 - s1, -2, -16 - s1);
    ctx.moveTo(3, -8 - s2);  ctx.quadraticCurveTo(5, -12 - s2, 2, -15 - s2);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Marcador temático pixel-art da Federação (federacao_beacon_rede/ramal 44x44 + fallback procedural)
   */
  function drawDispatchMarker(ctx, c, isSel, time = 0) {
    ctx.save();
    ctx.translate(Math.round(c.x), Math.round(c.y));

    if (c.resolved) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
      ctx.beginPath(); ctx.ellipse(0, 12, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      rr(ctx, -12, -12, 24, 24, 12, '#16a34a', '#ffffff', 2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-1, 4.5); ctx.lineTo(6, -4.5); ctx.stroke();
      ctx.restore();
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(time * 9);

    // Sombra no chão
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.beginPath(); ctx.ellipse(0, 17, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();

    // Anel sonar pulsante externo
    const ringColor = c.kind === 'both'
      ? `rgba(192, 132, 252, ${0.45 + pulse * 0.45})`
      : c.blind
      ? `rgba(250, 204, 21, ${0.35 + pulse * 0.35})`
      : c.kind === 'rede'
      ? `rgba(249, 115, 22, ${0.45 + pulse * 0.45})`
      : `rgba(56, 189, 248, ${0.45 + pulse * 0.45})`;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 21 + pulse * 4, 0, Math.PI * 2); ctx.stroke();

    if (isSel) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 26 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
    }

    // Usa os beacons oficiais (44x44) para Rede e Ramal visíveis
    if (!c.blind && (c.kind === 'rede' || c.kind === 'ramal')) {
      const bob = Math.sin(time * 5 + c.x * 0.04) * 2.5;
      if (drawPixelSprite(ctx, `marker_${c.kind}`, 0, -2 + bob, 44, 44, 0.5, 0.5)) {
        ctx.restore();
        return;
      }
    }

    let bgTop = '#f8fafc', bgBot = '#cbd5e1', border = '#1e293b';
    if (c.kind === 'both') {
      bgTop = c.step === 0 ? '#a855f7' : '#3b82f6';
      bgBot = c.step === 0 ? '#6b21a8' : '#1d4ed8';
      border = '#fde047';
    } else if (!c.blind) {
      if (c.kind === 'rede') { bgTop = '#fb923c'; bgBot = '#c2410c'; border = '#fff7ed'; }
      else { bgTop = '#38bdf8'; bgBot = '#1d4ed8'; border = '#eff6ff'; }
    } else {
      border = '#0f172a';
    }

    const grad = ctx.createLinearGradient(0, -17, 0, 17);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = border; ctx.lineWidth = 2.6; ctx.stroke();

    if (c.blind) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
    } else if (c.kind === 'rede') {
      // Ícone de coletor/válvula de rua em T
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -2.5, 18, 5);
      ctx.fillRect(-2.5, -2.5, 5, 10);
      ctx.fillStyle = '#ffedd5';
      ctx.fillRect(-5, -8, 10, 3);
      ctx.fillRect(-1.5, -6, 3, 4);
    } else if (c.kind === 'ramal') {
      // Ícone de caixa de inspeção / registro de calçada
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-8, -2); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-6, -2, 12, 7);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-2.5, 0, 5, 5);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-7, 7, 14, 2.5);
    } else {
      // Interligado (Rede + Ramal): duplo conector brilhante
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(2, -10); ctx.lineTo(-6, 1); ctx.lineTo(0, 1);
      ctx.lineTo(-2, 10); ctx.lineTo(6, -1); ctx.lineTo(0, -1);
      ctx.closePath(); ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Projétil de documento oficial carimbado (boss_nota_tecnica.png 108x44 p/ hitbox 104x30)
   */
  function drawPaperProjectile(ctx, p, time = 0) {
    const px = Math.round(p.x);
    const py = Math.round(p.y);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.sin(time * 7 + p.x * 0.03) * 0.055);

    // Sombra projetada no tapete abaixo do documento
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath(); ctx.ellipse(0, 14, 48, 8, 0, 0, Math.PI * 2); ctx.fill();

    if (drawPixelSprite(ctx, 'boss_nota_tecnica', 0, -2, 108, 44, 0.5, 0.5)) {
      // Faixa de leitura de alta legibilidade preservando hitbox 104x30 e status refletido
      rr(
        ctx,
        -50,
        -10,
        100,
        20,
        5,
        p.reflected ? 'rgba(21, 128, 61, 0.92)' : 'rgba(153, 27, 27, 0.9)',
        p.reflected ? '#86efac' : '#fde68a',
        1.4
      );
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, 0, 0.2);
      ctx.restore();
      return;
    }

    // Folha principal com cantinho dobrado e borda carimbada
    const paperGrad = ctx.createLinearGradient(-52, -16, 52, 14);
    if (p.reflected) {
      paperGrad.addColorStop(0, '#f0fdf4');
      paperGrad.addColorStop(1, '#dcfce7');
    } else {
      paperGrad.addColorStop(0, '#fffdf5');
      paperGrad.addColorStop(1, '#fef3c7');
    }
    ctx.fillStyle = paperGrad;
    ctx.strokeStyle = p.reflected ? '#15803d' : '#b91c1c';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-53, -16, 106, 31, 5); ctx.fill(); ctx.stroke();

    // Faixa lateral + fita de protocolo
    ctx.fillStyle = p.reflected ? '#16a34a' : '#dc2626';
    ctx.fillRect(-53, -16, 9, 31);
    ctx.fillStyle = p.reflected ? '#86efac' : '#fca5a5';
    ctx.fillRect(-44, -14, 2, 27);

    // Mini pautas de texto no topo & canto dobrado
    ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.fillRect(-38, -11, 44, 2);
    ctx.fillRect(-38, 9, 54, 2);
    ctx.fillStyle = p.reflected ? '#86efac' : '#fde68a';
    ctx.beginPath(); ctx.moveTo(43, -16); ctx.lineTo(53, -16); ctx.lineTo(53, -7); ctx.closePath(); ctx.fill();

    // Carimbo circular à direita
    ctx.strokeStyle = p.reflected ? 'rgba(22, 163, 74, 0.45)' : 'rgba(220, 38, 38, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(41, 4, 6.5, 0, Math.PI * 2); ctx.stroke();

    // Texto do Ajuste / Validado
    ctx.fillStyle = p.reflected ? '#14532d' : '#7f1d1d';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, 3, -0.5);
    ctx.restore();
  }

  /**
   * Balão de Emote RPG polido com brilho suave
   */
  function drawEmote(ctx, x, y, symbol, time = 0) {
    const floatY = Math.sin(time * 7.5) * 3.5;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + floatY));

    // Sombra sutil
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath(); ctx.roundRect(-15, -25, 32, 24, 8); ctx.fill();

    // Balão branco com contorno nítido
    rr(ctx, -16, -27, 32, 24, 8, '#ffffff', '#0f172a', 2.2);
    ctx.beginPath();
    ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.lineTo(0, 4); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -5, 6, 3);

    ctx.font = '14px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(symbol, 0, -15);
    ctx.restore();
  }

  return {
    ASSET_VER,
    ASSET_BGS,
    ROLE_ANIM_SHEETS,
    STYLES,
    loadAll,
    getRoleAnimSpec,
    resolveRoleAnim,
    getRoleAssetUrls,
    drawCharacter,
    getPortraitURL,
    getProceduralPortraitURL,
    setPortraitImg,
    getBgImage,
    getPropImage,
    getAssetReadyStamp,
    getMaxSheetWidth,
    drawPixelSprite,
    drawTruck,
    drawPV,
    drawObstacle,
    drawPickup,
    drawDispatchMarker,
    drawPaperProjectile,
    registerPropAsset,
    drawEmote,
  };
});
