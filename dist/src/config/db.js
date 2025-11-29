import mongoose from 'mongoose';
import { env } from './env.js';
export const connectDb = async () => {
    if (process.env.NODE_ENV === 'test') {
        console.log('Skipping MongoDB connection in test environment');
        return;
    }
    if (!env.mongoUri) {
        throw new Error('MONGO_URI is not set in environment');
    }
    await mongoose.connect(env.mongoUri);
    console.log('Connected to MongoDB:', env.mongoUri);
};
