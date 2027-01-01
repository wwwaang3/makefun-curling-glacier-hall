import { AI_PROFILES, MATCH, WEIGHT_PRESETS, weightToSpeed } from './config.js';
import { DRILLS } from './drills.js';

const HAMMER_SVG = `<svg viewBox="0 0 24 24" class="hammer-icon" aria-hidden="true"><path fill="currentColor" d="M14.7 3.3a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-2.4 2.4-1.4-1.4-7.8 7.8a1.5 1.5 0 0 1-2.1 0l-1.1-1.1a1.5 1.5 0 0 1 0-2.1l7.8-7.8-1.4-1.4 2.4-2.4z"/></svg>`;

export class BroadcastHUD {
  constructor(cb) {
    this.cb = cb;
    this.drawerOpen = false;
    this.els = {
      board: document.getElementById('scoreboard'),
      endBadge: document.getElementById('end-badge'),
      turnBadge: document.getElementById('turn-badge'),
      telemetry: document.getElementById('telemetry-pill'),
      fgzBadge: document.getElementById('fgz-badge'),
      toast: document.getElementById('toast-banner'),
      modesBtn: document.getElementById('modes-btn'),
      drawer: document.getElementById('modes-drawer'),
      endLenRow: document.getElementById('end-len-row'),
      oppRow: document.getElementById('opp-mode-row'),
      aiRow: document.getElementById('ai-profile-row'),
      drillRow: document.getElementById('drill-row'),
      repebbleBtn: document.getElementById('repebble-btn'),
      banner: document.getElementById('end-banner'),
      bannerTitle: document.getElementById('end-banner-title'),
      bannerSub: document.getElementById('end-banner-sub'),
      bannerList: document.getElementById('end-banner-list'),
      bannerBtn: document.getElementById('end-banner-btn'),
      weightBar: document.getElementById('weight-range'),
      weightVal: document.getElementById('weight-value'),
      aimVal: document.getElementById('aim-value'),
      spinInBtn: document.getElementById('spin-in'),
      spinOutBtn: document.getElementById('spin-out'),
      deliverBtn: document.getElementById('deliver-btn'),
      sweepBtn: document.getElementById('sweep-btn'),
      presetRow: document.getElementById('weight-presets'),
      camRow: document.getElementById('camera-row'),
      muteBtn: document.getElementById('mute-btn'),
      controlDock: document.getElementById('control-dock'),
    };
    this.buildDrawer();
    this.bindEvents();
  }

  buildDrawer() {
    this.els.aiRow.innerHTML = AI_PROFILES.map((p) => `<button type="button" class="mini-btn" data-ai="${p.id}">${p.label}</button>`).join('');
    this.els.drillRow.innerHTML = DRILLS.map((d) => `<button type="button" class="mini-btn" data-drill="${d.id}">${d.name}</button>`).join('');
  }

