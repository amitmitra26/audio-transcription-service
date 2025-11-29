import { env } from '../config/env.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class DownloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DownloadError';
  }
}

export const downloadAudioWithRetry = async (audioUrl: string): Promise<Buffer> => {
  const maxRetries = env.downloadMaxRetries;
  const delayMs = env.downloadRetryDelayMs;

  let attempt = 0;

  while (attempt <= maxRetries) {
    try {
      attempt += 1;
      console.log(`Downloading audio (attempt ${attempt}) from: ${audioUrl}`);

      // Placeholder download: replace with real HTTP client when wiring live sources
      await sleep(100);

      const dummyBuffer = Buffer.from('dummy audio binary');
      return dummyBuffer;
    } catch (err) {
      if (attempt > maxRetries) {
        console.error('Download failed after retries:', err);
        throw new DownloadError('Failed to download audio after retries');
      }
      console.warn(`Download failed (attempt ${attempt}), retrying in ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }

  throw new DownloadError('Failed to download audio after retries');
};
