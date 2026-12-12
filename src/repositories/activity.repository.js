import { pool } from '../config/db.js';

export async function findActivities({ quarter, quarters, month, week, year, rules } = {}) {
  const conditions = [];
  const values = [];

  if (Array.isArray(rules) && rules.length > 0) {
    const ruleClauses = rules.map((rule) => {
      const subParts = [];
      if (rule.quarter !== undefined && rule.quarter !== null) {
        values.push(rule.quarter);
        subParts.push(`quarter_number = $${values.length}`);
      }
      if (rule.year !== undefined && rule.year !== null) {
        values.push(rule.year);
        subParts.push(`year_number = $${values.length}`);
      }
      return `(${subParts.join(' AND ')})`;
    });
    conditions.push(`(${ruleClauses.join(' OR ')})`);
  } else {
    if (year) {
      values.push(year);
      conditions.push(`year_number = $${values.length}`);
    }
    if (Array.isArray(quarters) && quarters.length > 0) {
      values.push(quarters);
      conditions.push(`quarter_number = ANY($${values.length}::smallint[])`);
    } else if (quarter !== undefined && quarter !== null) {
      values.push(quarter);
      conditions.push(`quarter_number = $${values.length}`);
    }
  }

  if (month) {
    values.push(month);
    conditions.push(`month_number = $${values.length}`);
  }
  if (week) {
    values.push(week);
    conditions.push(`week_number = $${values.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `
    SELECT id, title, team, points, quarter_number, week_number, month_number, year_number, created_at
    FROM activities
    ${whereClause}
    ORDER BY created_at DESC, id DESC
  `;

  const { rows } = await pool.query(query, values);
  return rows;
}

export async function createActivity({
  title,
  team,
  points,
  quarterNumber,
  weekNumber,
  monthNumber,
  yearNumber,
}) {
  const query = `
    INSERT INTO activities (title, team, points, quarter_number, week_number, month_number, year_number)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, title, team, points, quarter_number, week_number, month_number, year_number, created_at
  `;
  const values = [title, team, points, quarterNumber, weekNumber, monthNumber, yearNumber];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

export async function deleteActivityById(id) {
  const { rowCount } = await pool.query('DELETE FROM activities WHERE id = $1', [id]);
  return rowCount > 0;
}