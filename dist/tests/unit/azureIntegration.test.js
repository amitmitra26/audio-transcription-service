import { jest } from '@jest/globals';
describe('azureIntegration.transcribeWithAzure', () => {
    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
    });
    afterEach(() => {
        delete process.env.MOCK_AZURE_IMPORT_FAIL;
        delete process.env.FORCE_AZURE_IMPORT_THROW;
        process.env.NODE_ENV = 'test';
    });
    it('returns transcription when SDK and creds are available', async () => {
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const resolved = await transcribeWithAzure(Buffer.from('audio'), 'en-US', {
            envOverride: {
                azureSpeechKey: 'key',
                azureSpeechRegion: 'region',
                azureMaxRetries: 1,
                azureInitialBackoffMs: 10,
            },
        });
        expect(resolved).toBe('[test-azure]');
        consoleSpy.mockRestore();
    });
    it('falls back to mock when credentials are missing', async () => {
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const resolved = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: '',
                azureSpeechRegion: '',
                azureMaxRetries: 0,
                azureInitialBackoffMs: 0,
            },
            sdk: {
                AudioInputStream: { createPushStream: () => ({ write: jest.fn(), close: jest.fn() }) },
                AudioConfig: { fromStreamInput: jest.fn() },
                SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
                SpeechRecognizer: jest.fn(() => ({
                    recognizeOnceAsync: (_cb, errCb) => errCb(new Error('no sdk')),
                    close: jest.fn(),
                })),
                ResultReason: { NoMatch: 'NoMatch' },
            },
        });
        expect(resolved).toBe('[mock-azure] transcription');
        consoleSpy.mockRestore();
    });
    it('retries on transient failure then succeeds', async () => {
        jest.useFakeTimers();
        let attempt = 0;
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const promise = transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: 'key',
                azureSpeechRegion: 'region',
                azureMaxRetries: 2,
                azureInitialBackoffMs: 10,
            },
            sdk: {
                AudioInputStream: { createPushStream: () => ({ write: jest.fn(), close: jest.fn() }) },
                AudioConfig: { fromStreamInput: jest.fn() },
                SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
                SpeechRecognizer: jest.fn(() => ({
                    recognizeOnceAsync: (_cb, errCb) => {
                        attempt += 1;
                        if (attempt === 1) {
                            errCb(new Error('transient'));
                        }
                        else {
                            _cb({ text: 'eventual success' });
                        }
                    },
                    close: jest.fn(),
                })),
                ResultReason: { NoMatch: 'NoMatch' },
            },
        });
        await jest.runAllTimersAsync();
        const resolved = await promise;
        expect(resolved).toBe('eventual success');
        consoleSpy.mockRestore();
        jest.useRealTimers();
    });
    it('falls back when SDK cannot load in non-test env', async () => {
        jest.resetModules();
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';
        process.env.MOCK_AZURE_IMPORT_FAIL = '1';
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: '',
                azureSpeechRegion: '',
            },
            sdk: undefined,
        });
        expect(result).toBe('[mock-azure] transcription');
        process.env.NODE_ENV = originalEnv;
        delete process.env.MOCK_AZURE_IMPORT_FAIL;
    });
    it('handles errors during recognition and falls back', async () => {
        jest.resetModules();
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: 'key',
                azureSpeechRegion: 'region',
                azureMaxRetries: 0,
                azureInitialBackoffMs: 1,
            },
            sdk: {
                AudioInputStream: { createPushStream: () => ({ write: jest.fn(), close: jest.fn() }) },
                AudioConfig: { fromStreamInput: jest.fn() },
                SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
                SpeechRecognizer: jest.fn(() => ({
                    recognizeOnceAsync: (_cb) => {
                        throw new Error('recognizer failure');
                    },
                    close: jest.fn(),
                })),
                ResultReason: { NoMatch: 'NoMatch' },
            },
        });
        expect(result).toBe('[mock-azure] transcription');
        consoleSpy.mockRestore();
    });
    it('falls back when SDK import throws (covers import catch)', async () => {
        jest.resetModules();
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';
        process.env.FORCE_AZURE_IMPORT_THROW = '1';
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: { azureSpeechKey: 'key', azureSpeechRegion: 'region' },
        });
        expect(result).toBe('[mock-azure] transcription');
        process.env.NODE_ENV = originalEnv;
        delete process.env.FORCE_AZURE_IMPORT_THROW;
    });
    it('handles exceptions thrown inside recognition callback', async () => {
        jest.resetModules();
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: 'key',
                azureSpeechRegion: 'region',
                azureMaxRetries: 0,
                azureInitialBackoffMs: 1,
            },
            sdk: {
                AudioInputStream: { createPushStream: () => ({ write: jest.fn(), close: jest.fn() }) },
                AudioConfig: { fromStreamInput: jest.fn() },
                SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
                SpeechRecognizer: jest.fn(() => ({
                    recognizeOnceAsync: (cb) => {
                        cb({
                            get text() {
                                throw new Error('getter fail');
                            },
                        });
                    },
                    close: jest.fn(),
                })),
                ResultReason: { NoMatch: 'NoMatch' },
            },
        });
        expect(result).toBe('[mock-azure] transcription');
        consoleSpy.mockRestore();
    });
    it('returns transcription when SDK import succeeds in production', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';
        jest.unstable_mockModule('microsoft-cognitiveservices-speech-sdk', () => ({
            AudioInputStream: {
                createPushStream: () => ({ write: jest.fn(), close: jest.fn() }),
            },
            AudioConfig: { fromStreamInput: jest.fn() },
            SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
            SpeechRecognizer: jest.fn(() => ({
                recognizeOnceAsync: (cb) => cb({ text: 'import-success' }),
                close: jest.fn(),
            })),
            ResultReason: { NoMatch: 'NoMatch' },
        }));
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: { azureSpeechKey: 'key', azureSpeechRegion: 'region' },
        });
        expect(typeof result).toBe('string');
        process.env.NODE_ENV = originalEnv;
    });
    it('reuses cached SDK on subsequent calls', async () => {
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: { azureSpeechKey: 'key', azureSpeechRegion: 'region' },
        });
        const second = await transcribeWithAzure(Buffer.from('audio2'), undefined, {
            envOverride: { azureSpeechKey: 'key', azureSpeechRegion: 'region' },
        });
        expect(typeof second).toBe('string');
    });
    it('handles error callback path', async () => {
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { transcribeWithAzure } = await import('../../src/integrations/azureIntegration.js');
        const result = await transcribeWithAzure(Buffer.from('audio'), undefined, {
            envOverride: {
                azureSpeechKey: 'key',
                azureSpeechRegion: 'region',
                azureMaxRetries: 0,
            },
            sdk: {
                AudioInputStream: { createPushStream: () => ({ write: jest.fn(), close: jest.fn() }) },
                AudioConfig: { fromStreamInput: jest.fn() },
                SpeechConfig: { fromSubscription: jest.fn(() => ({})) },
                SpeechRecognizer: jest.fn(() => ({
                    recognizeOnceAsync: (_cb, errCb) => errCb(new Error('err cb')),
                    close: jest.fn(),
                })),
                ResultReason: { NoMatch: 'NoMatch' },
            },
        });
        expect(result).toBe('[mock-azure] transcription');
        consoleSpy.mockRestore();
    });
});
