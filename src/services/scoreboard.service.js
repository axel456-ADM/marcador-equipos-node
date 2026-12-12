import {
  findActivities,
  createActivity,
  deleteActivityById,
} from '../repositories/activity.repository.js';

function roundPercentage(part, total) {
  if (!total || total <= 0) return 0;
  return Number(((part / total) * 100).toFixed(1));
}

export function getQuarterFromDate(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (year === 2026 && month === 12) return 0;
  return Math.ceil(month / 3);
}

export function getQuarterFromMonth(month, year = new Date().getFullYear()) {
  if (Number(year) === 2026 && Number(month) === 12) return 0;
  return Math.ceil(Number(month) / 3);
}

function resolveDefaultYearForQuarter(quarterNumber) {
  const nowYear = new Date().getFullYear();
  if (quarterNumber === 0) return 2026;
  if (nowYear === 2026 && new Date().getMonth() + 1 === 12) return 2027;
  return nowYear;
}

export async function getScoreboard({ quarter, month, week, year } = {}) {
  const activeQuarter =
    quarter !== undefined && quarter !== null && quarter !== ''
      ? Number(quarter)
      : month
        ? getQuarterFromMonth(month, year)
        : getQuarterFromDate();

  let rules;
  if (activeQuarter === 0) {
    rules = [{ quarter: 0, year: year || 2026 }];
  } else if (activeQuarter === 1) {
    const t1Year = year || resolveDefaultYearForQuarter(1);
    rules = [
      { quarter: 1, year: t1Year },
      { quarter: 0, year: 2026 },
    ];
  } else {
    const targetYear = year || resolveDefaultYearForQuarter(activeQuarter);
    rules = [{ quarter: activeQuarter, year: targetYear }];
  }

  const activities = await findActivities({
    rules,
    month,
    week,
  });

  let pointsA = 0;
  let pointsB = 0;

  for (const item of activities) {
    if (item.team === 'A') pointsA += Number(item.points);
    if (item.team === 'B') pointsB += Number(item.points);
  }

  const totalPoints = pointsA + pointsB;

  return {
    filters: {
      year: year ?? null,
      quarter: activeQuarter,
      month: month ?? null,
      week: week ?? null,
    },
    totals: {
      A: pointsA,
      B: pointsB,
      total: totalPoints,
    },
    percentages: {
      A: roundPercentage(pointsA, totalPoints),
      B: roundPercentage(pointsB, totalPoints),
    },
    activities,
  };
}

export async function addActivityScore(payload) {
  const title = String(payload.title || '').trim();
  const team = normalizeTeam(payload.team);
  const points = Number(payload.points);
  const monthNumber = Number(payload.month_number);
  const weekNumber = Number(payload.week_number);

  if (!title) {
    throw new Error('El nombre de la actividad es obligatorio.');
  }
  if (!team) {
  throw new Error('El equipo debe ser Kairos o Chronos.');
  }
  if (!Number.isInteger(points) || points <= 0) {
    throw new Error('Los puntos deben ser un número entero mayor a 0.');
  }
  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new Error('Selecciona un mes válido (1 a 12).');
  }
  if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 4) {
    throw new Error('La semana debe estar entre 1 y 4.');
  }

  const quarterNumber =
    payload.quarter_number !== undefined &&
    payload.quarter_number !== null &&
    payload.quarter_number !== ''
      ? Number(payload.quarter_number)
      : getQuarterFromMonth(monthNumber);

  if (quarterNumber === 0 && monthNumber !== 12) {
    throw new Error('El Trimestre 0 corresponde únicamente a Diciembre.');
  }

  const yearNumber = Number(
    payload.year_number || resolveDefaultYearForQuarter(quarterNumber)
  );

  return createActivity({
    title,
    team,
    points,
    quarterNumber,
    weekNumber,
    monthNumber,
    yearNumber,
  });
}

export async function removeActivity(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error('ID de actividad inválido.');
  }
  return deleteActivityById(numericId);
}

function normalizeTeam(rawTeam) {
  const clean = String(rawTeam || '').trim().toUpperCase();
  if (clean === 'A' || clean === 'KAIROS') return 'A';
  if (clean === 'B' || clean === 'CHRONOS') return 'B';
  return '';
}