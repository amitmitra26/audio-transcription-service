import { Schema, model } from 'mongoose';
const transcriptionSchema = new Schema({
    audioUrl: { type: String, required: true },
    transcription: { type: String, required: true },
    source: { type: String, required: false },
    // Workflow fields
    status: {
        type: String,
        enum: ['pending', 'review', 'approved', 'rejected'],
        required: true,
        default: 'pending',
    },
    statusHistory: {
        type: [
            {
                status: { type: String },
                at: { type: Date },
                note: { type: String },
                by: { type: String },
            },
        ],
        default: [],
    },
    reviewer: { type: String, required: false },
    reviewNotes: { type: String, required: false },
    reviewedAt: { type: Date, required: false },
    approvedAt: { type: Date, required: false },
    createdAt: { type: Date, required: true, default: () => new Date() },
}, {
    collection: 'transcriptions',
});
export const TranscriptionModel = model('Transcription', transcriptionSchema);
