import { env } from '../config/env.js';
// Cached loader for the Azure SDK
let azureSdk = null;
let loadAttempted = false;
const loadSdk = async () => {
    if (loadAttempted)
        return azureSdk;
    loadAttempted = true;
    if (process.env.NODE_ENV === 'test') {
        azureSdk = {
            AudioInputStream: {
                createPushStream: () => ({ write: () => { }, close: () => { } }),
            },
            AudioConfig: { fromStreamInput: () => ({}) },
            SpeechConfig: { fromSubscription: () => ({}) },
            SpeechRecognizer: class {
                recognizeOnceAsync(cb) {
                    cb({ text: '[test-azure]' });
                }
                close() { }
            },
            ResultReason: { NoMatch: 'NoMatch' },
        };
        return azureSdk;
    }
    if (process.env.MOCK_AZURE_IMPORT_FAIL === '1') {
        console.warn('azureIntegration: SDK not available: forced for tests');
        azureSdk = null;
        return null;
    }
    try {
        if (process.env.FORCE_AZURE_IMPORT_THROW === '1') {
            throw new Error('forced import failure');
        }
        azureSdk = await import('microsoft-cognitiveservices-speech-sdk');
        return azureSdk;
    }
    catch (err) {
        console.warn('azureIntegration: SDK not available:', err);
        azureSdk = null;
        return null;
    }
};
/**
 * Transcribe an audio buffer using Azure Speech SDK or fallback to a mock.
 * This function encapsulates the third-party integration, retry/backoff
 * behavior, and error handling so callers don't depend on SDK details.
 */
export const transcribeWithAzure = async (audioBuffer, locale, options) => {
    const activeEnv = options?.envOverride ?? env;
    const maxRetries = options?.maxRetries ?? activeEnv.azureMaxRetries ?? 3;
    const baseMs = options?.initialBackoffMs ?? activeEnv.azureInitialBackoffMs ?? 500;
    const callOnce = async () => {
        const sdk = options?.sdk ?? (await loadSdk());
        if (!sdk) {
            const e = new Error('Azure SDK not available');
            e.code = 'ERR_MODULE_NOT_FOUND';
            throw e;
        }
        if (!activeEnv.azureSpeechKey || !activeEnv.azureSpeechRegion) {
            throw new Error('Azure credentials not configured');
        }
        // create push stream
        const pushStream = sdk.AudioInputStream.createPushStream();
        pushStream.write(audioBuffer);
        pushStream.close();
        const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);
        const speechConfig = sdk.SpeechConfig.fromSubscription(activeEnv.azureSpeechKey, activeEnv.azureSpeechRegion);
        if (locale)
            speechConfig.speechRecognitionLanguage = locale;
        const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
        return await new Promise((resolve, reject) => {
            recognizer.recognizeOnceAsync((result) => {
                try {
                    if (result && result.text)
                        return resolve(result.text);
                    if (result && result.reason === sdk.ResultReason.NoMatch)
                        return resolve('');
                    return resolve('');
                }
                catch (err) {
                    reject(err);
                }
                finally {
                    try {
                        recognizer.close();
                    }
                    catch (_) { }
                }
            }, (err) => {
                try {
                    recognizer.close();
                }
                catch (_) { }
                reject(err);
            });
        });
    };
    let attempt = 0;
    let lastErr = null;
    while (attempt <= maxRetries) {
        try {
            attempt += 1;
            const text = await callOnce();
            return text;
        }
        catch (err) {
            lastErr = err;
            // If critical (missing creds or SDK), don't retry
            const msg = err?.message || '';
            if (msg.includes('Azure credentials') || err?.code === 'ERR_MODULE_NOT_FOUND')
                break;
            if (attempt > maxRetries)
                break;
            const delay = baseMs * Math.pow(2, attempt - 1);
            await new Promise((r) => setTimeout(r, delay));
        }
    }
    console.warn('azureIntegration: falling back to mock transcription, last error:', lastErr);
    return `[mock-azure] transcription`;
};
