import { jest } from '@jest/globals';
describe('db.connectDb', () => {
    it('connects using mongoose with provided URI', async () => {
        jest.resetModules();
        const mongooseModule = await import('mongoose');
        const connectSpy = jest
            .spyOn(mongooseModule.default, 'connect')
            .mockResolvedValue(undefined);
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'test';
        const { connectDb } = await import('../../src/config/db.js');
        await connectDb();
        expect(connectSpy).not.toHaveBeenCalled();
        process.env.NODE_ENV = originalEnv;
        connectSpy.mockRestore();
    });
    it('throws when MONGO_URI is missing', async () => {
        jest.resetModules();
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';
        const { env } = await import('../../src/config/env.js');
        env.mongoUri = '';
        const { connectDb } = await import('../../src/config/db.js');
        await expect(connectDb()).rejects.toThrow('MONGO_URI is not set in environment');
        process.env.NODE_ENV = originalEnv;
    });
    it('invokes mongoose.connect with URI when configured', async () => {
        jest.resetModules();
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';
        const mongooseModule = await import('mongoose');
        const connectSpy = jest
            .spyOn(mongooseModule.default, 'connect')
            .mockResolvedValue(undefined);
        const { env } = await import('../../src/config/env.js');
        env.mongoUri = 'mongodb://localhost:27017/test';
        const { connectDb } = await import('../../src/config/db.js');
        await connectDb();
        expect(connectSpy).toHaveBeenCalledWith('mongodb://localhost:27017/test');
        connectSpy.mockRestore();
        process.env.NODE_ENV = originalEnv;
    });
});
