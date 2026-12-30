/**
 * Renders the mid-end PICK 1 OF 3 Skip's Call Decision Card overlay.
 */

export function renderDecisionCard(state, container, onPickChoice) {
  if (state.mode !== 'tactic' || state.choices.length === 0) {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const cardsHtml = state.choices.map((c, idx) => {
    const sign = c.deltaPct >= 0 ? `+${c.deltaPct}%` : `${c.deltaPct}%`;
    return `
      <button class="choice-card ${c.accent} ${idx === state.selectedChoice ? 'featured' : ''}" data-choice="${idx}">
        <div class="choice-top">
          <span class="choice-key">[${c.key}]</span>
          <span class="choice-odds">${c.winPct}% WIN (${sign})</span>
        </div>
        <div class="choice-name">${c.name}</div>
        <div class="choice-desc">${c.summary}</div>
        <div class="choice-bar"><span style="width:${c.winPct}%;background:${c.color}"></span></div>
        <div class="choice-tags">
          <span>${c.meltTag}</span>
          <span>&middot;</span>
          <span>${c.hammerEdge}</span>
          <span>&middot;</span>
          <span>${c.pointsProj}</span>
        </div>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="decision-dock">
      <div class="decision-head">
        <div>
          <span class="decision-badge">SKIP'S CALL &middot; PICK 1 OF 3</span>
          <span class="decision-title" style="margin-left:10px;">Final End Strategy &mdash; ${state.rink.name}</span>
        </div>
        <span class="decision-sub">
          ${state.powerPlayActive ? 'POWER PLAY ACTIVE &middot; ' : ''}
          WIND ${state.rink.windDrift === 0 ? 'CALM' : `${state.rink.windDrift > 0 ? '+' : ''}${state.rink.windDrift} m/s`}
          &middot; PRESS 1 / 2 / 3 TO THROW
        </span>
      </div>
      <div class="decision-grid">${cardsHtml}</div>
    </div>
  `;

  container.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.getAttribute('data-choice'));
      onPickChoice(idx);
    });
  });
}
