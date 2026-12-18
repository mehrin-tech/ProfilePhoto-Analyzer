// Gathers all route files in one place.
// In later phases we will add the photo-analysis routes here.

import { Router } from 'express';
import analyzeRoutes from './analyze.routes.js';
import healthRoutes from './health.routes.js';

const router = Router();

router.use(analyzeRoutes);
router.use(healthRoutes);

export default router;
