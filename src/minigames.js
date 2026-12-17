/**
 * ============================================================================
 * OS 5 MINIGAMES OPERACIONAIS — OETR: MISSÃO MODERNIZA
 * ============================================================================
 * 1) Bolandeira: Pressão no Hidrojato (Barcino | Redes Lavadas)
 * 2) Pirajá:     Fluxo da Rede — Gira-Canos (Hydrosistem | IVRE)
 * 3) Federação:  Despacho Duplo: Redes & Ramais (Pós-Moderniza | ISE)
 * 4) Cabula:     Linha Expressa da SS (Pós-Moderniza | IRE)
 * 5) Assessoria: Boss Final "A Chuva de Ajustes do Assessor" (Nota Técnica)
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Minigames = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (root) {
  const oetr = (root && root.OETR) || {};
  const Audio = oetr.Audio || { sfx: new Proxy({}, { get: () => () => {} }) };
  const Sprites = oetr.Sprites || {};
  const Viewport = oetr.Viewport || null;

  // Parâmetros calibrados de ritmo dos 5 minigames (~20-25% mais calmos, Arcade 120s 100% vencível)
  const PACE = Object.freeze({
    bolandeira: Object.freeze({
      gaugeSpeedStory: 1.18,
      gaugeSpeedArcadeInit: 1.26,
      gaugeSpeedArcadeCritical: 1.32,
      gaugeSpeedArcadePreventive: 1.14,
      moveMultArcade: 1.0,
      doneTimerArcade: 0.55,
      doneTimerStory: 1.2,
    }),
    piraja: Object.freeze({
      pressureRateArcade: 5.0,
      pressureRateStory: 3.5,
      keyCooldown: 0.24,
    }),
    federacao: Object.freeze({
      moveMultArcade: 1.0,
      truckSpeedArcade: 1.9,
      waveDelayArcadeSec: 0.36,
      waveDelayStoryMs: 1050,
      doneTimerArcade: 0.55,
    }),
    cabula: Object.freeze({
      moveMultArcade: 1.02,
      moveMultStory: 0.96,
      boostMult: 1.18,
      dashMult: 1.38,
      storyTargetLimitSec: 20,
      obstacleSpeedsArcade: Object.freeze([96, 102, 98, 88]),
      obstacleSpeedsStory: Object.freeze([66, 74, 66]),
    }),
    boss: Object.freeze({
      assessorPatrolSpeed: 52,
      projectileMinSpeed: 136,
      projectileMaxSpeed: 178,
      cadenceArcadeNormal: 1.18,
      cadenceArcadeDouble: 0.98,
      cadenceStory: 1.42,
      telegraphSec: 0.40,
      assessorWalkFps: 7,
    }),
  });

  function drawOffscreenHint(ctx, vpLayout, camera, targetX, targetY, label, color = '#facc15') {
    if (!vpLayout || vpLayout.mode === 'desktop' || !camera || !Viewport) return;
    const sp = Viewport.worldToScreen(vpLayout, camera, targetX, targetY);
    const margin = 16;
    if (sp.x >= margin && sp.x <= vpLayout.screenW - margin && sp.y >= 62 && sp.y <= vpLayout.screenH - 108) {
      return;
    }
    const isLeft = sp.x < margin;
    const isRight = sp.x > vpLayout.screenW - margin;
    const arrow = isLeft ? '◀ ' : (isRight ? ' ▶' : (sp.y < 62 ? '▲ ' : '▼ '));
    const text = isRight ? `${label}${arrow}` : `${arrow}${label}`;
    ctx.save();
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 16;
    const px = Math.max(8, Math.min(vpLayout.screenW - tw - 8, sp.x - tw / 2));
    const py = Math.max(70, Math.min(vpLayout.screenH - 122, sp.y - 13));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(px, py, tw, 24, 12);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px + tw / 2, py + 12);
    ctx.restore();
  }

  function truncateCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let out = text;
    while (out.length > 4 && ctx.measureText(out + '…').width > maxWidth) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  // ==========================================================================
  // 1) BOLANDEIRA — PRESSÃO NO HIDROJATO
  // ==========================================================================
  function createBolandeira(game) {
    const isArcade = !!game.arcadeRun;
    const pvs = [
      { id: 1, x: 170, y: 175, type: 'critical',   cleaned: false, pressure: 0.72, label: 'PV-01' },
      { id: 2, x: 362, y: 175, type: 'critical',   cleaned: false, pressure: 0.78, label: 'PV-02' },
      { id: 3, x: 615, y: 175, type: 'critical',   cleaned: false, pressure: 0.68, label: 'PV-03' },
      { id: 4, x: 245, y: 265, type: 'preventive', cleaned: false, pressure: 0.45, label: 'PV-04' },
      { id: 5, x: 545, y: 265, type: 'preventive', cleaned: false, pressure: 0.42, label: 'PV-05' },
    ];

    const state = {
      name: 'bolandeira',
      isArcade,
      pvs,
      cleanedCount: 0,
      perfectHits: 0,
      activePv: null,
      pendingPv: null,
      gaugePos: 0,
      prevGaugePos: 0,
      gaugeDir: 1,
      gaugeSpeed: isArcade ? PACE.bolandeira.gaugeSpeedArcadeInit : PACE.bolandeira.gaugeSpeedStory,
      jetFlashTimer: 0,
      lastJetTarget: null,
      gaugeHitFlash: { timer: 0, pos: 0.5, zone: 'green', particles: [] },
      sputterTimer: 0,
      done: false,
      doneTimer: 0,
    };

    game.showBark(
      isArcade ? 'ARCADE: Acerte 5 jatos na faixa VERDE! Erros reduzem o combo.' : 'Comece pelos pontos vermelhos — são os mais carregados!',
      'bolandeira'
    );
    game.setActionLabel('💧 LAVAR');

    function getNearestPV() {
      let best = null;
      let bestD = isArcade ? 72 : 62;
      pvs.forEach(pv => {
        if (pv.cleaned) return;
        const d = Math.hypot(game.player.x - pv.x, game.player.y - pv.y);
        if (d < bestD) { bestD = d; best = pv; }
      });
      return best;
    }

    function openPvGauge(pv) {
      state.activePv = pv;
      state.pendingPv = null;
      state.gaugePos = 0.1;
      state.prevGaugePos = 0.1;
      state.gaugeDir = 1;
      state.gaugeSpeed = isArcade
        ? (pv.type === 'critical' ? PACE.bolandeira.gaugeSpeedArcadeCritical : PACE.bolandeira.gaugeSpeedArcadePreventive)
        : PACE.bolandeira.gaugeSpeedStory;
      if (game.clearWalkTarget) game.clearWalkTarget();
      Audio.sfx.select();
    }

    function triggerGaugeFlash(pos, zone) {
      const col = zone === 'gold' ? '#fde047' : (zone === 'green' ? '#4ade80' : '#f87171');
      const particles = [];
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 28 + Math.random() * 44;
        particles.push({
          dx: 0,
          dy: 0,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2 + Math.random() * 2,
          color: i % 3 === 0 ? '#ffffff' : col,
        });
      }
      state.gaugeHitFlash = { timer: 0.3, pos, zone, particles };
    }

    function triggerAction() {
      if (state.done || state.sputterTimer > 0) return;

      // Se a barra de pressão já está aberta, avalia o timing!
      if (state.activePv) {
        const pv = state.activePv;
        const inGreen = state.gaugePos >= 0.36 && state.gaugePos <= 0.68;
        const inGoldenCenter = state.gaugePos >= 0.47 && state.gaugePos <= 0.57;
        triggerGaugeFlash(state.gaugePos, inGoldenCenter ? 'gold' : (inGreen ? 'green' : 'miss'));
        state.jetFlashTimer = 0.32;
        state.lastJetTarget = { x: pv.x, y: pv.y };
        Audio.sfx.waterJet();
        game.spawnWaterBurst(pv.x, pv.y, inGoldenCenter ? 34 : (inGreen ? 28 : 14));

        if (inGreen) {
          pv.cleaned = true;
          state.cleanedCount++;
          state.perfectHits++;
          state.activePv = null;
          Audio.sfx.success();
          if (isArcade) {
            const basePts = inGoldenCenter ? 130 : 100;
            const pts = game.arcadeRun.awardPoints(basePts, { quotaDone: state.perfectHits });
            const mult = game.arcadeRun.getComboMultiplier();
            const label = inGoldenCenter ? `🌟 PERFEITA! +${pts} (${mult}x)` : `💧 +${pts} (${mult}x)`;
            game.addFloatingText(pv.x, pv.y - 24, label, inGoldenCenter ? '#fde047' : '#4ade80');
          } else {
            game.addFloatingText(pv.x, pv.y - 24, '💧 JATO IDEAL! +20%', '#4ade80');
          }
          if (state.cleanedCount === 3) {
            game.showBark('Boa! A vazão já está voltando ao normal!', 'bolandeira');
          } else {
            game.showBark(inGoldenCenter ? 'Pressão perfeita no centro dourado!' : 'Jato perfeito! Trecho limpo pela Barcino!', 'barcino');
          }
          checkFinish();
        } else if (isArcade) {
          // Modo Arcade: fora da faixa verde NÃO conta para a cota de 5 e reduz combo em 1 degrau
          game.arcadeRun.registerErrorOrDamage();
          Audio.sfx.error();
          game.shake(4, 0.16);
          state.sputterTimer = 0.28;
          game.addFloatingText(pv.x, pv.y - 24, '❌ FORA DA FAIXA!', '#f87171');
          game.showBark('Fora da faixa verde! Mire no centro verde!', 'bolandeira');
        } else {
          // Modo História — Regra anti-frustração: limpa mesmo assim após breve jato de calibração
          state.sputterTimer = 0.65;
          game.addFloatingText(pv.x, pv.y - 24, '💦 CALIBRANDO...', '#fde047');
          game.showBark('Limpou, mas dá pra calibrar melhor a pressão no próximo!', 'bolandeira');
        }
        return;
      }

      // Abre barra de pressão se perto de um PV sujo
      const near = getNearestPV();
      if (near) {
        openPvGauge(near);
      } else {
        game.showBark('Aproxime-se (ou toque) de um Poço de Visita (PV) para lavar!', 'bolandeira');
      }
    }

    function checkFinish() {
      const targetDone = isArcade ? state.perfectHits >= 5 : state.cleanedCount >= pvs.length;
      if (targetDone) {
        state.done = true;
        state.doneTimer = isArcade ? PACE.bolandeira.doneTimerArcade : PACE.bolandeira.doneTimerStory;
        if (isArcade && game.arcadeRun.markStageQuotaCompleted) {
          game.arcadeRun.markStageQuotaCompleted();
        }
        if (!isArcade && state.perfectHits >= 4) game.state.medals.hidrojato = true;
        Audio.sfx.badge();
      }
    }

    function update(dt) {
      if (state.done) {
        state.doneTimer -= dt;
        if (state.doneTimer <= 0) game.finishMinigame('bolandeira');
        return;
      }

      // Sobe pressão visual nos PVs críticos
      pvs.forEach(pv => {
        if (!pv.cleaned) {
          pv.pressure = Math.min(1, pv.pressure + dt * (pv.type === 'critical' ? 0.035 : 0.015));
        }
      });

      if (state.jetFlashTimer > 0) state.jetFlashTimer = Math.max(0, state.jetFlashTimer - dt);
      if (state.gaugeHitFlash.timer > 0) {
        state.gaugeHitFlash.timer = Math.max(0, state.gaugeHitFlash.timer - dt);
        state.gaugeHitFlash.particles.forEach(p => {
          p.dx += p.vx * dt;
          p.dy += p.vy * dt;
        });
      }

      if (state.sputterTimer > 0) {
        state.sputterTimer -= dt;
        if (state.sputterTimer <= 0 && state.activePv) {
          if (isArcade) {
            // Re-arma a barra no mesmo PV para o jogador tentar acertar na faixa verde
            state.gaugePos = 0.1;
            state.prevGaugePos = 0.1;
            state.gaugeDir = 1;
          } else {
            state.activePv.cleaned = true;
            state.cleanedCount++;
            game.spawnWaterBurst(state.activePv.x, state.activePv.y, 18);
            state.activePv = null;
            Audio.sfx.success();
            checkFinish();
          }
        }
        return;
      }

      if (state.activePv) {
        // Enquanto barra está aberta, jogador fica parado calibrando o jato
        state.prevGaugePos = state.gaugePos;
        state.gaugePos += state.gaugeDir * state.gaugeSpeed * dt;
        if (state.gaugePos >= 1) { state.gaugePos = 1; state.gaugeDir = -1; }
        if (state.gaugePos <= 0) { state.gaugePos = 0; state.gaugeDir = 1; }
        game.setActionLabel('⚡ DISPARAR!');
      } else {
        game.movePlayer(dt, isArcade ? PACE.bolandeira.moveMultArcade : 1);
        if (state.pendingPv && !state.pendingPv.cleaned) {
          if (Math.hypot(game.player.x - state.pendingPv.x, game.player.y - state.pendingPv.y) < 68) {
            openPvGauge(state.pendingPv);
            return;
          }
        } else if (state.pendingPv && state.pendingPv.cleaned) {
          state.pendingPv = null;
        }
        const near = getNearestPV();
        game.setActionLabel(near ? `💧 LAVAR ${near.label}` : '💧 LAVAR');
      }
    }

    function handleCanvasTap(cx, cy) {
      if (state.activePv) {
        triggerAction();
        return true;
      }
      // Permite tocar direto num PV: se perto abre na hora; se longe caminha até lá e arma ao chegar!
      const clickedPv = pvs.find(pv => !pv.cleaned && Math.hypot(cx - pv.x, cy - pv.y) < 42);
      if (clickedPv) {
        if (Math.hypot(game.player.x - clickedPv.x, game.player.y - clickedPv.y) < 95) {
          openPvGauge(clickedPv);
        } else {
          state.pendingPv = clickedPv;
          if (game.setWalkTarget) game.setWalkTarget(clickedPv.x, clickedPv.y + 18);
          Audio.sfx.select();
        }
        return true;
      }
      state.pendingPv = null;
      return false;
    }

    function drawOverlay(ctx, t) {
      // Mangueira pressurizada com engate metálico, jato e espuma animada na água
      const hosePv = state.activePv || (state.jetFlashTimer > 0 ? state.lastJetTarget : null);
      if (hosePv) {
        ctx.save();
        // Mangueira do caminhão até a Marília
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(148, 370);
        ctx.quadraticCurveTo(game.player.x - 10, 355, game.player.x, game.player.y - 12);
        ctx.stroke();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Esguicho/bocal de latão
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.arc(game.player.x, game.player.y - 14, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2; ctx.stroke();

        // Jato pressurizado da Marília até o PV + gotículas e espuma
        const isFiring = state.jetFlashTimer > 0;
        ctx.strokeStyle = isFiring ? 'rgba(14, 165, 233, 0.55)' : 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = isFiring ? 10 : 5;
        ctx.beginPath();
        ctx.moveTo(game.player.x, game.player.y - 14);
        ctx.lineTo(hosePv.x, hosePv.y);
        ctx.stroke();

        ctx.strokeStyle = isFiring ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = isFiring ? 4.5 : 2.5;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -t * 105;
        ctx.stroke();
        ctx.setLineDash([]);

        // Gotas e espuma de impacto no PV
        for (let i = 0; i < 6; i++) {
          const prog = ((t * 3.4 + i * 0.17) % 1);
          const gx = game.player.x + (hosePv.x - game.player.x) * prog + Math.sin(i * 2.1 + t * 9) * 3;
          const gy = (game.player.y - 14) + (hosePv.y - (game.player.y - 14)) * prog + Math.cos(i * 1.7 + t * 8) * 3;
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#bae6fd';
          ctx.beginPath(); ctx.arc(gx, gy, isFiring ? 2.6 : 1.7, 0, Math.PI * 2); ctx.fill();
        }
        if (isFiring) {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + t * 6;
            ctx.beginPath(); ctx.arc(hosePv.x + Math.cos(ang) * 14, hosePv.y + Math.sin(ang) * 10, 3.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }

      // Seta guia apontando para o próximo PV prioritário (vermelhos primeiro!)
      if (!state.activePv && !state.done) {
        const target = state.pendingPv || pvs.find(p => !p.cleaned && p.type === 'critical') || pvs.find(p => !p.cleaned);
        if (target) {
          const bounce = Math.sin(t * 9) * 5;
          ctx.fillStyle = target.type === 'critical' ? '#ef4444' : '#facc15';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('▼', target.x, target.y - 34 + bounce);
        }
      }
    }

    function drawSteelPanel(ctx, x, y, w, h, r, rimColor) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
      ctx.beginPath(); ctx.roundRect(x + 3, y + 4, w, h, r + 1); ctx.fill();

      const outerGrad = ctx.createLinearGradient(x, y, x, y + h);
      outerGrad.addColorStop(0, '#475569');
      outerGrad.addColorStop(0.5, '#1e293b');
      outerGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = outerGrad;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Painel interno chanfrado em aço escuro
      ctx.fillStyle = '#091326';
      ctx.beginPath(); ctx.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, Math.max(4, r - 3)); ctx.fill();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 4 rebites metálicos nos cantos
      const offs = [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]];
      offs.forEach(([rx, ry]) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(rx, ry, 2.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(rx, ry, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(rx - 1, ry - 1, 1.2, 1.2);
      });
    }

    function drawScreenHUD(ctx, t, vpLayout, camera) {
      const isDesktopMode = !!(vpLayout && vpLayout.mode === 'desktop');
      if (!isDesktopMode) {
        const topRect = Viewport
          ? Viewport.getMinigameTopBarRect(vpLayout, 'bolandeira', isArcade)
          : { x: 196, y: isArcade ? 88 : 10, w: 408, h: isArcade ? 39 : 44 };

        // Barra superior de progresso harmonizada em coordenadas de tela
        const doneVal = isArcade ? state.perfectHits : state.cleanedCount;
        const pct = Math.round((doneVal / pvs.length) * 100);
        const { x: barX, y: barY, w: barW, h: barH } = topRect;
        drawSteelPanel(ctx, barX, barY, barW, barH, 10, pct >= 100 ? '#4ade80' : '#38bdf8');

        // Ícone gota pressurizada à esquerda
        const dropCx = barX + 24, dropCy = barY + barH * 0.5;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(dropCx, dropCy, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(dropCx, dropCy - 6);
        ctx.quadraticCurveTo(dropCx + 5.5, dropCy + 1, dropCx, dropCy + 6);
        ctx.quadraticCurveTo(dropCx - 5.5, dropCy + 1, dropCx, dropCy - 6);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(dropCx - 2, dropCy, 1.8, 3);

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold ${barW < 360 ? '9.5' : '10.5'}px monospace`;
        const barTitle = isArcade
          ? (barW < 350 ? 'ACERTOS VERDES' : 'ACERTOS VERDES • BARCINO')
          : (barW < 350 ? 'REDES LAVADAS' : 'REDES LAVADAS • BARCINO');
        ctx.fillText(barTitle, barX + 41, barY + 13);

        // Pílula direita de contagem
        const cntTxt = `${doneVal}/5 (${pct}%)`;
        const cntW = Math.min(80, Math.max(66, Math.round(barW * 0.2)));
        ctx.fillStyle = pct >= 100 ? 'rgba(21, 128, 61, 0.85)' : 'rgba(14, 116, 144, 0.78)';
        ctx.beginPath(); ctx.roundRect(barX + barW - cntW - 14, barY + 6, cntW, 14, 5); ctx.fill();
        ctx.strokeStyle = pct >= 100 ? '#86efac' : '#7dd3fc'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cntTxt, barX + barW - cntW / 2 - 14, barY + 13.3);

        // Trilho segmentado (5 segmentos blindados)
        const segStartX = barX + 41, segY = barY + (barH <= 40 ? 22 : 25), segTotalW = barW - 55, segH = barH <= 40 ? 10 : 12;
        const segGap = 4;
        const segW = (segTotalW - segGap * 4) / 5;
        for (let i = 0; i < 5; i++) {
          const sx = segStartX + i * (segW + segGap);
          const lit = i < doneVal;
          ctx.fillStyle = '#060d1b';
          ctx.beginPath(); ctx.roundRect(sx, segY, segW, segH, 3); ctx.fill();
          ctx.strokeStyle = lit ? (pct >= 100 ? '#86efac' : '#7dd3fc') : '#334155';
          ctx.lineWidth = 1; ctx.stroke();
          if (lit) {
            const sGrad = ctx.createLinearGradient(sx, segY, sx, segY + segH);
            sGrad.addColorStop(0, pct >= 100 ? '#4ade80' : '#38bdf8');
            sGrad.addColorStop(1, pct >= 100 ? '#15803d' : '#0284c7');
            ctx.fillStyle = sGrad;
            ctx.beginPath(); ctx.roundRect(sx + 1, segY + 1, segW - 2, segH - 2, 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.fillRect(sx + 2, segY + 1.5, Math.max(0, segW - 4), 2.5);
          }
        }
      }

      // Dica lateral se o próximo PV estiver fora da câmera no celular
      if (!state.activePv && !state.done) {
        const target = state.pendingPv || pvs.find(p => !p.cleaned && p.type === 'critical') || pvs.find(p => !p.cleaned);
        if (target) {
          drawOffscreenHint(ctx, vpLayout, camera, target.x, target.y, `💧 ${target.label}`, target.type === 'critical' ? '#fca5a5' : '#fde047');
        }
      }

      // Medidor 16-bit industrial / manômetro do Hidrojato (sempre em coordenadas de tela!)
      const showHitlingering = !state.activePv && state.gaugeHitFlash.timer > 0;
      if (state.activePv || showHitlingering) {
        const gRect = Viewport
          ? Viewport.getBolandeiraGaugeRect(vpLayout)
          : { x: 198, y: 310, w: 404, h: 74, railH: 20 };
        const { x: bx, y: by, w: bw, h: bh, railH: gh } = gRect;
        state.lastGaugeRect = { x: bx, y: by, w: bw, h: bh, railH: gh };

        ctx.save();
        if (showHitlingering) {
          ctx.globalAlpha = Math.min(1, state.gaugeHitFlash.timer / 0.2);
        }
        drawSteelPanel(ctx, bx, by, bw, bh, 12, state.sputterTimer > 0 ? '#ef4444' : '#38bdf8');

        const activePos = state.activePv ? state.gaugePos : state.gaugeHitFlash.pos;
        const pvLabel = state.activePv ? state.activePv.label : 'OK';

        // Ícone de manômetro circular à esquerda (com agulha sincronizada!)
        const dialX = bx + 29, dialY = by + Math.round(bh * 0.54);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(dialX, dialY, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(dialX, dialY, 13, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ef4444'; ctx.beginPath(); ctx.arc(dialX, dialY, 10, Math.PI * 0.85, Math.PI * 1.25); ctx.stroke();
        ctx.strokeStyle = '#22c55e'; ctx.beginPath(); ctx.arc(dialX, dialY, 10, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
        ctx.strokeStyle = '#facc15'; ctx.beginPath(); ctx.arc(dialX, dialY, 10, Math.PI * 1.44, Math.PI * 1.56); ctx.stroke();
        ctx.strokeStyle = '#ef4444'; ctx.beginPath(); ctx.arc(dialX, dialY, 10, Math.PI * 1.75, Math.PI * 2.15); ctx.stroke();
        const dialAng = Math.PI * (0.85 + activePos * 1.3);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(dialX, dialY); ctx.lineTo(dialX + Math.cos(dialAng) * 10, dialY + Math.sin(dialAng) * 10); ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.arc(dialX, dialY, 2.5, 0, Math.PI * 2); ctx.fill();

        // Cabeçalho limpo: esquerda "PV-XX • HIDROJATO", direita pílula "★ CENTRO = +BÔNUS"
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold ${bw < 360 ? '10.5' : '11.5'}px monospace`;
        ctx.fillText(`${pvLabel} • HIDROJATO`, bx + 54, by + 18);

        const pillW = isArcade ? (bw < 360 ? 128 : 148) : 132;
        const pillX = bx + bw - pillW - 14;
        const pillY = by + 9;
        ctx.fillStyle = isArcade ? 'rgba(66, 32, 6, 0.92)' : 'rgba(6, 78, 59, 0.9)';
        ctx.beginPath(); ctx.roundRect(pillX, pillY, pillW, 18, 6); ctx.fill();
        ctx.strokeStyle = isArcade ? '#facc15' : '#4ade80'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = isArcade ? '#fde047' : '#86efac';
        ctx.font = `bold ${bw < 360 ? '9' : '9.5'}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(
          isArcade ? (bw < 360 ? '★ CENTRO = BÔNUS' : '★ CENTRO = +BÔNUS') : 'ACERTE NA FAIXA VERDE',
          pillX + pillW / 2,
          pillY + 9.5
        );

        // Trilho recuado graduado com bordas metálicas (grande no Retrato!)
        const gx = bx + 54, gy = by + bh - gh - 14, gw = bw - 68;
        ctx.fillStyle = '#050b16';
        ctx.beginPath(); ctx.roundRect(gx - 2, gy - 2, gw + 4, gh + 4, 5); ctx.fill();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#142033';
        ctx.fillRect(gx, gy, gw, gh);

        ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.fillRect(gx, gy, gw * 0.16, gh);
        ctx.fillRect(gx + gw * 0.84, gy, gw * 0.16, gh);

        // Zona VERDE (0.36..0.68 preservada 100%)
        const greenX = gx + gw * 0.36, greenW = gw * 0.32;
        const gZoneGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
        gZoneGrad.addColorStop(0, '#16a34a');
        gZoneGrad.addColorStop(0.5, '#22c55e');
        gZoneGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = gZoneGrad;
        ctx.fillRect(greenX, gy, greenW, gh);
        ctx.save();
        ctx.beginPath(); ctx.rect(greenX, gy, greenW, gh); ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        for (let sx = greenX - 16; sx < greenX + greenW + 16; sx += 12) {
          ctx.beginPath();
          ctx.moveTo(sx, gy); ctx.lineTo(sx + 5, gy);
          ctx.lineTo(sx - 5, gy + gh); ctx.lineTo(sx - 10, gy + gh);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.6;
        ctx.strokeRect(greenX, gy, greenW, gh);

        // Zona DOURADA central (0.47..0.57 preservada 100%)
        if (isArcade) {
          const goldX = gx + gw * 0.47, goldW = gw * 0.10;
          const goldPulse = 0.5 + 0.5 * Math.sin(t * 10);
          const goldGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
          goldGrad.addColorStop(0, '#fef08a');
          goldGrad.addColorStop(0.5, '#facc15');
          goldGrad.addColorStop(1, '#ca8a04');
          ctx.fillStyle = goldGrad;
          ctx.fillRect(goldX, gy, goldW, gh);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + goldPulse * 0.28})`;
          ctx.fillRect(goldX, gy, goldW, gh);
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
          ctx.strokeRect(goldX, gy, goldW, gh);

          const starCx = goldX + goldW * 0.5;
          const starCy = gy - 7;
          ctx.fillStyle = `rgba(250, 204, 21, ${0.28 + goldPulse * 0.3})`;
          ctx.beginPath(); ctx.arc(starCx, starCy, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', starCx, starCy + 0.5);
        }

        // Escala graduada
        for (let k = 1; k < 20; k++) {
          const tx = Math.round(gx + (gw * k) / 20);
          const major = k % 5 === 0;
          ctx.fillStyle = major ? 'rgba(226, 232, 240, 0.7)' : 'rgba(148, 163, 184, 0.42)';
          ctx.fillRect(tx, gy, 1, major ? 5 : 3);
          ctx.fillRect(tx, gy + gh - (major ? 5 : 3), 1, major ? 5 : 3);
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(gx, gy, gw, 4);

        // Flash na zona acertada
        if (state.gaugeHitFlash.timer > 0) {
          const fRatio = state.gaugeHitFlash.timer / 0.3;
          const fZone = state.gaugeHitFlash.zone;
          if (fZone === 'gold') {
            ctx.fillStyle = `rgba(254, 240, 138, ${fRatio * 0.85})`;
            ctx.fillRect(gx + gw * 0.47 - 2, gy - 2, gw * 0.10 + 4, gh + 4);
          } else if (fZone === 'green') {
            ctx.fillStyle = `rgba(134, 239, 172, ${fRatio * 0.75})`;
            ctx.fillRect(greenX - 1, gy - 1, greenW + 2, gh + 2);
          } else {
            ctx.fillStyle = `rgba(248, 113, 113, ${fRatio * 0.65})`;
            ctx.fillRect(gx, gy, gw, gh);
          }
          const fx = gx + state.gaugeHitFlash.pos * gw;
          const fy = gy + gh * 0.5;
          state.gaugeHitFlash.particles.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.fillRect(fx + p.dx - p.size * 0.5, fy + p.dy - p.size * 0.5, p.size, p.size);
          });
        }

        // Ponteiro / agulha dinâmica
        const inGoldNow = isArcade && activePos >= 0.47 && activePos <= 0.57;
        const inGreenNow = activePos >= 0.36 && activePos <= 0.68;
        let ptrCol = '#38bdf8', ptrGlow = 'rgba(56, 189, 248, 0.45)';
        if (state.sputterTimer > 0) {
          ptrCol = '#f87171'; ptrGlow = 'rgba(248, 113, 113, 0.55)';
        } else if (inGoldNow) {
          ptrCol = '#fde047'; ptrGlow = 'rgba(250, 204, 21, 0.78)';
        } else if (inGreenNow) {
          ptrCol = '#4ade80'; ptrGlow = 'rgba(74, 222, 128, 0.6)';
        }

        for (let step = 1; step <= 3; step++) {
          const lerpPos = activePos + (state.prevGaugePos - activePos) * (step * 0.42);
          const trailX = gx + Math.max(0, Math.min(1, lerpPos)) * gw;
          ctx.fillStyle = ptrCol;
          ctx.globalAlpha = (showHitlingering ? Math.min(1, state.gaugeHitFlash.timer / 0.2) : 1) * (0.28 / step);
          ctx.fillRect(trailX - 1.5, gy + 1, 3, gh - 2);
        }
        ctx.globalAlpha = showHitlingering ? Math.min(1, state.gaugeHitFlash.timer / 0.2) : 1;

        const mx = gx + activePos * gw;
        ctx.fillStyle = ptrGlow;
        ctx.fillRect(mx - 5, gy - 2, 10, gh + 4);

        ctx.fillStyle = ptrCol;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 5.5, gy - 7); ctx.lineTo(mx + 5.5, gy - 7); ctx.lineTo(mx, gy + 1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx - 5.5, gy + gh + 7); ctx.lineTo(mx + 5.5, gy + gh + 7); ctx.lineTo(mx, gy + gh - 1);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - 2, gy - 1, 4, gh + 2);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
        ctx.strokeRect(mx - 2, gy - 1, 4, gh + 2);
        ctx.fillStyle = ptrCol;
        ctx.fillRect(mx - 1, gy + 1, 2, gh - 2);

        if (inGoldNow && state.sputterTimer <= 0) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(mx, gy + gh * 0.5 - 5);
          ctx.lineTo(mx + 4.5, gy + gh * 0.5);
          ctx.lineTo(mx, gy + gh * 0.5 + 5);
          ctx.lineTo(mx - 4.5, gy + gh * 0.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    return {
      state,
      update,
      triggerAction,
      handleCanvasTap,
      drawOverlay,
      drawScreenHUD,
    };
  }

  // ==========================================================================
  // 2) PIRAJÁ — FLUXO DA REDE (GIRA-CANOS DE PIRAJÁ)
  // ==========================================================================
  function createPiraja(game) {
    // Portas: N=1, E=2, S=4, W=8
    const BASE_MASK = { I: 5, L: 3, T: 7, '+': 15 };

    function rotMask(shape, rot, fixedMask) {
      if (fixedMask !== undefined) return fixedMask;
      let m = BASE_MASK[shape] || 0;
      for (let i = 0; i < (rot & 3); i++) {
        let n = 0;
        if (m & 1) n |= 2;
        if (m & 2) n |= 4;
        if (m & 4) n |= 8;
        if (m & 8) n |= 1;
        m = n;
      }
      return m;
    }

    // Dois circuitos matematicamente verificados (4x3 e 4x4)
    const CIRCUITS = [
      {
        title: 'CIRCUITO 1/2 — AQUECIMENTO NA LADEIRA (4×3)',
        cols: 4, rows: 3,
        tiles: [
          // Row 0
          { shape: 'SRC', fixedMask: 2, fixed: true },
          { shape: 'L', rot: 1, solRot: 2 },
          { shape: 'L', rot: 1 },
          { shape: 'L', rot: 2 },
          // Row 1
          { shape: 'T', rot: 1 },
          { shape: 'L', rot: 3, solRot: 0, hydro: true },
          { shape: 'I', rot: 0, solRot: 1 },
          { shape: 'L', rot: 0, solRot: 2 },
          // Row 2
          { shape: 'L', rot: 0 },
          { shape: 'I', rot: 1 },
          { shape: 'T', rot: 3 },
          { shape: 'SINK', fixedMask: 1, fixed: true },
        ],
        solutionOrder: [1, 5, 6, 7],
      },
      {
        title: 'CIRCUITO 2/2 — LADEIRA PRINCIPAL DE PIRAJÁ (4×4)',
        cols: 4, rows: 4,
        tiles: [
          // Row 0
          { shape: 'SRC', fixedMask: 4, fixed: true },
          { shape: 'I', rot: 0 },
          { shape: 'L', rot: 3, solRot: 1 },
          { shape: 'L', rot: 0, solRot: 2 },
          // Row 1
          { shape: 'L', rot: 2, solRot: 0 },
          { shape: 'I', rot: 0, solRot: 1, hydro: true },
          { shape: 'L', rot: 1, solRot: 3 },
          { shape: 'I', rot: 1, solRot: 0 },
          // Row 2
          { shape: 'L', rot: 0 },
          { shape: 'T', rot: 1 },
          { shape: 'L', rot: 2, solRot: 1 },
          { shape: 'L', rot: 0, solRot: 3, hydro: true },
          // Row 3
          { shape: 'L', rot: 0 },
          { shape: 'I', rot: 1 },
          { shape: 'L', rot: 3, solRot: 0 },
          { shape: 'SINK', fixedMask: 8, fixed: true },
        ],
        solutionOrder: [4, 5, 6, 2, 3, 7, 11, 10, 14],
      },
    ];

    const isArcade = !!game.arcadeRun;
    const ArcadeMod = window.OETR.Arcade;
    const arcadeCircuits = isArcade && ArcadeMod
      ? (ArcadeMod.pickPirajaArcadePair ? ArcadeMod.pickPirajaArcadePair() : [ArcadeMod.pickPirajaCircuit()])
      : null;

    const state = {
      name: 'piraja',
      isArcade,
      circuitIdx: 0,
      cols: 4,
      rows: 3,
      srcIdx: 0,
      sinkIdx: 11,
      tiles: [],
      cursor: 1,
      pressure: 0,
      overflowed: false,
      hintTileIdx: -1,
      transitionTimer: 0,
      done: false,
      ivreScore: 95,
      clicksUsed: 0,
      parMoves: arcadeCircuits ? arcadeCircuits.reduce((s, c) => s + (c.minMoves || 4), 0) : 0,
      lastWateredCount: 1,
    };

    const overlayEl = document.getElementById('piraja-overlay');
    const gridEl = document.getElementById('piraja-grid');
    const titleEl = document.getElementById('piraja-title');
    const pressureBarEl = document.getElementById('piraja-pressure-fill');
    const ivreBarEl = document.getElementById('piraja-ivre-fill');
    let cellButtons = [];
    let cellSvgs = [];
    let cellBadges = [];

    function isTileAligned(tile) {
      if (!tile || tile.solRot === undefined) return true;
      return rotMask(tile.shape, tile.rot, tile.fixedMask) === rotMask(tile.shape, tile.solRot, tile.fixedMask);
    }

    function createPipeSVGElement(tile) {
      const mask = tile.fixed ? tile.fixedMask : BASE_MASK[tile.shape];
      const parts = [];

      // Corpo externo metálico 3D dos trechos (highlight superior, corpo e sombra inferior)
      if (mask & 1) {
        parts.push('<rect class="pipe-outer" x="18" y="0" width="28" height="34"/><rect class="pipe-body" x="21" y="0" width="22" height="34"/><rect class="pipe-hi" x="23" y="0" width="5" height="34"/><rect class="pipe-shadow" x="38" y="0" width="5" height="34"/>');
      }
      if (mask & 2) {
        parts.push('<rect class="pipe-outer" x="30" y="18" width="34" height="28"/><rect class="pipe-body" x="30" y="21" width="34" height="22"/><rect class="pipe-hi" x="30" y="23" width="34" height="5"/><rect class="pipe-shadow" x="30" y="38" width="34" height="5"/>');
      }
      if (mask & 4) {
        parts.push('<rect class="pipe-outer" x="18" y="30" width="28" height="34"/><rect class="pipe-body" x="21" y="30" width="22" height="34"/><rect class="pipe-hi" x="23" y="30" width="5" height="34"/><rect class="pipe-shadow" x="38" y="30" width="5" height="34"/>');
      }
      if (mask & 8) {
        parts.push('<rect class="pipe-outer" x="0" y="18" width="34" height="28"/><rect class="pipe-body" x="0" y="21" width="34" height="22"/><rect class="pipe-hi" x="0" y="23" width="34" height="5"/><rect class="pipe-shadow" x="0" y="38" width="34" height="5"/>');
      }

      // Junta central arredondada 3D com reflexo
      parts.push('<circle class="pipe-outer" cx="32" cy="32" r="14"/><circle class="pipe-body" cx="32" cy="32" r="11"/><circle class="pipe-hi" cx="29" cy="29" r="5"/>');

      // Flanges com parafusos/rebites metálicos nas extremidades conectáveis
      if (mask & 1) {
        parts.push('<rect class="pipe-flange" x="15" y="0" width="34" height="6" rx="2"/><circle class="pipe-rivet" cx="19" cy="3" r="1.3"/><circle class="pipe-rivet" cx="45" cy="3" r="1.3"/>');
      }
      if (mask & 2) {
        parts.push('<rect class="pipe-flange" x="58" y="15" width="6" height="34" rx="2"/><circle class="pipe-rivet" cx="61" cy="19" r="1.3"/><circle class="pipe-rivet" cx="61" cy="45" r="1.3"/>');
      }
      if (mask & 4) {
        parts.push('<rect class="pipe-flange" x="15" y="58" width="34" height="6" rx="2"/><circle class="pipe-rivet" cx="19" cy="61" r="1.3"/><circle class="pipe-rivet" cx="45" cy="61" r="1.3"/>');
      }
      if (mask & 8) {
        parts.push('<rect class="pipe-flange" x="0" y="15" width="6" height="34" rx="2"/><circle class="pipe-rivet" cx="3" cy="19" r="1.3"/><circle class="pipe-rivet" cx="3" cy="45" r="1.3"/>');
      }

      // Canal interno de água + linhas de fluxo e bolhas brilhantes
      if (mask & 1) parts.push('<rect class="pipe-core" x="27" y="0" width="10" height="32"/><line class="pipe-flow" x1="32" y1="0" x2="32" y2="32"/><circle class="pipe-bubble" cx="30" cy="12" r="1.6"/>');
      if (mask & 2) parts.push('<rect class="pipe-core" x="32" y="27" width="32" height="10"/><line class="pipe-flow" x1="32" y1="32" x2="64" y2="32"/><circle class="pipe-bubble" cx="50" cy="30" r="1.6"/>');
      if (mask & 4) parts.push('<rect class="pipe-core" x="27" y="32" width="10" height="32"/><line class="pipe-flow" x1="32" y1="32" x2="32" y2="64"/><circle class="pipe-bubble" cx="34" cy="50" r="1.6"/>');
      if (mask & 8) parts.push('<rect class="pipe-core" x="0" y="27" width="32" height="10"/><line class="pipe-flow" x1="0" y1="32" x2="32" y2="32"/><circle class="pipe-bubble" cx="14" cy="34" r="1.6"/>');
      parts.push('<circle class="pipe-core" cx="32" cy="32" r="5"/>');

      // Volante de registro em peças HYDRO (gira e fica verde ao liberar)
      if (tile.hydro) {
        parts.push('<g class="pipe-valve"><circle class="pipe-valve-ring" cx="32" cy="32" r="11.5"/><line class="pipe-valve-spoke" x1="21.5" y1="32" x2="42.5" y2="32"/><line class="pipe-valve-spoke" x1="32" y1="21.5" x2="32" y2="42.5"/><circle class="pipe-valve-hub" cx="32" cy="32" r="3.4"/></g>');
      }

      const wrap = document.createElement('div');
      wrap.innerHTML = `<svg viewBox="0 0 64 64" class="pipe-svg">${parts.join('')}</svg>`;
      return wrap.firstElementChild;
    }

    function buildGrid() {
      gridEl.innerHTML = '';
      cellButtons = [];
      cellSvgs = [];
      cellBadges = [];
      state.tiles.forEach((tile, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pipe-cell';
        btn.setAttribute('aria-label', tile.fixed ? (tile.shape === 'SRC' ? 'Origem Alta' : 'Coletor Tronco') : `Cano ${idx + 1}`);

        const svgEl = createPipeSVGElement(tile);
        if (!tile.fixed) {
          svgEl.style.transform = `rotate(${tile.visualAngle}deg)`;
        }
        btn.appendChild(svgEl);

        let badgeEl = null;
        if (tile.shape === 'SRC' || tile.shape === 'SINK' || tile.hydro) {
          badgeEl = document.createElement('span');
          badgeEl.className = 'pipe-badge';
          btn.appendChild(badgeEl);
        }

        const onCellTap = (e) => {
          if (e.button === 2) return;
          e.preventDefault();
          rotateTile(idx, 1);
        };
        if (game.bindTap) {
          game.bindTap(btn, onCellTap);
        } else {
          btn.addEventListener('pointerdown', onCellTap);
        }
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          rotateTile(idx, -1);
        });
        btn.addEventListener('focus', () => {
          if (state.cursor !== idx) {
            state.cursor = idx;
            renderGrid();
          }
        });
        gridEl.appendChild(btn);
        cellButtons.push(btn);
        cellSvgs.push(svgEl);
        cellBadges.push(badgeEl);
      });
    }

    function describeSrcLocation() {
      const r = Math.floor(state.srcIdx / state.cols);
      const c = state.srcIdx % state.cols;
      const vert = r === 0 ? 'superior' : (r >= state.rows - 1 ? 'inferior' : 'central');
      const horiz = c === 0 ? 'esquerdo' : (c >= state.cols - 1 ? 'direito' : 'central');
      if (vert === 'central' && horiz === 'central') return 'no centro';
      return `no lado ${vert} ${horiz}`;
    }

    function loadCircuit(idx) {
      const def = isArcade && arcadeCircuits ? arcadeCircuits[idx] : CIRCUITS[idx];
      state.circuitIdx = idx;
      state.cols = def.cols;
      state.rows = def.rows;
      state.srcIdx = def.srcIdx !== undefined ? def.srcIdx : 0;
      state.sinkIdx = def.sinkIdx !== undefined ? def.sinkIdx : (def.tiles.length - 1);
      state.tiles = def.tiles.map(t => {
        const startRot = t.rot || 0;
        return {
          ...t,
          rot: startRot,
          visualAngle: t.fixed ? 0 : startRot * 90,
          watered: false,
          flowDepth: 0,
          cleared: false,
        };
      });
      const defaultCursor = def.solutionOrder
        ? def.solutionOrder[0]
        : Math.max(0, state.tiles.findIndex(t => !t.fixed && (t.clicksNeeded || 0) > 0));
      state.cursor = defaultCursor >= 0 ? defaultCursor : 0;
      state.pressure = idx > 0 ? Math.max(0, state.pressure - 30) : 0;
      state.hintTileIdx = -1;
      state.lastWateredCount = 1;
      titleEl.textContent = isArcade ? `ARCADE ${idx + 1}/${arcadeCircuits.length}: ${def.title}` : def.title;
      gridEl.style.gridTemplateColumns = `repeat(${def.cols}, 1fr)`;
      gridEl.classList.toggle('rows-4', def.rows >= 4);
      gridEl.classList.toggle('cols-3', def.cols === 3);
      buildGrid();
      computeFlow(false);
      renderGrid();
      game.showBark(
        `Comece pela origem 💧 ALTA (${describeSrcLocation()}) — acompanhe o fluxo azul!`,
        'piraja'
      );
    }

    function computeFlow(playFeedback = true) {
      const prevWatered = state.tiles.map(t => !!t.watered);
      state.tiles.forEach(t => { t.watered = false; t.flowDepth = 0; });
      const { cols, rows, tiles, srcIdx, sinkIdx } = state;
      const queue = [srcIdx];
      tiles[srcIdx].watered = true;
      tiles[srcIdx].flowDepth = 0;

      const DIRS = [
        { bit: 1, opp: 4, dr: -1, dc: 0 },
        { bit: 2, opp: 8, dr: 0,  dc: 1 },
        { bit: 4, opp: 1, dr: 1,  dc: 0 },
        { bit: 8, opp: 2, dr: 0,  dc: -1 },
      ];

      let newlyClearedHydro = false;
      while (queue.length > 0) {
        const idx = queue.shift();
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const t = tiles[idx];
        const mask = rotMask(t.shape, t.rot, t.fixedMask);

        if (t.hydro && !t.cleared) {
          t.cleared = true;
          newlyClearedHydro = true;
        }

        DIRS.forEach(d => {
          if (!(mask & d.bit)) return;
          const nr = r + d.dr;
          const nc = c + d.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
          const nIdx = nr * cols + nc;
          const nt = tiles[nIdx];
          if (nt.watered) return;
          const nMask = rotMask(nt.shape, nt.rot, nt.fixedMask);
          if (nMask & d.opp) {
            nt.watered = true;
            nt.flowDepth = t.flowDepth + 1;
            queue.push(nIdx);
          }
        });
      }

      const wateredCount = tiles.filter(t => t.watered).length;
      if (playFeedback && wateredCount > state.lastWateredCount) {
        state.pressure = Math.max(0, state.pressure - 10);
      }
      state.lastWateredCount = wateredCount;

      if (newlyClearedHydro && playFeedback) {
        Audio.sfx.flow();
        game.spawnWaterBurst(400, 220, 24);
        if (isArcade) {
          const pts = game.arcadeRun.awardPoints(100);
          game.addFloatingText(400, 95, `🔧 HYDRO +${pts}`, '#67e8f9');
          game.showBark(`Hydrosistem liberada! +${pts} pts!`, 'hydrosistem');
        } else {
          game.showBark('Boa! A Hydrosistem limpou o bloqueio e o fluxo seguiu!', 'hydrosistem');
        }
      }

      // Barra IVRE calibrada ao comprimento real do circuito
      const targetLen = Math.max(4, Math.ceil(tiles.length * 0.55));
      const flowRatio = Math.min(1, Math.max(0, (wateredCount - 1) / (targetLen - 1)));
      if (isArcade) {
        const hi = state.circuitIdx === 0 ? 94 : 62;
        const lo = state.circuitIdx === 0 ? 42 : 12;
        state.ivreScore = Math.round(hi - flowRatio * (hi - lo));
      } else {
        const baseIvre = state.circuitIdx === 0 ? 92 - wateredCount * 7 : 52 - wateredCount * 4;
        state.ivreScore = Math.max(12, Math.min(95, baseIvre));
      }
      ivreBarEl.style.width = `${state.ivreScore}%`;
      ivreBarEl.style.background = state.ivreScore <= 25 ? '#22c55e' : '#f97316';

      // Anima pulso nos trechos recém-conectados
      tiles.forEach((t, idx) => {
        const btn = cellButtons[idx];
        if (!btn) return;
        if (t.watered && !prevWatered[idx] && playFeedback) {
          btn.style.setProperty('--flow-delay', `${Math.min(240, t.flowDepth * 45)}ms`);
          btn.classList.remove('flow-pulse');
          void btn.offsetWidth;
          btn.classList.add('flow-pulse');
        } else if (!t.watered) {
          btn.classList.remove('flow-pulse');
        }
      });

      // Verifica vitória do circuito (Coletor conectado + todos pontos Hydrosistem limpos)
      const sink = tiles[sinkIdx];
      const allHydros = tiles.every(t => !t.hydro || t.watered);
      if (sink.watered && allHydros && state.transitionTimer <= 0 && !state.done) {
        Audio.sfx.success();
        game.spawnWaterBurst(400, 225, 28);
        game.spawnSparkles(400, 225, '#38bdf8', 22);
        const isLastCircuit = isArcade
          ? state.circuitIdx >= arcadeCircuits.length - 1
          : state.circuitIdx >= CIRCUITS.length - 1;
        state.ivreScore = isLastCircuit ? 8 : 45;
        ivreBarEl.style.width = `${state.ivreScore}%`;
        ivreBarEl.style.background = '#22c55e';

        if (isArcade) {
          if (!isLastCircuit) {
            const pts = game.arcadeRun.awardPoints(150, { quotaDone: 1 });
            game.addFloatingText(400, 120, `💧 TRECHO 1/2 +${pts}`, '#4ade80');
            game.showBark('Primeiro trecho livre! Agora o circuito principal com HYDRO!', 'piraja');
            state.transitionTimer = 0.45;
          } else {
            const ptsMain = game.arcadeRun.awardPoints(250, { quotaDone: 2 });
            let parBonus = 0;
            if (state.clicksUsed <= state.parMoves + 2) {
              parBonus = game.arcadeRun.awardPoints(100, { stepCombo: false });
            }
            if (game.arcadeRun.markStageQuotaCompleted) {
              game.arcadeRun.markStageQuotaCompleted();
            }
            const msg = parBonus > 0
              ? `Circuito fechado com eficiência! +${ptsMain + parBonus} pts!`
              : `Circuito fechado! +${ptsMain} pts!`;
            game.showBark(msg, 'piraja');
            Audio.sfx.badge();
            state.done = true;
            state.transitionTimer = 0.55;
          }
        } else if (state.circuitIdx === 0) {
          game.showBark('Primeiro trecho livre! Agora vem a ladeira principal de Pirajá!', 'piraja');
          state.transitionTimer = 1.25;
        } else {
          game.showBark('Fechou a rede de ponta a ponta! Zero extravasamento!', 'piraja');
          if (!state.overflowed) game.state.medals.fluxo = true;
          Audio.sfx.badge();
          state.done = true;
          state.transitionTimer = 1.35;
        }
      }
    }

    function rotateTile(idx, dir = 1) {
      if (state.transitionTimer > 0 || state.done) return;
      const tile = state.tiles[idx];
      if (!tile || tile.fixed) return;
      const step = dir < 0 ? -1 : 1;
      tile.rot = (tile.rot + (step < 0 ? 3 : 1)) % 4;
      tile.visualAngle += step * 90;
      state.clicksUsed += 1;
      state.cursor = idx;
      if (state.hintTileIdx === idx && isTileAligned(tile)) {
        state.hintTileIdx = -1;
      }
      Audio.sfx.pipeClick();
      computeFlow(true);
      renderGrid();
    }

    function renderGrid() {
      if (cellButtons.length !== state.tiles.length) {
        buildGrid();
      }
      state.tiles.forEach((tile, idx) => {
        const btn = cellButtons[idx];
        const svgEl = cellSvgs[idx];
        const badgeEl = cellBadges[idx];
        btn.classList.toggle('watered', !!tile.watered);
        btn.classList.toggle('fixed', !!tile.fixed);
        btn.classList.toggle('hydro-cleared', !!(tile.hydro && tile.cleared));
        btn.classList.toggle('cursor', idx === state.cursor);
        btn.classList.toggle('hint', idx === state.hintTileIdx);

        if (svgEl && !tile.fixed) {
          svgEl.style.transform = `rotate(${tile.visualAngle}deg)`;
        }

        if (badgeEl) {
          if (tile.shape === 'SRC') {
            badgeEl.className = 'pipe-badge src';
            badgeEl.textContent = '💧 ALTA';
          } else if (tile.shape === 'SINK') {
            badgeEl.className = 'pipe-badge sink';
            badgeEl.textContent = '✅ TRONCO';
          } else if (tile.hydro) {
            badgeEl.className = tile.watered ? 'pipe-badge hydro-ok' : 'pipe-badge hydro-wait';
            badgeEl.textContent = tile.watered ? '🔧 HYDRO ✓' : '⚠️ HYDRO';
          }
        }
      });
    }

    // Navegação opcional por teclado no PC (WASD / Setas + Espaço + Q/Z anti-horário)
    let keyCooldown = 0;
    function moveCursor(dx, dy) {
      const r = Math.floor(state.cursor / state.cols);
      const c = state.cursor % state.cols;
      const nr = Math.max(0, Math.min(state.rows - 1, r + dy));
      const nc = Math.max(0, Math.min(state.cols - 1, c + dx));
      state.cursor = nr * state.cols + nc;
      renderGrid();
      const active = document.activeElement;
      if (active && gridEl.contains(active) && cellButtons[state.cursor]) {
        cellButtons[state.cursor].focus({ preventScroll: true });
      }
    }

    overlayEl.classList.remove('hidden');
    loadCircuit(0);
    game.setActionLabel('🔄 GIRAR CANO');

    return {
      state,
      update(dt) {
        if (state.transitionTimer > 0) {
          state.transitionTimer -= dt;
          if (state.transitionTimer <= 0) {
            if (state.done) {
              overlayEl.classList.add('hidden');
              game.finishMinigame('piraja');
            } else {
              loadCircuit(state.circuitIdx + 1);
            }
          }
          return;
        }

        // Navegação via teclado/joystick opcional
        keyCooldown -= dt;
        const inp = game.getMoveVector();
        if (keyCooldown <= 0 && (Math.abs(inp.x) > 0.5 || Math.abs(inp.y) > 0.5)) {
          moveCursor(Math.abs(inp.x) > Math.abs(inp.y) ? Math.sign(inp.x) : 0, Math.abs(inp.y) >= Math.abs(inp.x) ? Math.sign(inp.y) : 0);
          keyCooldown = PACE.piraja.keyCooldown;
        }

        // Barra de pressão lateral (ritmo calibrado + alívio ao conectar trechos)
        state.pressure += dt * (isArcade ? PACE.piraja.pressureRateArcade : PACE.piraja.pressureRateStory);
        if (state.pressure >= 100) {
          state.pressure = 30;
          state.overflowed = true;
          if (isArcade) game.arcadeRun.registerErrorOrDamage();
          Audio.sfx.error();
          if (isArcade) {
            const misIdx = state.tiles.findIndex(t => !t.fixed && (t.clicksNeeded || 0) > 0 && !isTileAligned(t));
            state.hintTileIdx = misIdx;
          } else {
            const def = CIRCUITS[state.circuitIdx];
            const mis = def.solutionOrder.find(i => !isTileAligned(state.tiles[i]));
            state.hintTileIdx = mis !== undefined ? mis : -1;
          }
          game.showBark('Pressão subindo na ladeira! Olha o trecho piscando — gira esse cano!', 'piraja');
          renderGrid();
        }
        pressureBarEl.style.width = `${Math.min(100, state.pressure)}%`;
      },
      handleKey(key) {
        const lower = String(key || '').toLowerCase();
        if (lower === 'q' || lower === 'z') {
          rotateTile(state.cursor, -1);
        }
      },
      triggerAction() {
        rotateTile(state.cursor, 1);
      },
      cleanup() {
        overlayEl.classList.add('hidden');
        gridEl.innerHTML = '';
        cellButtons = [];
        cellSvgs = [];
        cellBadges = [];
      },
    };
  }

  // ==========================================================================
  // 3) FEDERAÇÃO — DESPACHO DUPLO: REDES & RAMAIS (ISE)
  // ==========================================================================
  function createFederacao(game) {
    const isArcade = !!game.arcadeRun;
    const ArcadeMod = window.OETR.Arcade;
    const WAVES = isArcade && ArcadeMod
      ? ArcadeMod.createArcadeFederacaoWaves()
      : [
          // Onda 1: Visual por cor (2 Redes na via + 2 Ramais na calçada)
          [
            { id: 'w1a', x: 240, y: 215, kind: 'rede',  blind: false, label: '🟠 PV na Via Principal', resolved: false },
            { id: 'w1b', x: 100, y: 128, kind: 'ramal', blind: false, label: '🔵 Ramal Casa 101',      resolved: false },
            { id: 'w1c', x: 560, y: 225, kind: 'rede',  blind: false, label: '🟠 Coletor na Avenida',  resolved: false },
            { id: 'w1d', x: 445, y: 128, kind: 'ramal', blind: false, label: '🔵 Ramal Casa 103',      resolved: false },
          ],
          // Onda 2: Leitura de Campo (sem cor indicativa!)
          [
            { id: 'w2a', x: 265, y: 128, kind: 'ramal', blind: true, label: 'Caixa de inspeção na calçada retornando!', resolved: false },
            { id: 'w2b', x: 460, y: 225, kind: 'rede',  blind: true, label: 'PV da avenida principal transbordando!',  resolved: false },
          ],
          // Onda 3: Caso Interligado (Rede + Ramal -> precisa acionar Rede e depois Ramal!)
          [
            { id: 'w3a', x: 625, y: 185, kind: 'both', step: 0, blind: false, label: '🟣 REDE + RAMAL INTERLIGADOS!', resolved: false },
          ],
        ];

    const totalQuota = WAVES.reduce((acc, w) => acc + w.length, 0);

    const state = {
      name: 'federacao',
      isArcade,
      totalQuota,
      resolvedTotal: 0,
      waveIdx: 0,
      calls: [],
      selectedCall: null,
      manualSelection: false,
      mistakes: 0,
      cooldown: 0,
      waveDelayTimer: 0,
      dispatches: [], // caminhões animados saindo da base até o chamado!
      iseLevel: 92,
      done: false,
      doneTimer: 0,
    };

    if (isArcade) {
      game.player.x = 400;
      game.player.y = 215;
    }

    const barEl = document.getElementById('federacao-controls');
    const btnRede = document.getElementById('btn-dispatch-rede');
    const btnRamal = document.getElementById('btn-dispatch-ramal');
    let waveTimer = null;

    function loadWave(idx) {
      if (waveTimer) {
        clearTimeout(waveTimer);
        waveTimer = null;
      }
      state.waveDelayTimer = 0;
      state.waveIdx = idx;
      state.calls = WAVES[idx].map(c => ({ ...c }));
      state.selectedCall = null;
      state.manualSelection = false;
      Audio.sfx.siren();
      if (idx === 0) {
        game.showBark(
          isArcade ? 'ARCADE: Despache os 8 chamados! Toque no chamado (ou [ESPAÇO]) + Rede [1] / Ramal [2]!' : 'Onda 1: Toque no chamado (ou chegue perto) e despache 🟠 Rede ou 🔵 Ramal!',
          'federacao'
        );
      } else if (idx === 1) {
        game.showBark('Onda 2: Leia o relato técnico do chamado para escolher a equipe certa!', 'federacao');
      } else {
        game.showBark('ATENÇÃO! Rede da rua travou o ramal da casa! Acione 🟠 Rede e depois 🔵 Ramal!', 'federacao');
      }
      pickBestCall();
    }

    function pickBestCall() {
      const open = state.calls.filter(c => !c.resolved);
      if (open.length === 0) {
        state.selectedCall = null;
        state.manualSelection = false;
        return null;
      }

      if (state.selectedCall && state.selectedCall.resolved) {
        state.selectedCall = null;
        state.manualSelection = false;
      }

      // Mantém chamado selecionado manualmente sem sobrescrever por proximidade
      if (state.manualSelection && state.selectedCall && !state.selectedCall.resolved) {
        return state.selectedCall;
      }

      // Seleção automática apenas por proximidade real do jogador (sem fallback cego)
      let nearest = null;
      let nd = 85;
      open.forEach(c => {
        const d = Math.hypot(game.player.x - c.x, game.player.y - c.y);
        if (d < nd) { nearest = c; nd = d; }
      });
      state.selectedCall = nearest;
      return state.selectedCall;
    }

    function dispatch(team) {
      if (state.done || state.cooldown > 0) return;
      const target = pickBestCall();
      if (!target) {
        Audio.sfx.error();
        game.showBark('Chegue perto de um chamado (ou toque nele / aperte ESPAÇO) antes de despachar!', 'federacao');
        return;
      }

      const expected = target.kind === 'both' ? (target.step === 0 ? 'rede' : 'ramal') : target.kind;

      if (team === expected) {
        Audio.sfx.success();
        // Lança viatura animada saindo da base operacional até o chamado
        const startX = team === 'rede' ? 88 : 232;
        state.dispatches.push({
          type: team,
          sx: startX, sy: 392,
          x: startX, y: 392,
          tx: target.x, ty: target.y,
          progress: 0,
          life: 0,
        });

        if (target.kind === 'both' && target.step === 0) {
          target.step = 1;
          game.addFloatingText(target.x, target.y - 26, '🟠 REDE ALIVIADA! AGORA 🔵 RAMAL!', '#fde047');
          game.showBark('Rede da via aliviada! Agora acione a 🔵 Equipe de Ramal!', 'federacao');
          return;
        }

        target.resolved = true;
        state.resolvedTotal++;
        state.selectedCall = null;
        state.manualSelection = false;
        state.iseLevel = Math.max(10, state.iseLevel - 11);
        game.spawnSparkles(target.x, target.y, team === 'rede' ? '#fb923c' : '#38bdf8', 16);

        if (isArcade) {
          const distToCall = Math.hypot(game.player.x - target.x, game.player.y - target.y);
          const nearBonus = distToCall <= 115 ? 15 : 0;
          if (Math.abs(target.x - game.player.x) >= Math.abs(target.y - game.player.y)) {
            game.player.dir = target.x >= game.player.x ? 'right' : 'left';
          } else {
            game.player.dir = target.y >= game.player.y ? 'down' : 'up';
          }
          const pts = game.arcadeRun.awardPoints(75 + nearBonus, { quotaDone: state.resolvedTotal });
          const mult = game.arcadeRun.getComboMultiplier();
          const label = nearBonus > 0 ? `✅ +${pts} PERTO! (${mult}x)` : `✅ +${pts} (${mult}x)`;
          game.addFloatingText(target.x, target.y - 24, label, '#4ade80');
        } else if (target.kind === 'both') {
          game.addFloatingText(target.x, target.y - 26, '✅ DUPLA PERFEITA!', '#4ade80');
          game.showBark('Dupla perfeita! Rede aliviada e ramal liberado!', 'federacao');
        } else if (team === 'rede') {
          game.addFloatingText(target.x, target.y - 24, '🟠 REDE RESOLVIDA!', '#4ade80');
          game.showBark('Equipe de Rede na rua! Coletor desobstruído!', 'federacao');
        } else {
          game.addFloatingText(target.x, target.y - 24, '🔵 RAMAL RESOLVIDO!', '#4ade80');
          game.showBark('Equipe de Ramal na calçada! Ligação predial normalizada!', 'ramalOp');
        }

        // Próximo chamado ou próxima onda
        if (state.calls.every(c => c.resolved)) {
          if (state.waveIdx < WAVES.length - 1) {
            if (isArcade) {
              state.waveDelayTimer = PACE.federacao.waveDelayArcadeSec;
            } else {
              if (waveTimer) clearTimeout(waveTimer);
              waveTimer = setTimeout(() => {
                waveTimer = null;
                if (!state.done) loadWave(state.waveIdx + 1);
              }, PACE.federacao.waveDelayStoryMs);
            }
          } else {
            state.iseLevel = 8;
            state.done = true;
            state.doneTimer = isArcade ? PACE.federacao.doneTimerArcade : 1.25;
            if (isArcade && game.arcadeRun.markStageQuotaCompleted) {
              game.arcadeRun.markStageQuotaCompleted();
            }
            if (!isArcade && state.mistakes === 0) game.state.medals.retrabalho = true;
            Audio.sfx.badge();
          }
        }
      } else {
        // Erro / Retrabalho
        state.mistakes++;
        state.cooldown = isArcade ? 0.6 : 1.0;
        if (isArcade) game.arcadeRun.registerErrorOrDamage();
        Audio.sfx.error();
        game.shake(5, 0.2);
        if (expected === 'ramal') {
          game.showBark('Opa, isso é ramal na calçada! Deu retrabalho — chama a 🔵 Equipe de Ramal!', 'federacao');
        } else {
          game.showBark('Eita, é rede na via principal! Troca pra 🟠 Equipe de Rede!', 'federacao');
        }
        game.addFloatingText(target.x, target.y - 24, isArcade ? '⚠ ERRO! COMBO -1' : '⚠ RETRABALHO (-1s)', '#f87171');
      }
    }

    const onRedeClick = (e) => { e.preventDefault(); dispatch('rede'); };
    const onRamalClick = (e) => { e.preventDefault(); dispatch('ramal'); };
    let unbindRede = null;
    let unbindRamal = null;
    if (game.bindTap) {
      unbindRede = game.bindTap(btnRede, onRedeClick);
      unbindRamal = game.bindTap(btnRamal, onRamalClick);
    } else {
      btnRede.addEventListener('pointerdown', onRedeClick);
      btnRamal.addEventListener('pointerdown', onRamalClick);
    }
    barEl.classList.remove('hidden');
    loadWave(0);
    game.setActionLabel('🎯 CHAMADO');

    return {
      state,
      dispatch,
      triggerAction() {
        if (state.done || state.cooldown > 0) return;
        const open = state.calls.filter(c => !c.resolved);
        if (open.length === 0) return;
        let nextCall = null;
        if (!state.selectedCall || state.selectedCall.resolved) {
          let bestDist = Infinity;
          open.forEach(c => {
            const d = Math.hypot(game.player.x - c.x, game.player.y - c.y);
            if (d < bestDist) { bestDist = d; nextCall = c; }
          });
        } else if (open.length > 1) {
          const curIdx = open.findIndex(c => c.id === state.selectedCall.id);
          nextCall = open[(curIdx + 1) % open.length];
        } else {
          nextCall = state.selectedCall;
        }
        if (nextCall) {
          state.selectedCall = nextCall;
          state.manualSelection = true;
          Audio.sfx.select();
          game.showBark(`Chamado: "${nextCall.label}" — Escolha 🟠 Rede [1] ou 🔵 Ramal [2]!`, 'federacao');
        }
      },
      update(dt) {
        if (state.done) {
          state.doneTimer -= dt;
          if (state.doneTimer <= 0) {
            game.finishMinigame('federacao');
          }
          return;
        }
        if (state.waveDelayTimer > 0) {
          state.waveDelayTimer -= dt;
          if (state.waveDelayTimer <= 0) {
            state.waveDelayTimer = 0;
            loadWave(state.waveIdx + 1);
          }
        }
        if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);
        game.movePlayer(dt, isArcade ? PACE.federacao.moveMultArcade : 1);
        pickBestCall();

        // Atualiza caminhões em deslocamento (Arcade usa progresso normalizado em ~0.53s)
        if (isArcade) {
          state.dispatches.forEach(d => {
            d.life = (d.life || 0) + dt;
            d.progress = Math.min(1, (d.progress || 0) + dt * PACE.federacao.truckSpeedArcade);
            d.x = d.sx + (d.tx - d.sx) * d.progress;
            d.y = d.sy + (d.ty - d.sy) * d.progress;
          });
          state.dispatches = state.dispatches.filter(d => d.progress < 1);
        } else {
          const blend = 1 - Math.exp(-8 * dt);
          state.dispatches.forEach(d => {
            d.life = (d.life || 0) + dt;
            d.x += (d.tx - d.x) * blend;
            d.y += (d.ty - d.y) * blend;
          });
          state.dispatches = state.dispatches.filter(d => Math.hypot(d.tx - d.x, d.ty - d.y) > 5 && d.life < 2.0);
        }
      },
      handleCanvasTap(cx, cy) {
        const hit = state.calls.find(c => !c.resolved && Math.hypot(cx - c.x, cy - c.y) < 42);
        if (hit) {
          state.selectedCall = hit;
          state.manualSelection = true;
          Audio.sfx.select();
          game.showBark(`Chamado: "${hit.label}" — Escolha 🟠 Rede [1] ou 🔵 Ramal [2]!`, 'federacao', 5);
          return true;
        }
        return false;
      },
      handleKey(key) {
        if (key === '1') dispatch('rede');
        if (key === '2') dispatch('ramal');
      },
      drawOverlay(ctx, t) {
        // Viaturas despachadas andando no mapa
        state.dispatches.forEach(d => {
          Sprites.drawTruck(ctx, d.x, d.y, d.type, t, d.tx >= d.x ? 1 : -1);
        });

        // Marcadores temáticos pixel-art das ocorrências ativas
        state.calls.forEach(c => {
          const isSel = !!(state.selectedCall && state.selectedCall.id === c.id);
          Sprites.drawDispatchMarker(ctx, c, isSel, t);
        });
      },
      drawScreenHUD(ctx, t, vpLayout, camera) {
        const isDesktopMode = !!(vpLayout && vpLayout.mode === 'desktop');
        const sel = state.selectedCall;
        const hasOpen = state.calls.some(c => !c.resolved);
        if (!isDesktopMode) {
          const rect = Viewport
            ? Viewport.getMinigameTopBarRect(vpLayout, 'federacao', isArcade)
            : { x: 140, y: 10, w: 520, h: 56 };
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.beginPath();
          ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
          ctx.fill();
          ctx.strokeStyle = sel && sel.kind === 'both' ? '#c084fc' : '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();

          const padX = 12;
          const iseBarW = Math.min(155, Math.max(66, Math.round(rect.w * 0.24)));
          const iseBarX = rect.x + rect.w - padX - iseBarW;
          const iseBarY = rect.y + 8;

          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = '#fde047';
          ctx.font = `bold ${rect.w < 380 ? '10' : '11'}px monospace`;
          const fedHeader = isArcade
            ? (rect.w < 380
              ? `CHAMADOS ${state.resolvedTotal}/${state.totalQuota} • O.${state.waveIdx + 1}/3 • ISE`
              : `CHAMADOS: ${state.resolvedTotal}/${state.totalQuota}  •  ONDA ${state.waveIdx + 1}/3  •  ISE`)
            : `ONDA ${state.waveIdx + 1}/3  •  INDICADOR ISE`;
          ctx.fillText(truncateCanvasText(ctx, fedHeader, iseBarX - (rect.x + padX) - 8), rect.x + padX, rect.y + 18);

          // Mini barra ISE à direita
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(iseBarX, iseBarY, iseBarW, 11);
          ctx.fillStyle = state.iseLevel <= 25 ? '#22c55e' : '#f97316';
          ctx.fillRect(iseBarX, iseBarY, Math.round(iseBarW * (state.iseLevel / 100)), 11);

          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${rect.w < 380 ? '11.5' : '13'}px "Segoe UI", system-ui, sans-serif`;
          const rawTxt = sel && !sel.resolved
            ? `📢 Chamado: "${sel.label}"`
            : (hasOpen ? '🔍 Toque no chamado, chegue perto ou [AÇÃO]!' : '✅ Onda concluída!');
          ctx.fillText(truncateCanvasText(ctx, rawTxt, rect.w - padX * 2), rect.x + padX, rect.y + rect.h - 10);
        }

        if (!state.done && hasOpen) {
          const hintTarget = (sel && !sel.resolved) ? sel : state.calls.find(c => !c.resolved);
          if (hintTarget) {
            drawOffscreenHint(
              ctx,
              vpLayout,
              camera,
              hintTarget.x,
              hintTarget.y,
              hintTarget.kind === 'both' ? '🟣 CHAMADO' : (hintTarget.kind === 'rede' ? '🟠 REDE' : '🔵 RAMAL'),
              '#7dd3fc'
            );
          }
        }
      },
      cleanup() {
        state.done = true;
        if (waveTimer) {
          clearTimeout(waveTimer);
          waveTimer = null;
        }
        barEl.classList.add('hidden');
        if (unbindRede) unbindRede();
        else btnRede.removeEventListener('pointerdown', onRedeClick);
        if (unbindRamal) unbindRamal();
        else btnRamal.removeEventListener('pointerdown', onRamalClick);
      },
    };
  }

  // ==========================================================================
  // 4) CABULA — LINHA EXPRESSA DA SS (IRE)
  // ==========================================================================
  function createCabula(game) {
    const isArcade = !!game.arcadeRun;
    const TARGETS = [
      { x: 618, y: 125 },
      { x: 618, y: 355 },
      { x: 345, y: 382 },
    ];
    const TERMINAL = { x: 112, y: 162 };
    const PROGRAMACAO = { x: 432, y: 148 };
    const ARCADE_GOAL = { x: 645, y: 345 };

    const obstacles = isArcade
      ? [
          { x: 245, y: 170, vx: 0, vy: PACE.cabula.obstacleSpeedsArcade[0],  minY: 98,  maxY: 268, spriteKind: 'obra', label: 'Obra' },
          { x: 372, y: 315, vx: 0, vy: -PACE.cabula.obstacleSpeedsArcade[1], minY: 185, maxY: 422, spriteKind: 'docs', label: 'Papelada' },
          { x: 530, y: 205, vx: 0, vy: PACE.cabula.obstacleSpeedsArcade[2],  minY: 98,  maxY: 318, spriteKind: 'rain', label: 'Chuva' },
          { x: 420, y: 248, vx: PACE.cabula.obstacleSpeedsArcade[3], vy: 0,  minX: 220, maxX: 620, spriteKind: 'obra', label: 'Desvio' },
        ]
      : [
          { x: 250, y: 235, vx: 0, vy: PACE.cabula.obstacleSpeedsStory[0],  minY: 130, maxY: 360, spriteKind: 'obra', label: 'Trânsito' },
          { x: 495, y: 245, vx: 0, vy: -PACE.cabula.obstacleSpeedsStory[1], minY: 120, maxY: 380, spriteKind: 'docs', label: 'Papelada' },
          { x: 365, y: 240, vx: PACE.cabula.obstacleSpeedsStory[2], vy: 0,  minX: 210, maxX: 540, spriteKind: 'rain', label: 'Chuva' },
        ];

    const coffees = isArcade
      ? [
          { x: 280, y: 332, collected: false },
          { x: 548, y: 188, collected: false },
        ]
      : [];

    const state = {
      name: 'cabula',
      isArcade,
      arcadeDirect: isArcade,
      ssIndex: 0,
      step: 0, // 0 = Terminal, 1 = Programação, 2 = Entrega SS
      timer: 0,
      targetLimit: PACE.cabula.storyTargetLimitSec,
      times: [],
      slowTimer: 0,
      hitCooldown: 0,
      invulnTimer: 0,
      flashTimer: 0,
      boostTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      coffees,
      target: isArcade ? ARCADE_GOAL : TARGETS[0],
      done: false,
      doneTimer: 0,
      allUnderMeta: true,
    };

    function spawnSS(idx) {
      state.ssIndex = idx;
      state.step = 0;
      state.timer = 0;
      state.target = TARGETS[idx];
      Audio.sfx.siren();
      game.showBark(`🚨 SS #0${idx + 1} gerada! O cronômetro do IRE já está rodando!`, 'cabula');
    }

    function advanceStep() {
      if (isArcade) {
        if (state.step === 0) {
          state.step = 1;
          Audio.sfx.select();
          const pts = game.arcadeRun.awardPoints(100, { quotaDone: 1 });
          game.spawnSparkles(TERMINAL.x, TERMINAL.y, '#38bdf8', 16);
          game.addFloatingText(TERMINAL.x, TERMINAL.y - 26, `📋 SS COLETADA! +${pts}`, '#38bdf8');
          game.showBark('SS coletada! Agora corra até 2. PROGRAMAÇÃO para carimbar!', 'cabula');
        } else if (state.step === 1) {
          state.step = 2;
          state.boostTimer = Math.max(state.boostTimer, 1.8);
          Audio.sfx.success();
          const pts = game.arcadeRun.awardPoints(150, { quotaDone: 2 });
          game.spawnSparkles(PROGRAMACAO.x, PROGRAMACAO.y, '#4ade80', 18);
          game.addFloatingText(PROGRAMACAO.x, PROGRAMACAO.y - 22, `⚡ CARIMBADA! +${pts} (+VELOCIDADE)`, '#4ade80');
          game.showBark('Despacho carimbado! Mini-boost ativo — entregue a SS no campo!', 'cabula');
        } else if (state.step === 2) {
          Audio.sfx.success();
          const pts = game.arcadeRun.awardPoints(250, { quotaDone: 3 });
          const mult = game.arcadeRun.getComboMultiplier();
          game.spawnSparkles(state.target.x, state.target.y, '#4ade80', 28);
          game.addFloatingText(state.target.x, state.target.y - 28, `🏁 SS ENTREGUE! +${pts} (${mult}x)`, '#4ade80');
          game.showBark('Corrida expressa de 3 pontos concluída no Cabula!', 'cabula');
          Audio.sfx.badge();
          if (game.arcadeRun.markStageQuotaCompleted) {
            game.arcadeRun.markStageQuotaCompleted();
          }
          state.done = true;
          state.doneTimer = 0.28;
        }
        return;
      }

      if (state.step === 0) {
        state.step = 1;
        Audio.sfx.select();
        game.addFloatingText(TERMINAL.x, TERMINAL.y - 26, '📋 SS COLETADA!', '#38bdf8');
        game.showBark('SS na mão! Corre pro ponto de programação!', 'cabula');
      } else if (state.step === 1) {
        state.step = 2;
        Audio.sfx.success();
        game.addFloatingText(PROGRAMACAO.x, PROGRAMACAO.y - 20, '⚡ DESPACHO CARIMBADO!', '#4ade80');
        game.showBark('Equipe liberada! Partiu campo fechar o extravasamento!', 'cabula');
      } else if (state.step === 2) {
        Audio.sfx.success();
        state.times.push(state.timer);
        game.spawnSparkles(state.target.x, state.target.y, '#4ade80', 22);
        if (state.timer <= state.targetLimit) {
          game.addFloatingText(state.target.x, state.target.y - 26, `⚡ SS #0${state.ssIndex + 1} NO PRAZO! (${state.timer.toFixed(1)}s)`, '#4ade80');
          game.showBark('⚡ SS fechada no prazo! A média do IRE caiu!', 'cabula');
        } else {
          state.allUnderMeta = false;
          game.addFloatingText(state.target.x, state.target.y - 26, `✅ SS #0${state.ssIndex + 1} FECHADA (${state.timer.toFixed(1)}s)`, '#fde047');
          game.showBark('Essa passou raspando! Vamos compensar na próxima SS!', 'cabula');
        }

        if (state.ssIndex < TARGETS.length - 1) {
          spawnSS(state.ssIndex + 1);
        } else {
          state.done = true;
          state.doneTimer = 1.25;
          if (state.allUnderMeta) game.state.medals.relampago = true;
          Audio.sfx.badge();
        }
      }
    }

    function currentObjective() {
      if (state.step === 0) return TERMINAL;
      if (state.step === 1) return PROGRAMACAO;
      return state.target;
    }

    if (isArcade) {
      game.player.x = 82;
      game.player.y = 305;
      game.player.dir = 'up';
      Audio.sfx.siren();
      game.showBark('ARCADE: 1. Terminal → 2. Programação → 3. Entrega SS! Use ⚡ DASH [ESPAÇO]!', 'cabula');
      game.setActionLabel('⚡ DASH!');
    } else {
      spawnSS(0);
      game.setActionLabel('⚡ EXECUTAR');
    }

    return {
      state,
      update(dt) {
        if (state.done) {
          state.doneTimer -= dt;
          if (state.doneTimer <= 0) game.finishMinigame('cabula');
          return;
        }
        state.timer += dt;
        if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
        if (state.hitCooldown > 0) state.hitCooldown = Math.max(0, state.hitCooldown - dt);
        if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);
        if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
        if (state.dashTimer > 0) {
          state.dashTimer = Math.max(0, state.dashTimer - dt);
          if (Math.random() < 0.6) game.spawnFootDust(game.player.x, game.player.y, game.player.dir);
        }
        if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);

        if (isArcade) {
          game.setActionLabel(state.dashCooldown > 0 ? `⚡ ${state.dashCooldown.toFixed(1)}s` : '⚡ DASH!');
        }

        // Velocidade combina base + café/carimbo + dash - slow
        let speedMult = isArcade ? PACE.cabula.moveMultArcade : PACE.cabula.moveMultStory;
        if (state.boostTimer > 0) speedMult *= PACE.cabula.boostMult;
        if (state.dashTimer > 0) speedMult *= PACE.cabula.dashMult;
        if (state.slowTimer > 0) speedMult = 0.52;
        game.movePlayer(dt, speedMult);

        // Coleta de Café Expresso (boost + bônus finito)
        coffees.forEach(cf => {
          if (!cf.collected && Math.hypot(game.player.x - cf.x, game.player.y - cf.y) < 34) {
            cf.collected = true;
            state.boostTimer = 2.4;
            Audio.sfx.coffee();
            const pts = game.arcadeRun.awardPoints(50, { stepCombo: false });
            game.spawnSparkles(cf.x, cf.y, '#fde047', 16);
            game.addFloatingText(cf.x, cf.y - 22, `☕ CAFÉ! +${pts} (+VEL)`, '#fde047');
          }
        });

        // Atualiza obstáculos com penalidade real (sem invuln longa)
        obstacles.forEach(ob => {
          ob.x += ob.vx * dt;
          ob.y += ob.vy * dt;
          if (ob.minY !== undefined && (ob.y < ob.minY || ob.y > ob.maxY)) ob.vy *= -1;
          if (ob.minX !== undefined && (ob.x < ob.minX || ob.x > ob.maxX)) ob.vx *= -1;

          if (state.hitCooldown <= 0 && Math.hypot(game.player.x - ob.x, game.player.y - ob.y) < 27) {
            state.slowTimer = isArcade ? 0.65 : 0.85;
            state.hitCooldown = isArcade ? 0.35 : 0.85;
            if (isArcade) {
              state.flashTimer = 0.25;
              state.dashTimer = 0;
              // Micro-knockback para fora do obstáculo
              const dx = game.player.x - ob.x;
              const dy = game.player.y - ob.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = Math.max(36, Math.min(764, game.player.x + (dx / len) * 22));
              const ny = Math.max(98, Math.min(422, game.player.y + (dy / len) * 22));
              game.player.x = nx;
              game.player.y = ny;
              if (game.clearWalkTarget) game.clearWalkTarget();
              game.arcadeRun.registerErrorOrDamage();
              game.shake(6, 0.22);
              game.spawnSparkles(ob.x, ob.y, '#ef4444', 14);
              game.addFloatingText(ob.x, ob.y - 22, `💥 ${ob.label}! -1 COMBO`, '#f87171');
            } else {
              game.addFloatingText(ob.x, ob.y - 20, `${ob.icon} ${ob.label}!`, '#fb923c');
            }
            Audio.sfx.hit();
            game.showBark('Segura esse imprevisto! Desvia e segue!', 'cabula');
          }
        });

        // Coleta/aciona automaticamente ao encostar no objetivo atual!
        const obj = currentObjective();
        if (Math.hypot(game.player.x - obj.x, game.player.y - obj.y) < 48) {
          advanceStep();
        }
      },
      triggerAction() {
        if (state.done) return;
        if (isArcade) {
          if (state.dashCooldown <= 0) {
            state.dashTimer = 0.45;
            state.dashCooldown = 2.2;
            Audio.sfx.select();
            game.spawnSparkles(game.player.x, game.player.y, '#38bdf8', 12);
            game.addFloatingText(game.player.x, game.player.y - 24, '⚡ DASH!', '#38bdf8');
          }
          return;
        }
        const obj = currentObjective();
        if (Math.hypot(game.player.x - obj.x, game.player.y - obj.y) < 88) {
          advanceStep();
        }
      },
      drawOverlay(ctx, t) {
        // Pickups pixel-art de Café Expresso fumegante (Arcade)
        coffees.forEach(cf => {
          if (!cf.collected) {
            Sprites.drawPickup(ctx, 'coffee', cf.x, cf.y, t);
          }
        });

        // Obstáculos pixel-art desenhados em Canvas (cavalete/cone, papelada, poça de chuva)
        obstacles.forEach(ob => {
          Sprites.drawObstacle(ctx, ob.spriteKind || 'obra', ob.x, ob.y, t, { arcadeRing: isArcade });
        });

        // Linha guia + Seta guia flutuando sobre o objetivo atual
        if (!state.done) {
          const obj = currentObjective();
          if (isArcade) {
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([8, 8]);
            ctx.lineDashOffset = -t * 45;
            ctx.beginPath();
            ctx.moveTo(game.player.x, game.player.y - 10);
            ctx.lineTo(obj.x, obj.y);
            ctx.stroke();
            ctx.restore();
          }
          const b = Math.sin(t * 10) * 5;
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('▼', obj.x, obj.y - 36 + b);
        }
      },
      drawScreenHUD(ctx, t, vpLayout, camera) {
        // Flash visual de impacto cobrindo todo o viewport ativo
        if (state.flashTimer > 0) {
          ctx.fillStyle = `rgba(239, 68, 68, ${state.flashTimer * 1.1})`;
          ctx.fillRect(0, 0, vpLayout ? vpLayout.screenW : 800, vpLayout ? vpLayout.screenH : 450);
        }

        const isDesktopMode = !!(vpLayout && vpLayout.mode === 'desktop');
        if (!isDesktopMode) {
          const rect = Viewport
            ? Viewport.getMinigameTopBarRect(vpLayout, 'cabula', isArcade)
            : { x: 175, y: 10, w: 450, h: 50 };
          const isDanger = !isArcade && state.timer > state.targetLimit * 0.78;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.beginPath();
          ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
          ctx.fill();
          ctx.strokeStyle = isDanger ? '#ef4444' : '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          const stepNames = ['1. PEGAR NO TERMINAL', '2. CARIMBAR PROGRAMAÇÃO', '3. ENTREGAR SS EM CAMPO'];
          const padX = 14;
          const barX = rect.x + Math.min(173, Math.round(rect.w * 0.36));
          const barW = rect.x + rect.w - padX - barX;
          const barY = rect.y + rect.h - 17;
          if (isArcade) {
            ctx.fillStyle = '#fde047';
            ctx.font = `bold ${rect.w < 380 ? '10' : '11'}px monospace`;
            ctx.fillText(
              truncateCanvasText(ctx, `CABULA ARCADE • PASSO ${state.step + 1}/3: ${stepNames[state.step]}`, rect.w - padX * 2),
              rect.x + padX,
              rect.y + 17
            );
            ctx.fillStyle = '#4ade80';
            ctx.font = `bold ${rect.w < 380 ? '12.5' : '14'}px monospace`;
            ctx.fillText(`🏁 ROTA: ${state.step}/3`, rect.x + padX, rect.y + rect.h - 6);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(barX, barY, barW, 12);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(barX, barY, Math.round(barW * (state.step / 3)), 12);
          } else {
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(
              truncateCanvasText(ctx, `SS #0${state.ssIndex + 1}/3 • ${stepNames[state.step]}`, rect.w - padX * 2),
              rect.x + padX,
              rect.y + 17
            );

            ctx.fillStyle = isDanger ? '#f87171' : '#4ade80';
            ctx.font = `bold ${rect.w < 380 ? '13.5' : '16'}px monospace`;
            ctx.fillText(`⏱️ IRE: ${state.timer.toFixed(1)}s`, rect.x + padX, rect.y + rect.h - 6);

            const ratio = Math.min(1, state.timer / state.targetLimit);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(barX, barY, barW, 12);
            ctx.fillStyle = ratio < 0.72 ? '#22c55e' : (ratio < 1 ? '#facc15' : '#ef4444');
            ctx.fillRect(barX, barY, Math.round(barW * ratio), 12);
          }
        }

        if (!state.done) {
          const obj = currentObjective();
          const objLabel = state.step === 0 ? 'TERMINAL' : (state.step === 1 ? 'PROGRAMAÇÃO' : 'ENTREGA SS');
          drawOffscreenHint(ctx, vpLayout, camera, obj.x, obj.y, objLabel, '#facc15');
        }
      },
    };
  }

  // ==========================================================================
  // 5) BOSS FINAL — "A CHUVA DE AJUSTES DO ASSESSOR"
  // ==========================================================================
  function createBoss(game) {
    const isArcade = !!game.arcadeRun;
    const AJUSTES_TEXTS = [
      'Ajustar tabela!',
      'Mudar o gráfico!',
      'Faltou uma vírgula!',
      'Revisar o anexo!',
      'Detalhar a meta!',
      'Padronizar fonte!',
    ];
    const ASSESSOR_BARKS = [
      'Cadê a memória de cálculo dessa tabela?!',
      'Dá uma ajustadinha nesse parágrafo!',
      'Só mais uma revisãozinha rápida!',
    ];
    const SHIELD_BARKS = [
      '✅ Isso já está comprovado na Lavagem da Bolandeira!',
      '✅ Tá validado no IVRE de Pirajá!',
      '✅ Confira o ISE da Federação!',
      '✅ O IRE do Cabula responde por si!',
    ];

    const state = {
      name: 'boss',
      isArcade,
      reflectPool: 600, // Pool finito de pontos para reflexões no Boss (sem farm infinito!)
      protocolsDone: 0,
      protocolsRequired: isArcade ? 3 : 1,
      stampCooldown: 0,
      telegraphTimer: 0,
      projectiles: [],
      spawnTimer: 0.7,
      barkTimer: 4.5,
      shieldCooldown: 0,
      shieldWave: null, // { x, y, r, maxR }
      stampWave: null, // { x, y, r, maxR }
      stunTimer: 0,
      invulnTimer: 0,
      hitsTaken: 0,
      shieldIndex: 0,
      delivered: false,
      deliverTimer: 0,
      stampScale: 3,
      assessorY: 242,
      assessorDir: 1,
      assessorOffsetX: 0,
      assessorKnockTimer: 0,
      assessorKnockDuration: 0.35,
      assessorKnockPeak: 0,
    };

    // Posiciona Gerente à esquerda do salão
    game.player.x = 74;
    game.player.y = 246;
    game.player.dir = 'right';
    game.setActionLabel('🛡️ ESCUDO');
    game.showBark(
      isArcade
        ? 'ARCADE: Use 🛡️ ESCUDO (pré-valida) e carimbe 3/3 na mesa do Assessor!'
        : 'Desvie dos Ajustes ou use 🛡️ ESCUDO (Espaço) até chegar à mesa do Assessor!',
      'gerente'
    );

    function fireAjuste() {
      Audio.sfx.paper();
      const label = AJUSTES_TEXTS[Math.floor(Math.random() * AJUSTES_TEXTS.length)];
      // Mira com leve variação na direção vertical da Gerente
      const targetY = Math.max(120, Math.min(370, game.player.y + (Math.random() * 140 - 70)));
      const dx = game.player.x - 630;
      const dy = targetY - state.assessorY;
      const baseAngle = Math.atan2(dy, dx);
      const speed = PACE.boss.projectileMinSpeed + Math.random() * (PACE.boss.projectileMaxSpeed - PACE.boss.projectileMinSpeed);
      const angles = (isArcade && game.player.x >= 450) ? [baseAngle - 0.22, baseAngle + 0.22] : [baseAngle];
      angles.forEach((ang, idx) => {
        state.projectiles.push({
          x: 625,
          y: state.assessorY + (idx === 1 ? 10 : 0),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          label: idx === 1 ? AJUSTES_TEXTS[(Math.floor(Math.random() * AJUSTES_TEXTS.length))] : label,
          rot: 0,
          reflected: false,
        });
      });
    }

    function canDeliver() {
      return game.player.x >= 578 && Math.abs(game.player.y - 242) < 92;
    }

    function applyAssessorKnockback(peak, duration) {
      state.assessorKnockPeak = peak;
      state.assessorKnockDuration = duration;
      state.assessorKnockTimer = duration;
      state.assessorOffsetX = peak;
    }

    function updateAssessorKnockback(dt) {
      if (state.assessorKnockTimer > 0) {
        state.assessorKnockTimer = Math.max(0, state.assessorKnockTimer - dt);
        const ratio = state.assessorKnockDuration > 0
          ? (state.assessorKnockTimer / state.assessorKnockDuration)
          : 0;
        state.assessorOffsetX = state.assessorKnockPeak * ratio * ratio;
      } else {
        state.assessorOffsetX = 0;
      }
    }

    function applyStampWave() {
      if (!state.stampWave) return;
      const effectiveR = Math.min(state.stampWave.r, state.stampWave.maxR);
      state.projectiles.forEach(p => {
        if (!p.dead && !p.reflected && Math.hypot(p.x - state.stampWave.x, p.y - state.stampWave.y) <= effectiveR) {
          p.dead = true;
          game.spawnSparkles(p.x, p.y, '#7dd3fc', 6);
        }
      });
      state.projectiles = state.projectiles.filter(p => !p.dead);
    }

    function triggerAction() {
      if (state.delivered) return;

      // Se chegou à mesa do Assessor -> PROTOCOLA A NOTA TÉCNICA (3/3 no Arcade!)
      if (canDeliver()) {
        if (isArcade) {
          if (state.stampCooldown > 0) return;
          state.protocolsDone = Math.min(state.protocolsRequired, state.protocolsDone + 1);
          state.stampCooldown = 0.28;

          if (state.protocolsDone < state.protocolsRequired) {
            applyAssessorKnockback(20, 0.35);
            state.stampWave = { x: 640, y: 242, r: 44, maxR: 112 };
            applyStampWave();
            if (game.player.x > 584) {
              game.player.x = Math.max(584, game.player.x - 12);
            }
            state.invulnTimer = Math.max(state.invulnTimer, 0.40);
            Audio.sfx.select();
            game.shake(5, 0.14);
            game.spawnSparkles(640, 240, '#7dd3fc', 14);
            const labels = ['📋 TABELA OK (1/3)', '📎 ANEXOS OK (2/3)'];
            game.addFloatingText(610, 195, labels[state.protocolsDone - 1] || '✅ CARIMBADO!', '#7dd3fc');
            game.showBark(`Falta pouco! Carimbo ${state.protocolsDone}/3 na mesa!`, 'gerente');
            game.setActionLabel(`📜 CARIMBAR (${state.protocolsDone}/3)`);
            return;
          }
          // 3/3 completo: congela relógio e anima carimbo final de 0.75s!
          if (game.arcadeRun.markStageQuotaCompleted) {
            game.arcadeRun.markStageQuotaCompleted();
          }
          game.arcadeRun.awardPoints(400, { quotaDone: 1 });
        }

        applyAssessorKnockback(45, 0.55);
        state.stampWave = null;
        state.delivered = true;
        state.deliverTimer = isArcade ? 0.75 : 2.0;
        state.projectiles = [];
        Audio.sfx.stamp();
        game.shake(12, 0.45);
        if (!isArcade && state.hitsTaken === 0) game.state.medals.imune = true;
        game.spawnSparkles(640, 240, '#facc15', 36);
        game.setActionLabel('');
        return;
      }

      // Dispara Escudo dos 4 Indicadores
      if (state.shieldCooldown <= 0) {
        state.shieldCooldown = isArcade ? 2.1 : 2.6;
        state.shieldWave = { x: game.player.x, y: game.player.y - 12, r: 16, maxR: 112 };
        Audio.sfx.shield();
        const bark = SHIELD_BARKS[state.shieldIndex++ % SHIELD_BARKS.length];
        game.showBark(bark, 'gerente');
      }
    }

    return {
      state,
      triggerAction,
      handleCanvasTap(cx, cy) {
        if (state.delivered) return false;
        if (canDeliver()) {
          const onBanner = cx >= 530 && cx <= 710 && cy >= 122 && cy <= 172;
          const onDesk = cx >= 585 && cx <= 775 && cy >= 165 && cy <= 325;
          if (onBanner || onDesk) {
            triggerAction();
            return true;
          }
        }
        return false;
      },
      update(dt) {
        if (state.delivered) {
          state.stampScale = Math.max(1, state.stampScale - dt * 6);
          updateAssessorKnockback(dt);
          state.deliverTimer -= dt;
          if (state.deliverTimer <= 0) game.finishMinigame('boss');
          return;
        }

        // Assessor desliza atrás da mesa lançando ajustes e retorna do knockback horizontal
        state.assessorY += state.assessorDir * PACE.boss.assessorPatrolSpeed * dt;
        if (state.assessorY < 185) { state.assessorY = 185; state.assessorDir = 1; }
        if (state.assessorY > 300) { state.assessorY = 300; state.assessorDir = -1; }
        updateAssessorKnockback(dt);

        if (state.shieldCooldown > 0) state.shieldCooldown = Math.max(0, state.shieldCooldown - dt);
        if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
        if (state.stampCooldown > 0) state.stampCooldown = Math.max(0, state.stampCooldown - dt);

        // Atualiza onda de choque da carimbada na mesa (dissipa ajustes próximos sem pontuar nem pré-validar)
        if (state.stampWave) {
          state.stampWave.r += dt * 480;
          applyStampWave();
          if (state.stampWave.r >= state.stampWave.maxR) state.stampWave = null;
        }

        // Atualiza onda do escudo dos indicadores (rebate ajustes e pré-valida até 2/3 no Arcade!)
        if (state.shieldWave) {
          state.shieldWave.r += dt * 320;
          state.projectiles.forEach(p => {
            if (!p.reflected && Math.hypot(p.x - state.shieldWave.x, p.y - state.shieldWave.y) < state.shieldWave.r + 18) {
              p.reflected = true;
              p.vx = Math.max(220, Math.abs(p.vx) * 1.45);
              p.label = '✅ Comprovado!';
              Audio.sfx.success();
              if (isArcade) {
                if (state.protocolsDone < 2) {
                  state.protocolsDone = Math.min(2, state.protocolsDone + 1);
                }
                const base = Math.min(100, state.reflectPool);
                state.reflectPool -= base;
                if (base > 0) {
                  const pts = game.arcadeRun.awardPoints(base);
                  game.addFloatingText(p.x, p.y - 14, `✅ +${pts}`, '#4ade80');
                } else {
                  game.addFloatingText(p.x, p.y - 14, '✅ BLOQUEADO!', '#94a3b8');
                }
              } else {
                game.addFloatingText(p.x, p.y - 14, '✅ VALIDADO!', '#4ade80');
              }
            }
          });
          if (state.shieldWave.r >= state.shieldWave.maxR) state.shieldWave = null;
        }

        // Movimento da Gerente (com pequeno recuo se atingida por um Ajuste)
        if (state.stunTimer > 0) {
          state.stunTimer = Math.max(0, state.stunTimer - dt);
          game.player.x = Math.max(54, game.player.x - 55 * dt);
        } else {
          game.movePlayer(dt, 1.05);
          // Mantém dentro da sala antes da mesa
          game.player.x = Math.max(46, Math.min(622, game.player.x));
          game.player.y = Math.max(115, Math.min(395, game.player.y));
        }

        // Atualiza label contextual do botão de ação
        if (canDeliver()) {
          game.setActionLabel(isArcade ? `📜 CARIMBAR (${state.protocolsDone}/3)` : '📜 ENTREGAR!');
        } else if (state.shieldCooldown > 0) {
          game.setActionLabel(`🛡️ ${state.shieldCooldown.toFixed(1)}s`);
        } else {
          game.setActionLabel('🛡️ ESCUDO');
        }

        // Telegrafia visual de 0.40s antes de disparar Ajustes
        if (state.telegraphTimer > 0) {
          state.telegraphTimer -= dt;
          if (state.telegraphTimer <= 0) {
            state.telegraphTimer = 0;
            fireAjuste();
            state.spawnTimer = (isArcade && game.player.x >= 450) ? PACE.boss.cadenceArcadeDouble : PACE.boss.cadenceArcadeNormal;
          }
        } else {
          state.spawnTimer -= dt;
          if (state.spawnTimer <= 0) {
            if (isArcade) {
              state.telegraphTimer = PACE.boss.telegraphSec;
            } else {
              fireAjuste();
              state.spawnTimer = PACE.boss.cadenceStory;
            }
          }
        }

        // Falas bem-humoradas do Assessor
        state.barkTimer -= dt;
        if (state.barkTimer <= 0) {
          const msg = ASSESSOR_BARKS[Math.floor(Math.random() * ASSESSOR_BARKS.length)];
          game.showBark(msg, 'assessor');
          state.barkTimer = 5.5;
        }

        // Move projéteis e testa colisão com hitbox retangular compatível com o papel (104x30px)
        const mLeft = game.player.x - 10;
        const mRight = game.player.x + 10;
        const mTop = game.player.y - 32;
        const mBot = game.player.y - 2;

        state.projectiles.forEach(p => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += dt * 4;

          if (!p.reflected && state.stunTimer <= 0 && state.invulnTimer <= 0) {
            const pLeft = p.x - 52;
            const pRight = p.x + 52;
            const pTop = p.y - 16;
            const pBot = p.y + 14;
            if (mRight >= pLeft && mLeft <= pRight && mBot >= pTop && mTop <= pBot) {
              p.dead = true;
              state.hitsTaken++;
              state.stunTimer = isArcade ? 0.8 : 1.05;
              state.invulnTimer = isArcade ? 1.65 : 1.85; // i-frames pós-stun
              if (game.clearWalkTarget) game.clearWalkTarget();
              Audio.sfx.hit();
              game.shake(6, 0.22);
              if (isArcade) {
                const dmgRes = game.arcadeRun.registerErrorOrDamage({ loseLife: true });
                game.addFloatingText(game.player.x, game.player.y - 34, '💔 -1 VIDA!', '#f87171');
                game.showBark(`Ajuste atingiu! Restam ${game.arcadeRun.state.lives} vidas!`, 'gerente');
                if (dmgRes.gameOver) return;
              } else {
                const msgs = ['Eita! Voltando pra fazer mais um ajuste...', 'Calma que eu já corrijo essa vírgula!'];
                game.showBark(msgs[state.hitsTaken % msgs.length], 'gerente');
                game.addFloatingText(game.player.x, game.player.y - 34, '📝 Voltando pra ajustar...', '#fca5a5');
              }
            }
          }
        });
        state.projectiles = state.projectiles.filter(p => !p.dead && p.x > -80 && p.x < 880 && p.y > 60 && p.y < 460);
      },
      drawOverlay(ctx, t) {
        // Assessor em modo Boss atrás da mesa (ciclo suave de 6 quadros!)
        Sprites.drawCharacter(ctx, 738 + state.assessorOffsetX, state.assessorY, 'assessor', {
          dir: 'left',
          frame: state.delivered ? 0 : (1 + (Math.floor(t * PACE.boss.assessorWalkFps) % 6)),
          bossAura: !state.delivered,
          time: t,
          tag: 'ASSESSOR',
          tagColor: '#fca5a5',
        });

        // Onda de choque protetora da carimbada na mesa
        if (state.stampWave) {
          const w = state.stampWave;
          const progress = Math.min(1, w.r / w.maxR);
          const alpha = Math.max(0.15, 1 - progress * 0.75);
          ctx.save();
          const aura = ctx.createRadialGradient(w.x, w.y, Math.max(4, w.r * 0.3), w.x, w.y, w.r + 6);
          aura.addColorStop(0, `rgba(56, 189, 248, ${0.06 * alpha})`);
          aura.addColorStop(0.75, `rgba(125, 211, 252, ${0.28 * alpha})`);
          aura.addColorStop(1, 'rgba(125, 211, 252, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 6, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(224, 242, 254, ${alpha * 0.85})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(w.x, w.y, Math.max(4, w.r - 7), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Onda do Escudo dos 4 Indicadores com aura e anel duplo rotativo
        if (state.shieldWave) {
          const w = state.shieldWave;
          ctx.save();
          const aura = ctx.createRadialGradient(w.x, w.y, Math.max(4, w.r * 0.35), w.x, w.y, w.r + 6);
          aura.addColorStop(0, 'rgba(34, 197, 94, 0.05)');
          aura.addColorStop(0.75, 'rgba(250, 204, 21, 0.22)');
          aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 6, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -t * 60;
          ctx.beginPath();
          ctx.arc(w.x, w.y, Math.max(4, w.r - 6), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Projéteis voadores detalhados ("Ajustes" estilo ofício carimbado com sombra)
        state.projectiles.forEach(p => {
          Sprites.drawPaperProjectile(ctx, p, t);
        });

        // Telegrafia visual antes do arremesso do Assessor
        if (state.telegraphTimer > 0 && !state.delivered) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 28);
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.65 + pulse * 0.35})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(625, state.assessorY, 16 + (1 - state.telegraphTimer / 0.32) * 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚠️', 625, state.assessorY);
          ctx.restore();
        }

        // Prompt brilhante quando alcança a mesa
        if (canDeliver() && !state.delivered) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 12);
          ctx.fillStyle = `rgba(22, 163, 74, ${0.85 + pulse * 0.15})`;
          ctx.beginPath();
          ctx.roundRect(530, 130, 182, 34, 8);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            isArcade ? `📜 CARIMBAR (${state.protocolsDone}/3)` : '📜 TOQUE ENTREGAR!',
            621,
            151
          );
        }
      },
      drawScreenHUD(ctx, t, vpLayout, camera) {
        const isDesktopMode = !!(vpLayout && vpLayout.mode === 'desktop');
        if (!isDesktopMode) {
          const rect = Viewport
            ? Viewport.getMinigameTopBarRect(vpLayout, 'boss', isArcade)
            : { x: 160, y: 10, w: 480, h: 44 };
          const prog = Math.max(0, Math.min(1, (game.player.x - 60) / (580 - 60)));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.beginPath();
          ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.stroke();

          const padX = 14;
          ctx.fillStyle = '#fde047';
          ctx.font = `bold ${rect.w < 380 ? '10' : '11'}px monospace`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          const bossTitle = isArcade
            ? `📜 BOSS: PROTOCOLO ${state.protocolsDone}/3 NA MESA (🛡️ ESCUDO PRÉ-VALIDA!)`
            : '📜 BOSS FINAL: CHEGUE À MESA E PROTOCOLE A NOTA TÉCNICA!';
          ctx.fillText(truncateCanvasText(ctx, bossTitle, rect.w - padX * 2), rect.x + padX, rect.y + 17);

          const barW = rect.w - padX * 2;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(rect.x + padX, rect.y + rect.h - 17, barW, 11);
          ctx.fillStyle = canDeliver() ? '#22c55e' : '#eab308';
          ctx.fillRect(rect.x + padX, rect.y + rect.h - 17, Math.round(barW * prog), 11);
        }

        if (!state.delivered && !canDeliver()) {
          drawOffscreenHint(ctx, vpLayout, camera, 640, 242, 'MESA DO ASSESSOR', '#fde047');
        }

        // Carimbo épico na entrega da Nota Técnica (em coordenadas de tela!)
        if (state.delivered) {
          const sw = vpLayout ? vpLayout.screenW : 800;
          const sh = vpLayout ? vpLayout.screenH : 450;
          const fitScale = Math.min(1, (sw - 24) / 428);
          ctx.save();
          ctx.translate(sw / 2, sh / 2);
          ctx.scale(state.stampScale * fitScale, state.stampScale * fitScale);
          ctx.rotate(-0.08);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.roundRect(-210, -48, 420, 96, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 24px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('📜 NOTA TÉCNICA ENTREGUE!', 0, -8);
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 13px monospace';
          ctx.fillText('PROTOCOLADA E VALIDADA — OETR EMBASA ✅', 0, 22);
          ctx.restore();
        }
      },
    };
  }

  return {
    PACE,
    createBolandeira,
    createPiraja,
    createFederacao,
    createCabula,
    createBoss,
  };
});
