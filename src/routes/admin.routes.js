// src/routes/admin.routes.js
import { Router } from 'express';
import { requireAdminKey } from '../middlewares/adminAuth.middleware.js';
import {
  handleCreateActivity,
  handleDeleteActivity,
} from '../controllers/admin.controller.js';

const router = Router();

router.post('/activities', requireAdminKey, handleCreateActivity);
router.delete('/activities/:id', requireAdminKey, handleDeleteActivity);

export default router;