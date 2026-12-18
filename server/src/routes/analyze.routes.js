import { Router } from 'express';
import { analyzeImage } from '../controllers/analyze.controller.js';
import { uploadImage } from '../middleware/uploadImage.js';
import { validateImageSignature } from '../middleware/validateImageSignature.js';

const router = Router();

router.post('/analyze', uploadImage, validateImageSignature, analyzeImage);

export default router;
