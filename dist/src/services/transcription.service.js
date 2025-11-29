import { downloadAudioWithRetry } from '../utils/downloadAudio.js';
import { createTranscriptionDoc, findTranscriptionsSince } from '../dao/transcription.dao.js';
// Time constants
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
export const createTranscription = async (payload) => {
    const { audioUrl } = payload;
    // 1. Download (mocked) – throws on failure
    await downloadAudioWithRetry(audioUrl);
    // 2. "Transcribe" – dummy text
    const transcriptionText = 'transcribed text';
    // 3. Persist in MongoDB via DAO
    const doc = await createTranscriptionDoc({
        audioUrl,
        transcription: transcriptionText,
    });
    return { id: doc._id.toString() };
};
export const fetchRecentTranscriptions = async () => {
    const cutoff = new Date(Date.now() - THIRTY_DAYS_MS);
    const docs = await findTranscriptionsSince(cutoff);
    return docs.map((d) => ({
        id: d._id.toString(),
        audioUrl: d.audioUrl,
        transcription: d.transcription,
        createdAt: d.createdAt,
    }));
};
/**
 * Create a transcription using Azure Cognitive Services Speech-to-Text.
 * If AZURE_SPEECH_KEY/REGION are not set or SDK import fails, falls back to a mocked transcription.
 * Supports optional `locale` (e.g. 'en-US'). Retries transient errors with exponential backoff.
 */
export const createAzureTranscription = async (payload) => {
    const { audioUrl, locale } = payload;
    if (!audioUrl || typeof audioUrl !== 'string') {
        throw new Error('audioUrl is required');
    }
    // 1) Download audio (mocked behavior exists in downloadAudioWithRetry)
    const audioBuffer = await downloadAudioWithRetry(audioUrl);
    // Delegate transcription to integration layer which encapsulates SDK loading,
    // retry/backoff and fallback behavior.
    const { transcribeWithAzure } = await import('../integrations/azureIntegration.js');
    const transcriptionText = await transcribeWithAzure(audioBuffer, locale);
    const doc = await createTranscriptionDoc({
        audioUrl,
        transcription: transcriptionText || '[no transcription]',
        source: transcriptionText.startsWith('[mock-azure]') ? 'azure-mock' : 'azure',
    });
    return { id: doc._id.toString() };
};
