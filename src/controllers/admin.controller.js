import { addActivityScore, removeActivity } from '../services/scoreboard.service.js';
import { broadcastScoreboardUpdate } from './scoreboard.controller.js';

export async function handleCreateActivity(req, res, _next) {
  try {
    const created = await addActivityScore(req.body);
    broadcastScoreboardUpdate({ action: 'created', activity: created });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleDeleteActivity(req, res, _next) {
  try {
    const deleted = await removeActivity(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Actividad no encontrada.' });
    }
    broadcastScoreboardUpdate({ action: 'deleted', id: Number(req.params.id) });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}