import { jest } from '@jest/globals';
jest.useFakeTimers();
let downloadAudioWithRetry;
let envMock;
beforeAll(async () => {
    envMock = {
        env: {
            downloadMaxRetries: 1,
            downloadRetryDelayMs: 10,
        },
    };
    jest.unstable_mockModule('../../src/config/env.js', () => envMock);
    ({ downloadAudioWithRetry } = await import('../../src/utils/downloadAudio.js'));
});
describe('downloadAudioWithRetry', () => {
    afterEach(() => {
        jest.clearAllTimers();
        jest.clearAllMocks();
    });
    afterAll(() => {
        jest.useRealTimers();
    });
    it('returns a buffer on success', async () => {
        const logSpy = jest.spyOn(console, 'log').mockImplementation(() => { });
        const promise = downloadAudioWithRetry('http://example.com/audio');
        await jest.runAllTimersAsync();
        const buf = await promise;
        expect(Buffer.isBuffer(buf)).toBe(true);
        logSpy.mockRestore();
    });
    it('retries once on failure then succeeds', async () => {
        const logSpy = jest.spyOn(console, 'log').mockImplementation(() => { });
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const original = Buffer.from;
        const spy = jest.spyOn(Buffer, 'from');
        spy
            .mockImplementationOnce(() => {
            throw new Error('fail first');
        })
            .mockImplementation((...args) => original(...args));
        const promise = downloadAudioWithRetry('http://example.com/audio');
        await jest.runAllTimersAsync();
        const buf = await promise;
        expect(buf.toString()).toBe('dummy audio binary');
        spy.mockRestore();
        logSpy.mockRestore();
        warnSpy.mockRestore();
    });
    it('throws after exceeding retries', async () => {
        jest.useRealTimers();
        envMock.env.downloadMaxRetries = 0;
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        const spy = jest.spyOn(Buffer, 'from').mockImplementation(() => {
            throw new Error('fail always');
        });
        const promise = downloadAudioWithRetry('http://example.com/audio');
        let caught;
        try {
            await promise;
        }
        catch (err) {
            caught = err;
        }
        expect(caught).toBeInstanceOf(Error);
        expect(caught.message).toBe('Failed to download audio after retries');
        spy.mockRestore();
        warnSpy.mockRestore();
        errorSpy.mockRestore();
        envMock.env.downloadMaxRetries = 1;
        jest.useFakeTimers();
    });
});
