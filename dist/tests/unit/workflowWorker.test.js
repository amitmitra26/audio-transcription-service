import { jest } from '@jest/globals';
import { createTranscriptionDoc, findTranscriptionById, __resetTranscriptionMemory, } from '../../src/dao/transcription.dao.js';
import { startWorkflowWorker } from '../../src/workers/workflowWorker.js';
describe('workflowWorker', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        __resetTranscriptionMemory();
    });
    afterEach(() => {
        jest.useRealTimers();
    });
    it('processes pending workflows and updates status', async () => {
        const logSpy = jest.spyOn(console, 'log').mockImplementation(() => { });
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        const doc = await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        const stop = startWorkflowWorker(1000);
        await jest.runOnlyPendingTimersAsync();
        await jest.runOnlyPendingTimersAsync();
        const updated = await findTranscriptionById(doc._id.toString());
        expect(updated?.status).toBe('approved');
        expect(updated?.statusHistory?.length).toBeGreaterThanOrEqual(2);
        if (stop)
            stop();
        logSpy.mockRestore();
        errorSpy.mockRestore();
    });
    it('no-ops when already running', () => {
        jest.useFakeTimers();
        const stop = startWorkflowWorker(1000);
        const result = startWorkflowWorker(1000);
        expect(result).toBeUndefined();
        if (stop)
            stop();
        jest.useRealTimers();
    });
    it('logs and continues when update fails', async () => {
        jest.useFakeTimers();
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        const dao = await import('../../src/dao/transcription.dao.js');
        jest.spyOn(dao, 'findPendingWorkflows').mockResolvedValue([
            { _id: { toString: () => 'err-id' } },
        ]);
        jest.spyOn(dao, 'updateWorkflowStatus').mockRejectedValue(new Error('fail update'));
        const stop = startWorkflowWorker(1000);
        await jest.runOnlyPendingTimersAsync();
        await jest.runOnlyPendingTimersAsync();
        expect(errorSpy).toHaveBeenCalled();
        if (stop)
            stop();
        errorSpy.mockRestore();
        jest.useRealTimers();
    });
    it('logs when fetching pending workflows fails', async () => {
        jest.useFakeTimers();
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        const dao = await import('../../src/dao/transcription.dao.js');
        jest.spyOn(dao, 'findPendingWorkflows').mockRejectedValue(new Error('fail fetch'));
        const stop = startWorkflowWorker(1000);
        await jest.runOnlyPendingTimersAsync();
        expect(errorSpy).toHaveBeenCalled();
        if (stop)
            stop();
        errorSpy.mockRestore();
        jest.useRealTimers();
    });
});
