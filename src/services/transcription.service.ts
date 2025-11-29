import { downloadAudioWithRetry } from '../utils/downloadAudio.js';
import { createTranscriptionDoc, findTranscriptionsSince } from '../dao/transcription.dao.js';
import { ITranscriptionDocument } from '../models/transcription.model.js';
import { env } from '../config/env.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export interface CreateTranscriptionRequest {
  audioUrl: string;
}

export interface CreateTranscriptionResponse {
  id: string;
}

export const createTranscription = async (
  payload: CreateTranscriptionRequest
): Promise<CreateTranscriptionResponse> => {
  const { audioUrl } = payload;

  await downloadAudioWithRetry(audioUrl);

  // "Transcribe" – dummy text
  const transcriptionText = 'transcribed text';

  const doc: ITranscriptionDocument = await createTranscriptionDoc({
    audioUrl,
    transcription: transcriptionText,
  });

  return { id: doc._id.toString() };
};

export const fetchRecentTranscriptions = async (): Promise<{
  id: string;
  audioUrl: string;
  transcription: string;
  createdAt: Date;
}[]> => {
  const cutoff = new Date(Date.now() - THIRTY_DAYS_MS);

  const docs: ITranscriptionDocument[] = await findTranscriptionsSince(cutoff);

  return docs.map((d) => ({
    id: d._id.toString(),
    audioUrl: d.audioUrl,
    transcription: d.transcription,
    createdAt: d.createdAt,
  }));
};

export const createAzureTranscription = async (
  payload: { audioUrl: string; locale?: string }
): Promise<CreateTranscriptionResponse> => {
  const { audioUrl, locale } = payload;

  if (!audioUrl || typeof audioUrl !== 'string') {
    throw new Error('audioUrl is required');
  }

  const audioBuffer = await downloadAudioWithRetry(audioUrl);
  const { transcribeWithAzure } = await import('../integrations/azureIntegration.js');
  const transcriptionText = await transcribeWithAzure(audioBuffer, locale);

  const doc = await createTranscriptionDoc({
    audioUrl,
    transcription: transcriptionText || '[no transcription]',
    source: transcriptionText.startsWith('[mock-azure]') ? 'azure-mock' : 'azure',
  });

  return { id: doc._id.toString() };
};
