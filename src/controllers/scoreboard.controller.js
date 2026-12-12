// src/controllers/scoreboard.controller.js
import { getScoreboard } from '../services/scoreboard.service.js';

const sseClients = new Set();

export function broadcastScoreboardUpdate(payload = {}) {
  const message = `event: scoreboard_updated\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(message);
  }
}

export async function handleGetScoreboard(req, res, next) {
  try {
    const hasQuarter =
      req.query.quarter !== undefined && req.query.quarter !== '';
    const quarter = hasQuarter ? Number(req.query.quarter) : undefined;
    const month = req.query.month ? Number(req.query.month) : undefined;
    const week = req.query.week ? Number(req.query.week) : undefined;
    const year = req.query.year ? Number(req.query.year) : undefined;

    const data = await getScoreboard({ quarter, month, week, year });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function handleEventsStream(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(': connected\n\n');
  sseClients.add(res);

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
}