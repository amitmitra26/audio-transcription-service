import { jest } from '@jest/globals';
import { createTranscription, fetchRecentTranscriptions, createAzureTranscription, } from '../../src/services/transcription.service.js';
import { downloadAudioWithRetry } from '../../src/utils/downloadAudio.js';
import { createTranscriptionDoc, findTranscriptionsSince, } from '../../src/dao/transcription.dao.js';
import { transcribeWithAzure } from '../../src/integrations/azureIntegration.js';
jest.mock('../../src/utils/downloadAudio.js');
jest.mock('../../src/dao/transcription.dao.js');
jest.mock('../../src/integrations/azureIntegration.js');
describe('transcription.service', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });
    describe('createTranscription', () => {
        it('downloads audio, persists transcription, and returns id', async () => {
            downloadAudioWithRetry.mockResolvedValue(Buffer.from('audio'));
            createTranscriptionDoc.mockResolvedValue({
                _id: { toString: () => 'abc123' },
            });
            const result = await createTranscription({ audioUrl: 'http://example.com/audio.mp3' });
            expect(downloadAudioWithRetry).toHaveBeenCalledWith('http://example.com/audio.mp3');
            expect(createTranscriptionDoc).toHaveBeenCalledWith({
                audioUrl: 'http://example.com/audio.mp3',
                transcription: 'transcribed text',
            });
            expect(result).toEqual({ id: 'abc123' });
        });
    });
    describe('fetchRecentTranscriptions', () => {
        it('fetches records from the last 30 days and maps them', async () => {
            const now = new Date('2024-02-01T00:00:00Z').getTime();
            jest.spyOn(Date, 'now').mockReturnValue(now);
            const docs = [
                {
                    _id: { toString: () => 'id1' },
                    audioUrl: 'a',
                    transcription: 't1',
                    createdAt: new Date('2024-01-30T00:00:00Z'),
                },
            ];
            findTranscriptionsSince.mockResolvedValue(docs);
            const result = await fetchRecentTranscriptions();
            const expectedCutoff = new Date(now - 30 * 24 * 60 * 60 * 1000);
            expect(findTranscriptionsSince).toHaveBeenCalledWith(expectedCutoff);
            expect(result).toEqual([
                {
                    id: 'id1',
                    audioUrl: 'a',
                    transcription: 't1',
                    createdAt: new Date('2024-01-30T00:00:00Z'),
                },
            ]);
        });
    });
    describe('createAzureTranscription', () => {
        it('invokes azure integration, persists, and returns id', async () => {
            const audioBuffer = Buffer.from('audio');
            downloadAudioWithRetry.mockResolvedValue(audioBuffer);
            transcribeWithAzure.mockResolvedValue('[mock-azure] hi');
            createTranscriptionDoc.mockResolvedValue({
                _id: { toString: () => 'azure-id' },
            });
            const result = await createAzureTranscription({
                audioUrl: 'http://example.com/audio.wav',
                locale: 'en-US',
            });
            expect(downloadAudioWithRetry).toHaveBeenCalledWith('http://example.com/audio.wav');
            expect(transcribeWithAzure).toHaveBeenCalledWith(audioBuffer, 'en-US');
            expect(createTranscriptionDoc).toHaveBeenCalledWith({
                audioUrl: 'http://example.com/audio.wav',
                transcription: '[mock-azure] hi',
                source: 'azure-mock',
            });
            expect(result).toEqual({ id: 'azure-id' });
        });
        it('throws when audioUrl is missing', async () => {
            await expect(createAzureTranscription({ audioUrl: '' })).rejects.toThrow('audioUrl is required');
        });
    });
});
