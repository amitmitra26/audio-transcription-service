import dotenv from 'dotenv';
dotenv.config();
export const env = {
    port: parseInt(process.env.PORT || '3000', 10),
    mongoUri: process.env.MONGO_URI,
    downloadMaxRetries: parseInt(process.env.DOWNLOAD_MAX_RETRIES || '3', 10),
    downloadRetryDelayMs: parseInt(process.env.DOWNLOAD_RETRY_DELAY_MS || '500', 10),
    // Azure Speech settings (optional)
    azureSpeechKey: process.env.AZURE_SPEECH_KEY,
    azureSpeechRegion: process.env.AZURE_SPEECH_REGION,
    // Retry settings for external transcription APIs
    azureMaxRetries: parseInt(process.env.AZURE_MAX_RETRIES || '3', 10),
    azureInitialBackoffMs: parseInt(process.env.AZURE_INITIAL_BACKOFF_MS || '500', 10),
};
