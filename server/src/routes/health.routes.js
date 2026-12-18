// Connects the URL "/health" to the getHealth controller.
// (The "/api" prefix is added later, in routes/index.js and app.js.)

import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';

const router = Router();

router.get('/health', getHealth);

export default router;
