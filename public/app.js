const QUARTERS = {
  0: { label: 'Trimestre 0 · Pre-actividades (Dic 2026)', months: [12] },
  1: { label: 'Trimestre 1 (Ene - Mar · incluye Dic 2026)', months: [1, 2, 3] },
  2: { label: 'Trimestre 2 (Abr - Jun)', months: [4, 5, 6] },
  3: { label: 'Trimestre 3 (Jul - Sep)', months: [7, 8, 9] },
  4: { label: 'Trimestre 4 (Oct - Dic · 2027)', months: [10, 11, 12] },
};

const MONTH_NAMES = {
  1: 'Mes 1 (Enero)',
  2: 'Mes 2 (Febrero)',
  3: 'Mes 3 (Marzo)',
  4: 'Mes 4 (Abril)',
  5: 'Mes 5 (Mayo)',
  6: 'Mes 6 (Junio)',
  7: 'Mes 7 (Julio)',
  8: 'Mes 8 (Agosto)',
  9: 'Mes 9 (Septiembre)',
  10: 'Mes 10 (Octubre)',
  11: 'Mes 11 (Noviembre)',
  12: 'Mes 12 (Diciembre)',
};

const TEAM_NAMES = {
  A: 'Kairos',
  B: 'Chronos',
};

function getCurrentQuarter() {
  const now = new Date();
  if (now.getFullYear() === 2026 && now.getMonth() + 1 === 12) return 0;
  return Math.ceil((now.getMonth() + 1) / 3);
}

async function fetchScoreboard(params = {}) {
  const url = new URL('/api/scoreboard', window.location.origin);
  if (params.quarter !== undefined && params.quarter !== null && params.quarter !== '') {
    url.searchParams.set('quarter', params.quarter);
  }
  if (params.month) url.searchParams.set('month', params.month);
  if (params.week) url.searchParams.set('week', params.week);

  const res = await fetch(url);
  if (!res.ok) throw new Error('No se pudo cargar el marcador.');
  return res.json();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function populateMonthSelect(selectEl, quarter, defaultLabel) {
  const months = QUARTERS[quarter]?.months || [1, 2, 3];
  selectEl.innerHTML =
    `<option value="">${defaultLabel}</option>` +
    months.map((m) => `<option value="${m}">${MONTH_NAMES[m]}</option>`).join('');
}

function populateWeekSelect(weekSelectEl, hasMonthSelected, allLabel = 'Todas las semanas (1-4)') {
  if (!hasMonthSelected) {
    weekSelectEl.disabled = true;
    weekSelectEl.innerHTML = '<option value="">Selecciona primero un mes</option>';
    return;
  }
  weekSelectEl.disabled = false;
  const options = allLabel
    ? [`<option value="">${allLabel}</option>`]
    : ['<option value="">Selecciona semana...</option>'];
  for (let w = 1; w <= 4; w++) {
    options.push(`<option value="${w}">Semana ${w}</option>`);
  }
  weekSelectEl.innerHTML = options.join('');
}

function initPublicView() {
  const monthSelect = document.getElementById('filter-month');
  if (!monthSelect) return;

  const weekSelect = document.getElementById('filter-week');
  const clearBtn = document.getElementById('clear-filters');
  const statusEl = document.getElementById('live-status');
  const quarterLabel = document.getElementById('quarter-label');
  const backAdminBtn = document.getElementById('back-admin-btn');

  const params = new URLSearchParams(window.location.search);
  const isAdminPreview = params.get('mode') === 'admin';
  const rawQuarter = params.get('quarter');
  const activeQuarter =
    isAdminPreview && rawQuarter !== null && rawQuarter !== ''
      ? Number(rawQuarter)
      : getCurrentQuarter();

  if (isAdminPreview && backAdminBtn) {
    backAdminBtn.style.display = 'inline-flex';
    backAdminBtn.href = `/admin.html?quarter=${activeQuarter}`;
  }

  quarterLabel.textContent = QUARTERS[activeQuarter]?.label || 'Trimestre actual';
  populateMonthSelect(monthSelect, activeQuarter, 'Todos los meses del trimestre');
  populateWeekSelect(weekSelect, false);

  async function render() {
    try {
      const data = await fetchScoreboard({
        quarter: activeQuarter,
        month: monthSelect.value,
        week: weekSelect.value,
      });

      document.getElementById('points-a').textContent = data.totals.A;
      document.getElementById('points-b').textContent = data.totals.B;
      document.getElementById('pct-a').textContent = `${data.percentages.A}%`;
      document.getElementById('pct-b').textContent = `${data.percentages.B}%`;

      const widthA = data.totals.total === 0 ? 50 : data.percentages.A;
      const widthB = data.totals.total === 0 ? 50 : data.percentages.B;
      document.getElementById('bar-a').style.width = `${widthA}%`;
      document.getElementById('bar-b').style.width = `${widthB}%`;

      const tbody = document.getElementById('activities-body');
      if (data.activities.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="4" class="empty">Sin actividades registradas en este periodo.</td></tr>';
        return;
      }

      tbody.innerHTML = data.activities
        .map(
          (item) => `
          <tr>
            <td class="activity-cell">${escapeHtml(item.title)}</td>
            <td><span class="badge ${item.team}">${TEAM_NAMES[item.team] || item.team}</span></td>
            <td>${MONTH_NAMES[item.month_number] || 'Mes ' + item.month_number} · Sem ${item.week_number} (${item.year_number})</td>
            <td><strong>+${item.points}</strong></td>
          </tr>`
        )
        .join('');
    } catch {
      statusEl.textContent = 'Error al cargar';
      statusEl.style.color = '#f87171';
    }
  }

  monthSelect.addEventListener('change', () => {
    populateWeekSelect(weekSelect, Boolean(monthSelect.value), 'Todas las semanas (1-4)');
    render();
  });

  weekSelect.addEventListener('change', () => {
    render();
  });

  clearBtn.addEventListener('click', () => {
    monthSelect.value = '';
    populateWeekSelect(weekSelect, false);
    render();
  });

  const events = new EventSource('/api/events');
  events.onopen = () => {
    statusEl.textContent = 'En vivo';
    statusEl.style.color = '#4ade80';
  };
  events.addEventListener('scoreboard_updated', () => {
    render();
  });
  events.onerror = () => {
    statusEl.textContent = 'Reconectando...';
    statusEl.style.color = '#fbbf24';
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });

  render();
}

