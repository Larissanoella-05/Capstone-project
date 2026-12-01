import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/httpError.js';
import { listIncidents } from '../services/incidentService.js';

const router = Router();
router.use(requireAuth, requireRole('COORDINATOR'));

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json({ incidents: await listIncidents() });
  })
);

export default router;
