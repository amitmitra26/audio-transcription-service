import { jest } from '@jest/globals';
import { postTranscription } from '../src/controllers/transcription.controller.js';
import { createTranscription } from '../src/services/transcription.service.js';
jest.mock('../src/services/transcription.service.js', () => ({
    createTranscription: jest.fn(),
}));
const makeRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};
describe('POST /api/transcription', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });
    it('creates a transcription from the provided audioUrl', async () => {
        createTranscription.mockResolvedValue({ id: 'mock-id' });
        const res = makeRes();
        const next = jest.fn();
        await postTranscription({ body: { audioUrl: 'sample-audio' } }, res, next);
        expect(createTranscription).toHaveBeenCalledWith({ audioUrl: 'sample-audio' });
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ id: 'mock-id' });
        expect(next).not.toHaveBeenCalled();
    });
    it('returns 400 when audioUrl is missing', async () => {
        const res = makeRes();
        const next = jest.fn();
        await postTranscription({ body: {} }, res, next);
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });
});