function initAdminView() {
  const form = document.getElementById('activity-form');
  if (!form) return;

  const quarterMenu = document.getElementById('quarter-menu');
  const quarterTitle = document.getElementById('admin-quarter-title');
  const publicLink = document.getElementById('link-public-view');
  const monthSelect = document.getElementById('month_number');
  const weekSelect = document.getElementById('week_number');
  const feedback = document.getElementById('feedback');
  const tbody = document.getElementById('admin-activities');

  const urlParams = new URLSearchParams(window.location.search);
  const rawQuarter = urlParams.get('quarter');
  let selectedQuarter =
    rawQuarter !== null && rawQuarter !== '' ? Number(rawQuarter) : getCurrentQuarter();

  function syncQuarterUI() {
    quarterMenu.querySelectorAll('.quarter-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.quarter) === selectedQuarter);
    });
    quarterTitle.textContent = QUARTERS[selectedQuarter].label;
    publicLink.href = `/?mode=admin&quarter=${selectedQuarter}`;
    populateMonthSelect(monthSelect, selectedQuarter, 'Selecciona mes...');
    populateWeekSelect(weekSelect, false, '');
  }

  async function loadQuarterData() {
    const data = await fetchScoreboard({ quarter: selectedQuarter });
    document.getElementById('admin-total-a').textContent = data.totals.A;
    document.getElementById('admin-total-b').textContent = data.totals.B;
    document.getElementById('admin-pct-a').textContent = `${data.percentages.A}%`;
    document.getElementById('admin-pct-b').textContent = `${data.percentages.B}%`;

    if (data.activities.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="color:#94a3b8;">Aún no hay registros en este trimestre.</td></tr>';
      return;
    }

    tbody.innerHTML = data.activities
      .map(
        (item) => `
        <tr>
          <td class="activity-cell">${escapeHtml(item.title)}</td>
          <td>${TEAM_NAMES[item.team] || item.team}</td>
          <td>${MONTH_NAMES[item.month_number] || 'Mes ' + item.month_number} · Sem ${item.week_number} (${item.year_number})</td>
          <td>+${item.points}</td>
          <td><button type="button" class="delete" data-id="${item.id}">Eliminar</button></td>
        </tr>`
      )
      .join('');
  }

  quarterMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('.quarter-btn');
    if (!btn) return;
    selectedQuarter = Number(btn.dataset.quarter);
    feedback.textContent = '';
    syncQuarterUI();
    loadQuarterData();
  });

  monthSelect.addEventListener('change', () => {
    populateWeekSelect(weekSelect, Boolean(monthSelect.value), '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.style.color = '#94a3b8';
    feedback.textContent = 'Guardando...';

    const payload = {
      title: document.getElementById('title').value,
      team: document.getElementById('team').value,
      points: Number(document.getElementById('points').value),
      quarter_number: selectedQuarter,
      month_number: Number(monthSelect.value),
      week_number: Number(weekSelect.value),
    };

    try {
      const res = await fetch('/api/admin/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        feedback.style.color = '#f87171';
        feedback.textContent = data.error || 'No se pudo guardar.';
        return;
      }

      feedback.style.color = '#4ade80';
      feedback.textContent = `Puntos sumados a ${TEAM_NAMES[data.team] || data.team} en ${QUARTERS[selectedQuarter].label}.`;
      document.getElementById('title').value = '';
      document.getElementById('points').value = '';
      await loadQuarterData();
    } catch {
      feedback.style.color = '#f87171';
      feedback.textContent = 'Error de conexión con el servidor.';
    }
  });

  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button.delete');
    if (!btn) return;

    const res = await fetch(`/api/admin/activities/${btn.dataset.id}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      await loadQuarterData();
    } else {
      const data = await res.json();
      alert(data.error || 'No se pudo eliminar.');
    }
  });

  syncQuarterUI();
  loadQuarterData();
}

initPublicView();
initAdminView();

//registra el Service Worker para que sea una PWA(Progress web app)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}