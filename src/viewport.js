/**
 * ============================================================================
 * CÂMERA ADAPTATIVA & VIEWPORT RESPONSIVO — OETR: MISSÃO MODERNIZA
 * ============================================================================
 * - Preserva 100% o layout Desktop 800x450 (16:9)
 * - No Retrato e Paisagem Mobile: escala 1:1 (zero distorção), câmera suave
 *   seguindo a Marília com clamping nos limites do mundo 800x450
 * - Conversão exata screenToWorld / worldToScreen
 * - Geometria em coordenadas de tela para HUDs desenhados no Canvas
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Viewport = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const WORLD_W = 800;
  const WORLD_H = 450;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function getViewportModeForScene(scene) {
    if (scene === 'TITLE' || scene === 'CELEBRATION') return 'celebration';
    if (scene === 'OVERWORLD') return 'overworld';
    return 'camera';
  }

  /**
   * Calcula layout sem distorção (aspect 1:1) a partir das dimensões CSS do canvas.
   */
  function computeViewportLayout({ cssW, cssH, innerW, innerH, scene = 'BOLANDEIRA', dpr = 1, isTouchDevice } = {}) {
    const safeCssW = Math.max(1, Number(cssW) || WORLD_W);
    const safeCssH = Math.max(1, Number(cssH) || WORLD_H);
    const safeInnerW = Math.max(1, Number(innerW) || safeCssW);
    const safeInnerH = Math.max(1, Number(innerH) || safeCssH);
    const safeDpr = clamp(Number(dpr) || 1, 1, 2);

    const hasTouchFlag = typeof isTouchDevice === 'boolean';
    const isPortrait = safeInnerW < safeInnerH || safeCssW < safeCssH;
    const isLandscapeMobile = !isPortrait && (hasTouchFlag ? (isTouchDevice && safeInnerH <= 540) : (safeInnerH <= 540));
    const isDesktop = !isPortrait && !isLandscapeMobile;
    const sceneKind = getViewportModeForScene(scene);

    if (isDesktop) {
      const canvasW = Math.max(WORLD_W, Math.round(safeCssW * safeDpr));
      const canvasH = Math.max(WORLD_H, Math.round(safeCssH * safeDpr));
      const renderScaleX = canvasW / WORLD_W;
      const renderScaleY = canvasH / WORLD_H;
      return {
        mode: 'desktop',
        sceneKind,
        isPortrait: false,
        isLandscapeMobile: false,
        isDesktop: true,
        isTouchDevice: hasTouchFlag ? isTouchDevice : false,
        dpr: safeDpr,
        screenW: WORLD_W,
        screenH: WORLD_H,
        canvasW,
        canvasH,
        renderScaleX,
        renderScaleY,
        viewW: WORLD_W,
        viewH: WORLD_H,
        worldScale: 1,
        scaleX: 1,
        scaleY: 1,
      };
    }

    const screenW = safeCssW;
    const screenH = safeCssH;
    const canvasW = Math.max(1, Math.round(screenW * safeDpr));
    const canvasH = Math.max(1, Math.round(screenH * safeDpr));

    let worldScale;
    if (isPortrait) {
      let targetViewW;
      if (sceneKind === 'overworld') {
        targetViewW = 760;
      } else if (sceneKind === 'celebration') {
        targetViewW = 640;
      } else {
        // Zoom confortável (~2x maior na tela): Marília (48u) fica ~48-54px CSS
        targetViewW = clamp(screenW * 0.92, 310, 380);
      }
      worldScale = screenW / targetViewW;
    } else if (sceneKind === 'overworld' || sceneKind === 'celebration') {
      worldScale = Math.min(screenW / WORLD_W, screenH / WORLD_H);
    } else {
      worldScale = screenW / WORLD_W;
    }

    const viewW = screenW / worldScale;
    const viewH = screenH / worldScale;

    return {
      mode: sceneKind,
      sceneKind,
      isPortrait,
      isLandscapeMobile,
      isDesktop: false,
      dpr: safeDpr,
      screenW,
      screenH,
      canvasW,
      canvasH,
      viewW,
      viewH,
      worldScale,
      scaleX: worldScale,
      scaleY: worldScale,
    };
  }

  /**
   * Calcula a posição alvo da câmera respeitando os limites do mundo 800x450.
   */
  function computeCameraTarget(layout, focusX = WORLD_W / 2, focusY = WORLD_H / 2) {
    if (!layout || layout.mode === 'desktop') {
      return { x: 0, y: 0 };
    }

    if (layout.sceneKind === 'overworld') {
      if (layout.isPortrait) {
        const x = layout.viewW >= WORLD_W
          ? (WORLD_W - layout.viewW) / 2
          : clamp(WORLD_W / 2 - layout.viewW / 2, 0, WORLD_W - layout.viewW);
        const y = -Math.max(0, (layout.viewH - WORLD_H) * 0.24);
        return { x, y };
      }
      const x = layout.viewW > WORLD_W
        ? -Math.round((layout.viewW - WORLD_W) * 0.72)
        : clamp(525 - layout.viewW / 2, 0, Math.max(0, WORLD_W - layout.viewW));
      const y = (WORLD_H - layout.viewH) / 2;
      return { x, y };
    }

    if (layout.sceneKind === 'celebration') {
      return {
        x: (WORLD_W - layout.viewW) / 2,
        y: (WORLD_H - layout.viewH) / 2,
      };
    }

    const x = layout.viewW >= WORLD_W
      ? (WORLD_W - layout.viewW) / 2
      : clamp(focusX - layout.viewW / 2, 0, WORLD_W - layout.viewW);
    const y = layout.viewH >= WORLD_H
      ? (WORLD_H - layout.viewH) / 2
      : clamp(focusY - layout.viewH / 2, 0, WORLD_H - layout.viewH);
    return { x, y };
  }

  function clampCameraToWorld(camera, layout) {
    if (!layout || layout.mode === 'desktop') {
      camera.x = 0;
      camera.y = 0;
      return camera;
    }
    if (layout.sceneKind === 'camera') {
      camera.x = layout.viewW >= WORLD_W
        ? (WORLD_W - layout.viewW) / 2
        : clamp(camera.x, 0, WORLD_W - layout.viewW);
      camera.y = layout.viewH >= WORLD_H
        ? (WORLD_H - layout.viewH) / 2
        : clamp(camera.y, 0, WORLD_H - layout.viewH);
    }
    return camera;
  }

  /**
   * Avança câmera suave independente de FPS e garante clamping no mundo.
   */
  function stepCamera(camera, target, dt, layout, smoothSpeed = 9) {
    if (!camera) return { x: target.x, y: target.y };
    if (!Number.isFinite(dt) || dt <= 0) {
      camera.x = target.x;
      camera.y = target.y;
    } else {
      const blend = 1 - Math.exp(-smoothSpeed * dt);
      camera.x += (target.x - camera.x) * blend;
      camera.y += (target.y - camera.y) * blend;
    }
    return clampCameraToWorld(camera, layout);
  }

  function screenToWorld(layout, camera, sx, sy) {
    const scale = (layout && layout.worldScale) || 1;
    const cx = (camera && camera.x) || 0;
    const cy = (camera && camera.y) || 0;
    return {
      x: cx + sx / scale,
      y: cy + sy / scale,
    };
  }

  function worldToScreen(layout, camera, wx, wy) {
    const scale = (layout && layout.worldScale) || 1;
    const cx = (camera && camera.x) || 0;
    const cy = (camera && camera.y) || 0;
    return {
      x: (wx - cx) * scale,
      y: (wy - cy) * scale,
    };
  }

  function getBolandeiraGaugeRect(layout) {
    if (!layout || layout.mode === 'desktop') {
      return { x: 198, y: 310, w: 404, h: 74, railH: 20 };
    }
    if (layout.isPortrait) {
      const w = Math.min(layout.screenW - 16, 384);
      const h = 96;
      const x = (layout.screenW - w) / 2;
      const y = Math.max(76, layout.screenH - 122 - h);
      return { x, y, w, h, railH: 30 };
    }
    const w = Math.min(layout.screenW - 210, 404);
    const h = 74;
    const x = (layout.screenW - w) / 2;
    const y = Math.max(56, layout.screenH - h - 10);
    return { x, y, w, h, railH: 24 };
  }

  function getMinigameTopBarRect(layout, kind, isArcade) {
    if (!layout || layout.mode === 'desktop') {
      if (kind === 'bolandeira') return { x: 196, y: isArcade ? 88 : 10, w: 408, h: isArcade ? 39 : 44 };
      if (kind === 'federacao')  return { x: 140, y: 10, w: 520, h: 56 };
      if (kind === 'cabula')     return { x: 175, y: 10, w: 450, h: 50 };
      return { x: 160, y: 10, w: 480, h: 44 };
    }
    const maxW = kind === 'federacao' ? 520 : (kind === 'boss' ? 480 : (kind === 'cabula' ? 450 : 408));
    const w = Math.min(layout.screenW - 16, maxW);
    const x = (layout.screenW - w) / 2;
    const y = layout.isLandscapeMobile ? 6 : 8;
    const h = kind === 'federacao' ? (layout.isLandscapeMobile ? 46 : 54)
      : (kind === 'cabula' ? (layout.isLandscapeMobile ? 44 : 50)
      : (kind === 'boss' ? (layout.isLandscapeMobile ? 42 : 46)
      : (layout.isLandscapeMobile ? 38 : 42)));
    return { x, y, w, h };
  }

  return {
    WORLD_W,
    WORLD_H,
    clamp,
    getViewportModeForScene,
    computeViewportLayout,
    computeCameraTarget,
    clampCameraToWorld,
    stepCamera,
    screenToWorld,
    worldToScreen,
    getBolandeiraGaugeRect,
    getMinigameTopBarRect,
  };
});
