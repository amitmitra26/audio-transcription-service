import { Request, Response, NextFunction } from 'express';
import { createTranscription, CreateTranscriptionRequest, fetchRecentTranscriptions, createAzureTranscription } from '../services/transcription.service.js';

export interface TranscriptionRequestBody {
  audioUrl: string;
}

export interface TranscriptionResponseBody {
  id: string;
}

export const postTranscription = async (
  req: Request<unknown, unknown, TranscriptionRequestBody>,
  res: Response<TranscriptionResponseBody>,
  next: NextFunction
) => {
  try {
    const { audioUrl } = req.body;

    if (!audioUrl || typeof audioUrl !== 'string') {
      return res.status(400).json({ id: '' } as any);
    }

    const result = await createTranscription({ audioUrl } as CreateTranscriptionRequest);
    return res.status(201).json({ id: result.id });
  } catch (err) {
    next(err);
  }
};

export const getRecentTranscriptions = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const results = await fetchRecentTranscriptions();
    return res.status(200).json(results);
  } catch (err) {
    next(err);
  }
};

export const postAzureTranscription = async (
  req: Request<unknown, unknown, { audioUrl: string; locale?: string }> ,
  res: Response,
  next: NextFunction
) => {
  try {
    const { audioUrl, locale } = req.body as { audioUrl?: string; locale?: string };
    if (!audioUrl) return res.status(400).json({ message: 'audioUrl is required' } as any);

    const result = await createAzureTranscription({ audioUrl, locale });
    return res.status(201).json({ id: result.id });
  } catch (err) {
    next(err);
  }
};
