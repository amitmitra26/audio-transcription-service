import { TranscriptionModel } from '../models/transcription.model.js';
const isTestEnv = process.env.NODE_ENV === 'test';
const memoryStore = [];
const makeId = () => {
    const id = Math.random().toString(36).slice(2);
    return { toString: () => id };
};
/**
 * Data Access Object (DAO) for transcription documents.
 * Keeps all direct DB access in one place so services/controllers remain decoupled.
 */
export const createTranscriptionDoc = async (payload) => {
    if (isTestEnv) {
        const doc = {
            _id: makeId(),
            audioUrl: payload.audioUrl,
            transcription: payload.transcription,
            source: payload.source,
            status: 'pending',
            statusHistory: [],
            createdAt: payload.createdAt ?? new Date(),
        };
        memoryStore.push(doc);
        return doc;
    }
    const doc = await TranscriptionModel.create({
        audioUrl: payload.audioUrl,
        transcription: payload.transcription,
        source: payload.source,
        createdAt: payload.createdAt ?? new Date(),
    });
    return doc;
};
export const findTranscriptionById = async (id) => {
    if (isTestEnv) {
        return memoryStore.find((d) => d._id.toString() === id) ?? null;
    }
    return TranscriptionModel.findById(id).exec();
};
export const findAllTranscriptions = async () => {
    if (isTestEnv) {
        return [...memoryStore];
    }
    return TranscriptionModel.find().exec();
};
export const deleteTranscriptionById = async (id) => {
    if (isTestEnv) {
        const idx = memoryStore.findIndex((d) => d._id.toString() === id);
        if (idx >= 0)
            memoryStore.splice(idx, 1);
        return;
    }
    await TranscriptionModel.findByIdAndDelete(id).exec();
};
export const findTranscriptionsSince = async (date) => {
    if (isTestEnv) {
        return memoryStore.filter((d) => d.createdAt >= date).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return TranscriptionModel.find({ createdAt: { $gte: date } }).sort({ createdAt: -1 }).exec();
};
export const findPendingWorkflows = async (limit = 10) => {
    if (isTestEnv) {
        return memoryStore
            .filter((d) => d.status === 'pending')
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
            .slice(0, limit);
    }
    return TranscriptionModel.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(limit).exec();
};
export const updateWorkflowStatus = async (id, status, opts) => {
    if (isTestEnv) {
        const doc = memoryStore.find((d) => d._id.toString() === id);
        if (!doc)
            return null;
        doc.status = status;
        doc.statusHistory = doc.statusHistory ?? [];
        doc.statusHistory.push({ status, at: new Date(), note: opts?.note, by: opts?.by });
        if (status === 'review') {
            doc.reviewNotes = opts?.note;
            doc.reviewer = opts?.by;
            doc.reviewedAt = new Date();
        }
        if (status === 'approved') {
            doc.approvedAt = new Date();
        }
        return doc;
    }
    const update = {
        $set: { status },
        $push: { statusHistory: { status, at: new Date(), note: opts?.note, by: opts?.by } },
    };
    if (status === 'review') {
        update.$set.reviewedAt = new Date();
        if (opts?.note)
            update.$set.reviewNotes = opts.note;
        if (opts?.by)
            update.$set.reviewer = opts.by;
    }
    if (status === 'approved') {
        update.$set.approvedAt = new Date();
    }
    return TranscriptionModel.findByIdAndUpdate(id, update, { new: true }).exec();
};
// Test-only helper to clear in-memory store
export const __resetTranscriptionMemory = () => {
    if (!isTestEnv)
        return;
    memoryStore.length = 0;
};
