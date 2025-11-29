import { Router } from 'express';
import { postTranscription, getRecentTranscriptions, postAzureTranscription } from '../controllers/transcription.controller.js';

const router = Router();

router.post('/transcription', postTranscription);
router.get('/transcriptions', getRecentTranscriptions);
router.post('/azure-transcription', postAzureTranscription);

export default router;
