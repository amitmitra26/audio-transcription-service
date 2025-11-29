import { jest } from '@jest/globals';
import { postTranscription, getRecentTranscriptions, postAzureTranscription, } from '../../src/controllers/transcription.controller.js';
import { createTranscription, fetchRecentTranscriptions, createAzureTranscription, } from '../../src/services/transcription.service.js';
jest.mock('../../src/services/transcription.service.js');
const createMockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};
describe('transcription.controller', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });
    describe('postTranscription', () => {
        it('returns 400 when audioUrl is missing', async () => {
            const res = createMockRes();
            const next = jest.fn();
            await postTranscription({ body: {} }, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ id: '' });
            expect(next).not.toHaveBeenCalled();
        });
        it('delegates to service and returns 201 with id', async () => {
            createTranscription.mockResolvedValue({ id: 'abc123' });
            const res = createMockRes();
            const next = jest.fn();
            await postTranscription({ body: { audioUrl: 'audio.mp3' } }, res, next);
            expect(createTranscription).toHaveBeenCalledWith({ audioUrl: 'audio.mp3' });
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({ id: 'abc123' });
            expect(next).not.toHaveBeenCalled();
        });
        it('passes errors to next', async () => {
            const error = new Error('boom');
            createTranscription.mockRejectedValue(error);
            const res = createMockRes();
            const next = jest.fn();
            await postTranscription({ body: { audioUrl: 'audio.mp3' } }, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });
    describe('getRecentTranscriptions', () => {
        it('returns 200 with results from service', async () => {
            fetchRecentTranscriptions.mockResolvedValue([
                { id: '1', audioUrl: 'a', transcription: 't', createdAt: new Date() },
            ]);
            const res = createMockRes();
            const next = jest.fn();
            await getRecentTranscriptions({}, res, next);
            expect(fetchRecentTranscriptions).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith([
                { id: '1', audioUrl: 'a', transcription: 't', createdAt: expect.any(Date) },
            ]);
            expect(next).not.toHaveBeenCalled();
        });
        it('passes errors to next', async () => {
            const error = new Error('list fail');
            fetchRecentTranscriptions.mockRejectedValue(error);
            const res = createMockRes();
            const next = jest.fn();
            await getRecentTranscriptions({}, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });
    describe('postAzureTranscription', () => {
        it('returns 400 when audioUrl is missing', async () => {
            const res = createMockRes();
            const next = jest.fn();
            await postAzureTranscription({ body: {} }, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ message: 'audioUrl is required' });
            expect(next).not.toHaveBeenCalled();
        });
        it('delegates to azure service and returns 201 with id', async () => {
            createAzureTranscription.mockResolvedValue({ id: 'azure-1' });
            const res = createMockRes();
            const next = jest.fn();
            await postAzureTranscription({ body: { audioUrl: 'audio.wav', locale: 'en-US' } }, res, next);
            expect(createAzureTranscription).toHaveBeenCalledWith({
                audioUrl: 'audio.wav',
                locale: 'en-US',
            });
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({ id: 'azure-1' });
            expect(next).not.toHaveBeenCalled();
        });
        it('passes errors to next', async () => {
            const error = new Error('azure fail');
            createAzureTranscription.mockRejectedValue(error);
            const res = createMockRes();
            const next = jest.fn();
            await postAzureTranscription({ body: { audioUrl: 'audio.wav', locale: 'en-US' } }, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });
});
