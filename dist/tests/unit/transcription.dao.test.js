describe('transcription.dao', () => {
    let createTranscriptionDoc;
    let findTranscriptionById;
    let findAllTranscriptions;
    let deleteTranscriptionById;
    let findTranscriptionsSince;
    let findPendingWorkflows;
    let updateWorkflowStatus;
    let resetMemory;
    beforeEach(async () => {
        jest.resetModules();
        jest.clearAllMocks();
        const dao = await import('../../src/dao/transcription.dao.js');
        createTranscriptionDoc = dao.createTranscriptionDoc;
        findTranscriptionById = dao.findTranscriptionById;
        findAllTranscriptions = dao.findAllTranscriptions;
        deleteTranscriptionById = dao.deleteTranscriptionById;
        findTranscriptionsSince = dao.findTranscriptionsSince;
        findPendingWorkflows = dao.findPendingWorkflows;
        updateWorkflowStatus = dao.updateWorkflowStatus;
        resetMemory = dao.__resetTranscriptionMemory;
        resetMemory();
    });
    describe('database-backed paths (non-test env)', () => {
        const originalEnv = process.env.NODE_ENV;
        beforeEach(() => {
            process.env.NODE_ENV = 'development';
            jest.resetModules();
        });
        afterAll(() => {
            process.env.NODE_ENV = originalEnv;
        });
        it('calls mongoose model methods', async () => {
            const model = await import('../../src/models/transcription.model.js');
            const createMock = jest.fn().mockResolvedValue({ _id: { toString: () => 'id' } });
            const findByIdMock = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
            const findChain = {
                sort: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValue([]),
            };
            const findMock = jest.fn().mockReturnValue(findChain);
            const findByIdAndDeleteMock = jest
                .fn()
                .mockReturnValue({ exec: jest.fn().mockResolvedValue(undefined) });
            const findByIdAndUpdateMock = jest
                .fn()
                .mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: 'id2' }) });
            model.TranscriptionModel.create = createMock;
            model.TranscriptionModel.findById = findByIdMock;
            model.TranscriptionModel.find = findMock;
            model.TranscriptionModel.findByIdAndDelete = findByIdAndDeleteMock;
            model.TranscriptionModel.findByIdAndUpdate = findByIdAndUpdateMock;
            const dao = await import('../../src/dao/transcription.dao.js');
            await dao.createTranscriptionDoc({ audioUrl: 'x', transcription: 'y' });
            await dao.findTranscriptionById('id');
            await dao.findAllTranscriptions();
            await dao.deleteTranscriptionById('id');
            await dao.findTranscriptionsSince(new Date());
            await dao.findPendingWorkflows();
            await dao.updateWorkflowStatus('id', 'review', { note: 'n', by: 'b' });
            await dao.updateWorkflowStatus('id', 'approved');
            expect(createMock).toHaveBeenCalled();
            expect(findByIdMock).toHaveBeenCalled();
            expect(findMock).toHaveBeenCalled();
            expect(findByIdAndDeleteMock).toHaveBeenCalled();
            expect(findByIdAndUpdateMock).toHaveBeenCalled();
        });
    });
    it('creates a transcription document', async () => {
        const result = await createTranscriptionDoc({
            audioUrl: 'url',
            transcription: 'text',
            source: 'azure',
        });
        expect(result.audioUrl).toBe('url');
        expect(result.transcription).toBe('text');
        expect(result.source).toBe('azure');
        expect(typeof result._id.toString()).toBe('string');
    });
    it('finds by id', async () => {
        const created = await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        const res = await findTranscriptionById(created._id.toString());
        expect(res?.audioUrl).toBe('a');
    });
    it('finds all', async () => {
        await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        await createTranscriptionDoc({ audioUrl: 'b', transcription: 't2' });
        const res = await findAllTranscriptions();
        expect(res.length).toBe(2);
    });
    it('deletes by id', async () => {
        const doc = await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        await deleteTranscriptionById(doc._id.toString());
        const res = await findTranscriptionById(doc._id.toString());
        expect(res).toBeNull();
    });
    it('finds since date', async () => {
        const oldDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
        await createTranscriptionDoc({ audioUrl: 'old', transcription: 't', createdAt: oldDate });
        await createTranscriptionDoc({ audioUrl: 'new', transcription: 't2' });
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const res = await findTranscriptionsSince(cutoff);
        expect(res).toHaveLength(1);
        expect(res[0].audioUrl).toBe('new');
    });
    it('finds pending workflows with limit', async () => {
        const first = await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        await createTranscriptionDoc({ audioUrl: 'b', transcription: 't2' });
        await updateWorkflowStatus(first._id.toString(), 'approved');
        const res = await findPendingWorkflows(5);
        expect(res.every((r) => r.status === 'pending')).toBe(true);
        expect(res).toHaveLength(1);
    });
    it('updates workflow status and returns updated document', async () => {
        const doc = await createTranscriptionDoc({ audioUrl: 'a', transcription: 't' });
        const res = await updateWorkflowStatus(doc._id.toString(), 'review', { note: 'n', by: 'user' });
        expect(res?.status).toBe('review');
        expect(res?.reviewNotes).toBe('n');
        expect(res?.reviewer).toBe('user');
        expect(res?.statusHistory?.length).toBeGreaterThan(0);
    });
    it('returns null when updating missing doc', async () => {
        const res = await updateWorkflowStatus('missing', 'approved');
        expect(res).toBeNull();
    });
    it('initializes status history when undefined', async () => {
        const doc = await createTranscriptionDoc({ audioUrl: 'c', transcription: 't3' });
        doc.statusHistory = undefined;
        const updated = await updateWorkflowStatus(doc._id.toString(), 'pending');
        expect(updated?.statusHistory?.length).toBe(1);
    });
    it('noop reset in non-test env', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';
        jest.resetModules();
        const dao = await import('../../src/dao/transcription.dao.js');
        expect(dao.__resetTranscriptionMemory()).toBeUndefined();
        process.env.NODE_ENV = originalEnv;
    });
});
export {};
