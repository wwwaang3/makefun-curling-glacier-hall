import { MATCH, WEIGHT_PRESETS, weightToSpeed } from './config.js';

const HAMMER_SVG = `<svg viewBox="0 0 24 24" class="hammer-icon" aria-hidden="true"><path fill="currentColor" d="M14.7 3.3a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-2.4 2.4-1.4-1.4-7.8 7.8a1.5 1.5 0 0 1-2.1 0l-1.1-1.1a1.5 1.5 0 0 1 0-2.1l7.8-7.8-1.4-1.4 2.4-2.4z"/></svg>`;

export class BroadcastHUD {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.els = {
      board: document.getElementById('scoreboard'),
      endBadge: document.getElementById('end-badge'),
      turnBadge: document.getElementById('turn-badge'),
      telemetry: document.getElementById('telemetry-pill'),
      fgzBadge: document.getElementById('fgz-badge'),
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

    this.bindEvents();
  }

  bindEvents() {
    this.els.weightBar.addEventListener('input', () => {
      this.callbacks.onWeightChange?.(Number(this.els.weightBar.value));
    });
    this.els.spinInBtn.addEventListener('click', () => this.callbacks.onSetTurn?.(1));
    this.els.spinOutBtn.addEventListener('click', () => this.callbacks.onSetTurn?.(-1));
    this.els.deliverBtn.addEventListener('click', () => this.callbacks.onDeliver?.());
    this.els.bannerBtn.addEventListener('click', () => this.callbacks.onNextEnd?.());
    this.els.muteBtn.addEventListener('click', () => this.callbacks.onToggleMute?.());

    this.els.sweepBtn.addEventListener('pointerdown', () => this.callbacks.onSweepButton?.(true));
    window.addEventListener('pointerup', () => this.callbacks.onSweepButton?.(false));

    this.els.presetRow.innerHTML = '';
    for (const p of WEIGHT_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.dataset.weight = String(p.weight);
      btn.textContent = p.label;
      btn.addEventListener('click', () => this.callbacks.onWeightChange?.(p.weight));
      this.els.presetRow.appendChild(btn);
    }

    for (const btn of this.els.camRow.querySelectorAll('button[data-cam]')) {
      btn.addEventListener('click', () => this.callbacks.onCameraMode?.(btn.dataset.cam));
    }
  }

