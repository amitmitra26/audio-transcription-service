import { createTranscription, fetchRecentTranscriptions, createAzureTranscription } from '../services/transcription.service.js';
export const postTranscription = async (req, res, next) => {
    try {
        const { audioUrl } = req.body;
        if (!audioUrl || typeof audioUrl !== 'string') {
            return res.status(400).json({ id: '' });
        }
        const result = await createTranscription({ audioUrl });
        return res.status(201).json({ id: result.id });
    }
    catch (err) {
        next(err);
    }
};
export const getRecentTranscriptions = async (_req, res, next) => {
    try {
        const results = await fetchRecentTranscriptions();
        return res.status(200).json(results);
    }
    catch (err) {
        next(err);
    }
};
export const postAzureTranscription = async (req, res, next) => {
    try {
        const { audioUrl, locale } = req.body;
        if (!audioUrl)
            return res.status(400).json({ message: 'audioUrl is required' });
        const result = await createAzureTranscription({ audioUrl, locale });
        return res.status(201).json({ id: result.id });
    }
    catch (err) {
        next(err);
    }
};