  bindEvents() {
    this.els.weightBar.addEventListener('input', () => this.cb.onWeightChange?.(Number(this.els.weightBar.value)));
    this.els.spinInBtn.addEventListener('click', () => this.cb.onSetTurn?.(1));
    this.els.spinOutBtn.addEventListener('click', () => this.cb.onSetTurn?.(-1));
    this.els.deliverBtn.addEventListener('click', () => this.cb.onDeliver?.());
    this.els.bannerBtn.addEventListener('click', () => this.cb.onNextEnd?.());
    this.els.muteBtn.addEventListener('click', () => this.cb.onToggleMute?.());
    this.els.modesBtn.addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      this.els.drawer.classList.toggle('hidden', !this.drawerOpen);
      this.els.modesBtn.classList.toggle('active', this.drawerOpen);
    });
    this.els.repebbleBtn.addEventListener('click', () => {
      this.drawerOpen = false;
      this.els.drawer.classList.add('hidden');
      this.els.modesBtn.classList.remove('active');
      this.cb.onStartMatch?.();
    });
    this.els.sweepBtn.addEventListener('pointerdown', () => this.cb.onSweepButton?.(true));
    window.addEventListener('pointerup', () => this.cb.onSweepButton?.(false));

    this.els.presetRow.innerHTML = '';
    for (const p of WEIGHT_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'preset-btn'; btn.dataset.weight = String(p.weight); btn.textContent = p.label;
      btn.addEventListener('click', () => this.cb.onWeightChange?.(p.weight));
      this.els.presetRow.appendChild(btn);
    }
    for (const btn of this.els.camRow.querySelectorAll('button[data-cam]')) {
      btn.addEventListener('click', () => this.cb.onCameraMode?.(btn.dataset.cam));
    }
    for (const btn of this.els.endLenRow.querySelectorAll('button[data-ends]')) {
      btn.addEventListener('click', () => this.cb.onSetEnds?.(Number(btn.dataset.ends)));
    }
    for (const btn of this.els.oppRow.querySelectorAll('button[data-opp]')) {
      btn.addEventListener('click', () => this.cb.onSetOpponent?.(btn.dataset.opp));
    }
    for (const btn of this.els.aiRow.querySelectorAll('button[data-ai]')) {
      btn.addEventListener('click', () => this.cb.onSetAiProfile?.(btn.dataset.ai));
    }
    for (const btn of this.els.drillRow.querySelectorAll('button[data-drill]')) {
      btn.addEventListener('click', () => {
        this.drawerOpen = false;
        this.els.drawer.classList.add('hidden');
        this.els.modesBtn.classList.remove('active');
        this.cb.onStartDrill?.(btn.dataset.drill);
      });
    }
  }

  renderTeamRow(teamId, snap, activeTeamId = snap.currentTeam) {
    const team = MATCH.teams[teamId];
    const hasHammer = snap.hammer === teamId;
    const isTurn = activeTeamId === teamId && (snap.phase === 'aim' || snap.phase === 'sliding' || snap.phase === 'ai_thinking');
    const left = snap.stonesLeft[teamId];
    const showEnds = Math.min(snap.maxEnds, 8);
    let cells = '';
    for (let e = 0; e < showEnds; e++) {
      const val = snap.linescore[teamId][e];
      const active = e + 1 === snap.end && val === undefined;
      cells += `<span class="end-cell${active ? ' end-cell-active' : ''}">${val !== undefined ? val : active ? '·' : ''}</span>`;
    }
    let pips = '';
    for (let i = 0; i < MATCH.stonesPerTeam; i++) {
      pips += `<i class="stone-pip ${i < left ? 'filled' : 'used'}" style="--team:${team.primary}"></i>`;
    }
    return `
      <div class="team-row${isTurn ? ' active-turn' : ''}">
        <span class="team-chip" style="background:${team.primary}"></span>
        <div class="team-name-block">
          <div class="team-name-line">
            <span class="team-name">${team.name}</span>
            ${hasHammer ? `<span class="hammer-tag">${HAMMER_SVG}HAMMER</span>` : ''}
          </div>
          <div class="pip-row">${pips}</div>
        </div>
        <div class="linescore-cells">${cells}</div>
        <div class="team-total">${snap.totals[teamId]}</div>
      </div>`;
  }

  update(snap, ui) {
    const activeTeamId = snap.phase === 'sliding' && ui.activeTeam ? ui.activeTeam : snap.currentTeam;
    const endCols = Math.min(snap.maxEnds, 8);
    const hdr = Array.from({ length: endCols }, (_, i) => `<span>E${i + 1}</span>`).join('');
    const bh = `<div class="sb-head"><span class="sb-title">${snap.drillId ? 'PRACTICE DRILL' : 'GLACIER HALL'}</span><div class="sb-end-cols">${hdr}</div><span class="sb-total-lbl">TOT</span></div>${this.renderTeamRow('crimson', snap, activeTeamId)}${this.renderTeamRow('gold', snap, activeTeamId)}`;
    if (bh !== this._bh) this.els.board.innerHTML = this._bh = bh;

    this.els.endBadge.textContent = snap.drillId ? 'DRILL' : `END ${snap.end} / ${snap.maxEnds}`;
    this.els.fgzBadge.classList.toggle('hidden', !snap.fgzActive || snap.phase === 'end_over' || snap.phase === 'match_over');

    const turnTeam = MATCH.teams[activeTeamId];
    const phaseLabel =
      snap.phase === 'sliding' ? 'IN PLAY'
        : snap.phase === 'ai_thinking' ? 'AI SKIP'
          : snap.phase === 'end_over' ? (snap.drillId ? 'RESULT' : 'END COMPLETE')
            : snap.phase === 'match_over' ? 'FINAL'
              : activeTeamId === 'crimson' ? 'YOUR THROW'
                : snap.opponentMode === '2p' ? 'P2 THROW' : 'AI THROW';
    const th = `<span class="turn-dot" style="background:${turnTeam.primary}"></span>${turnTeam.name} · ${phaseLabel}`;
    if (th !== this._th) this.els.turnBadge.innerHTML = this._th = th;

    const grv = ui.groovePct > 10 ? ` · GROOVE ${ui.groovePct}%` : '';
    if (ui.sliding) {
      const pct = Math.round((ui.sweepHeat ?? 0) * 100);
      const steerTxt = ui.steer < -0.2 ? 'LEFT STEER' : ui.steer > 0.2 ? 'RIGHT STEER' : 'SWEEPING';
      const tag = ui.sweeping ? `${steerTxt} ${pct}%` : `ICE ${pct}%`;
      this.els.telemetry.textContent = `${ui.shotSpeed.toFixed(2)} m/s · ${tag} · ${ui.turn > 0 ? 'IN-TURN' : 'OUT-TURN'}`;
      this.els.telemetry.classList.toggle('telemetry-hot', Boolean(ui.sweeping));
    } else if (snap.phase === 'end_over' || snap.phase === 'match_over') {
      if (snap.drillResult) {
        this.els.telemetry.textContent = `${snap.drillResult.pass ? 'PASS' : 'RETRY'} · ${snap.drillResult.note}`;
      } else {
        const s = snap.lastEndSummary;
        const wt = s?.scoringTeam ? `${MATCH.teams[s.scoringTeam].name} +${s.points}` : 'BLANK END';
        this.els.telemetry.textContent = `SCORING ${wt} · PIN ${(s?.ordered?.[0]?.distance ?? 0).toFixed(2)}m`;
      }
      this.els.telemetry.classList.remove('telemetry-hot');
    } else if (snap.liveHouse.scoringTeam) {
      const t = MATCH.teams[snap.liveHouse.scoringTeam];
      this.els.telemetry.textContent = `HOLDING ${t.name} +${snap.liveHouse.points} · PIN ${(snap.liveHouse.ordered[0]?.distance ?? 0).toFixed(2)}m${grv}`;
      this.els.telemetry.classList.remove('telemetry-hot');
    } else {
      this.els.telemetry.textContent = `OPEN HOUSE · ${ui.weightPresetLabel}${grv}`;
      this.els.telemetry.classList.remove('telemetry-hot');
    }

    this.els.toast.classList.toggle('hidden', !ui.toastText);
    if (ui.toastText) this.els.toast.textContent = ui.toastText;

    for (const b of this.els.endLenRow.querySelectorAll('button')) b.classList.toggle('active', Number(b.dataset.ends) === snap.configuredEnds);
    for (const b of this.els.oppRow.querySelectorAll('button')) b.classList.toggle('active', b.dataset.opp === snap.opponentMode);
    for (const b of this.els.aiRow.querySelectorAll('button')) b.classList.toggle('active', b.dataset.ai === snap.aiProfileId);
    for (const b of this.els.drillRow.querySelectorAll('button')) b.classList.toggle('active', b.dataset.drill === snap.drillId);
    this.els.aiRow.parentElement.classList.toggle('hidden', snap.opponentMode === '2p');

    this.els.weightBar.value = String(ui.weight);
    this.els.weightVal.textContent = `${weightToSpeed(ui.weight).toFixed(2)} m/s`;
    const deg = ((ui.aimAngle * 180) / Math.PI).toFixed(1);
    this.els.aimVal.textContent = `${Number(deg) > 0 ? '+' : ''}${deg}°`;
    this.els.spinInBtn.classList.toggle('active', ui.turn > 0);
    this.els.spinOutBtn.classList.toggle('active', ui.turn < 0);
    for (const b of this.els.presetRow.querySelectorAll('button')) b.classList.toggle('active', Math.abs(Number(b.dataset.weight) - ui.weight) < 0.032);
    for (const b of this.els.camRow.querySelectorAll('button[data-cam]')) b.classList.toggle('active', b.dataset.cam === ui.cameraMode);
    this.els.muteBtn.textContent = ui.muted ? 'SOUND OFF' : 'SOUND ON';

    const humanTurn = snap.phase === 'aim' && (snap.currentTeam === 'crimson' || snap.opponentMode === '2p');
    this.els.deliverBtn.disabled = !humanTurn;
    this.els.deliverBtn.classList.toggle('hidden', snap.phase === 'sliding' || snap.phase === 'end_over' || snap.phase === 'match_over');
    this.els.sweepBtn.classList.toggle('hidden', snap.phase !== 'sliding');
    this.els.sweepBtn.classList.toggle('sweep-active', Boolean(ui.sweeping));
    this.els.sweepBtn.textContent = ui.sliding ? 'HOLD SWEEP [SPACE · A/D STEER]' : 'HOLD TO SWEEP [SPACE]';

    const showBanner = snap.phase === 'end_over' || snap.phase === 'match_over';
    this.els.banner.classList.toggle('hidden', !showBanner);
    this.els.controlDock.classList.toggle('hidden', showBanner);
    if (showBanner && snap.drillResult) {
      this.els.bannerTitle.textContent = snap.drillResult.pass ? 'DRILL PASSED!' : 'DRILL RETRY';
      this.els.bannerSub.textContent = `${snap.drillResult.name} · ${snap.drillResult.note}`;
      this.els.bannerList.innerHTML = `<div class="measure-row counting"><span>${snap.drillResult.goal}</span></div>`;
      this.els.bannerBtn.textContent = 'RETRY DRILL';
    } else if (showBanner && snap.lastEndSummary) {
      const s = snap.lastEndSummary;
      const winT = s.scoringTeam ? MATCH.teams[s.scoringTeam] : null;
      if (snap.phase === 'match_over') {
        this.els.bannerTitle.textContent = `${MATCH.teams[snap.winner].name} WINS ${snap.totals.crimson}–${snap.totals.gold}`;
        this.els.bannerSub.textContent = `FINAL · END ${s.endNumber}: ${winT ? `${winT.name} +${s.points}` : 'BLANK END'}`;
        this.els.bannerBtn.textContent = 'PLAY AGAIN';
      } else {
        this.els.bannerTitle.textContent = winT ? `END ${s.endNumber} · ${winT.name} +${s.points}` : `END ${s.endNumber} · BLANK END`;
        this.els.bannerSub.textContent = `HAMMER → ${MATCH.teams[s.nextHammer].name}  ·  TOTAL ${snap.totals.crimson}–${snap.totals.gold}`;
        this.els.bannerBtn.textContent = `START END ${snap.end + 1}`;
      }
      this.els.bannerList.innerHTML = s.ordered.slice(0, 4).map((st, idx) => {
        const sc = st.team === s.scoringTeam && idx < s.points;
        return `<div class="measure-row${sc ? ' counting' : ''}"><span class="m-dot" style="background:${MATCH.teams[st.team].primary}"></span><span>#${idx + 1} ${MATCH.teams[st.team].short}</span><strong>${st.distance.toFixed(2)}m</strong>${sc ? '<em>+1</em>' : ''}</div>`;
      }).join('');
    }
  }
}