  renderTeamRow(teamId, snapshot) {
    const team = MATCH.teams[teamId];
    const hasHammer = snapshot.hammer === teamId;
    const isTurn = snapshot.currentTeam === teamId && (snapshot.phase === 'aim' || snapshot.phase === 'sliding' || snapshot.phase === 'ai_thinking');
    const left = snapshot.stonesLeft[teamId];

    let cells = '';
    for (let e = 0; e < snapshot.maxEnds; e++) {
      const val = snapshot.linescore[teamId][e];
      const active = e + 1 === snapshot.end && val === undefined;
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
        <div class="team-total">${snapshot.totals[teamId]}</div>
      </div>
    `;
  }

  update(snapshot, uiState) {
    const endHeaders = Array.from({ length: snapshot.maxEnds }, (_, i) => `<span>E${i + 1}</span>`).join('');
    this.els.board.innerHTML = `
      <div class="sb-head">
        <span class="sb-title">GLACIER HALL</span>
        <div class="sb-end-cols">${endHeaders}</div>
        <span class="sb-total-lbl">TOT</span>
      </div>
      ${this.renderTeamRow('crimson', snapshot)}
      ${this.renderTeamRow('gold', snapshot)}
    `;

    this.els.endBadge.textContent = `END ${snapshot.end} / ${snapshot.maxEnds}`;
    this.els.fgzBadge.classList.toggle('hidden', !snapshot.fgzActive || snapshot.phase === 'end_over' || snapshot.phase === 'match_over');

    const turnTeam = MATCH.teams[snapshot.currentTeam];
    const phaseLabel =
      snapshot.phase === 'sliding'
        ? 'IN PLAY'
        : snapshot.phase === 'ai_thinking'
          ? 'AI PLANNING'
          : snapshot.phase === 'end_over'
            ? 'END COMPLETE'
            : snapshot.phase === 'match_over'
              ? 'FINAL'
              : snapshot.currentTeam === 'crimson'
                ? 'YOUR THROW'
                : 'AI THROW';
    this.els.turnBadge.innerHTML = `<span class="turn-dot" style="background:${turnTeam.primary}"></span>${turnTeam.name} · ${phaseLabel}`;

    // Telemetry pill showing live speed, sweep heat, or current sitting shot stone count.
    if (uiState.sliding) {
      const heatPct = Math.round((uiState.sweepHeat ?? 0) * 100);
      const sweepTag = uiState.sweeping ? `SWEEPING ${heatPct}%` : `ICE ${heatPct}%`;
      this.els.telemetry.textContent = `${uiState.shotSpeed.toFixed(2)} m/s · ${sweepTag} · ${uiState.turn > 0 ? 'IN-TURN' : 'OUT-TURN'}`;
      this.els.telemetry.classList.toggle('telemetry-hot', Boolean(uiState.sweeping));
    } else if (snapshot.phase === 'end_over' || snapshot.phase === 'match_over') {
      const sum = snapshot.lastEndSummary;
      const winText = sum?.scoringTeam ? `${MATCH.teams[sum.scoringTeam].name} +${sum.points}` : 'BLANK END';
      const closest = sum?.ordered?.[0]?.distance ?? 0;
      this.els.telemetry.textContent = `SCORING ${winText} · PIN ${closest.toFixed(2)}m`;
      this.els.telemetry.classList.remove('telemetry-hot');
    } else if (snapshot.liveHouse.scoringTeam) {
      const t = MATCH.teams[snapshot.liveHouse.scoringTeam];
      const closest = snapshot.liveHouse.ordered[0]?.distance ?? 0;
      this.els.telemetry.textContent = `HOLDING ${t.name} +${snapshot.liveHouse.points} · PIN ${closest.toFixed(2)}m`;
      this.els.telemetry.classList.remove('telemetry-hot');
    } else {
      this.els.telemetry.textContent = `OPEN HOUSE · ${uiState.weightPresetLabel}`;
      this.els.telemetry.classList.remove('telemetry-hot');
    }

    // Delivery dock readout.
    this.els.weightBar.value = String(uiState.weight);
    this.els.weightVal.textContent = `${weightToSpeed(uiState.weight).toFixed(2)} m/s`;
    const deg = ((uiState.aimAngle * 180) / Math.PI).toFixed(1);
    this.els.aimVal.textContent = `${Number(deg) > 0 ? '+' : ''}${deg}°`;
    this.els.spinInBtn.classList.toggle('active', uiState.turn > 0);
    this.els.spinOutBtn.classList.toggle('active', uiState.turn < 0);

    for (const btn of this.els.presetRow.querySelectorAll('button')) {
      const diff = Math.abs(Number(btn.dataset.weight) - uiState.weight);
      btn.classList.toggle('active', diff < 0.032);
    }

    for (const btn of this.els.camRow.querySelectorAll('button[data-cam]')) {
      btn.classList.toggle('active', btn.dataset.cam === uiState.cameraMode);
    }

    this.els.muteBtn.textContent = uiState.muted ? 'SOUND OFF' : 'SOUND ON';

    const canDeliver = snapshot.phase === 'aim' && snapshot.currentTeam === 'crimson';
    this.els.deliverBtn.disabled = !canDeliver;
    this.els.deliverBtn.classList.toggle('hidden', snapshot.phase === 'sliding' || snapshot.phase === 'end_over' || snapshot.phase === 'match_over');
    this.els.sweepBtn.classList.toggle('hidden', snapshot.phase !== 'sliding');
    this.els.sweepBtn.classList.toggle('sweep-active', Boolean(uiState.sweeping));

    // End complete or match over banner.
    const showBanner = snapshot.phase === 'end_over' || snapshot.phase === 'match_over';
    this.els.banner.classList.toggle('hidden', !showBanner);
    this.els.controlDock.classList.toggle('hidden', showBanner);
    if (showBanner && snapshot.lastEndSummary) {
      const sum = snapshot.lastEndSummary;
      const winTeam = sum.scoringTeam ? MATCH.teams[sum.scoringTeam] : null;
      if (snapshot.phase === 'match_over') {
        const champ = MATCH.teams[snapshot.winner];
        this.els.bannerTitle.textContent = `${champ.name} WINS ${snapshot.totals.crimson}–${snapshot.totals.gold}`;
        this.els.bannerSub.textContent = `MATCH COMPLETE · END ${sum.endNumber}: ${winTeam ? `${winTeam.name} +${sum.points}` : 'BLANK END'}`;
        this.els.bannerBtn.textContent = 'PLAY AGAIN';
      } else {
        this.els.bannerTitle.textContent = winTeam ? `END ${sum.endNumber} · ${winTeam.name} +${sum.points}` : `END ${sum.endNumber} · BLANK END`;
        this.els.bannerSub.textContent = `HAMMER → ${MATCH.teams[sum.nextHammer].name}  ·  TOTAL ${snapshot.totals.crimson}–${snapshot.totals.gold}`;
        this.els.bannerBtn.textContent = `START END ${snapshot.end + 1}`;
      }

      const top = sum.ordered.slice(0, 4);
      this.els.bannerList.innerHTML = top
        .map((s, idx) => {
          const isScoring = s.team === sum.scoringTeam && idx < sum.points;
          const color = MATCH.teams[s.team].primary;
          return `<div class="measure-row${isScoring ? ' counting' : ''}"><span class="m-dot" style="background:${color}"></span><span>#${idx + 1} ${MATCH.teams[s.team].short}</span><strong>${s.distance.toFixed(2)}m</strong>${isScoring ? '<em>+1</em>' : ''}</div>`;
        })
        .join('');
    }
  }
}
