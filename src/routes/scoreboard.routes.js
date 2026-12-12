// src/routes/scoreboard.routes.js
import { Router } from 'express';
import {
  handleGetScoreboard,
  handleEventsStream,
} from '../controllers/scoreboard.controller.js';

const router = Router();

router.get('/scoreboard', handleGetScoreboard);
router.get('/events', handleEventsStream);

export default router;