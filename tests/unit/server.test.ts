import { jest } from '@jest/globals';

describe('server bootstrap', () => {
  it('connects to DB and starts server and worker', async () => {
    jest.resetModules();
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    process.env.PORT = '4000';

    const appModule = await import('../../src/app.js');
    const listenMock = jest.fn((_port: number, cb: () => void) => {
      cb();
      return { close: jest.fn() };
    });
    (appModule as any).default.listen = listenMock;

    const dbModule = await import('../../src/config/db.js');
    jest.spyOn(dbModule, 'connectDb').mockResolvedValue(undefined as never);

    const workerModule = await import('../../src/workers/workflowWorker.js');
    jest.spyOn(workerModule, 'startWorkflowWorker').mockImplementation(() => {});

    const envModule = await import('../../src/config/env.js');
    envModule.env.port = 4000;

    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const { startServer } = await import('../../src/server.js');
    await startServer();

    expect(dbModule.connectDb).toHaveBeenCalled();
    expect(listenMock).toHaveBeenCalledWith(4000, expect.any(Function));
    expect(workerModule.startWorkflowWorker).toHaveBeenCalled();
    expect(exitSpy).not.toHaveBeenCalled();
    exitSpy.mockRestore();
    process.env.NODE_ENV = originalEnv;
  });

  it('logs and exits on startup failure', async () => {
    jest.resetModules();
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    const appModule = await import('../../src/app.js');
    (appModule as any).default.listen = jest.fn();
    const dbModule = await import('../../src/config/db.js');
    jest.spyOn(dbModule, 'connectDb').mockRejectedValue(new Error('fail'));
    const workerModule = await import('../../src/workers/workflowWorker.js');
    jest.spyOn(workerModule, 'startWorkflowWorker').mockImplementation(() => {});
    const envModule = await import('../../src/config/env.js');
    envModule.env.port = 4000;

    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { startServer } = await import('../../src/server.js');
    await startServer();

    expect(errorSpy).toHaveBeenCalled();
    expect(exitSpy).toHaveBeenCalledWith(1);
    exitSpy.mockRestore();
    errorSpy.mockRestore();
    process.env.NODE_ENV = originalEnv;
  });

  it('auto starts when not in test environment', async () => {
    jest.resetModules();
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.PORT = '5000';

    const appModule = await import('../../src/app.js');
    const listenMock = jest.fn((_port: number, cb: () => void) => {
      cb();
      return { close: jest.fn() };
    });
    (appModule as any).default.listen = listenMock;

    const dbModule = await import('../../src/config/db.js');
    jest.spyOn(dbModule, 'connectDb').mockResolvedValue(undefined as never);

    const workerModule = await import('../../src/workers/workflowWorker.js');
    jest.spyOn(workerModule, 'startWorkflowWorker').mockImplementation(() => {});

    const envModule = await import('../../src/config/env.js');
    envModule.env.port = 5000;

    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await import('../../src/server.js');
    expect(listenMock).toHaveBeenCalledWith(5000, expect.any(Function));
    expect(exitSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
    exitSpy.mockRestore();
    process.env.NODE_ENV = originalEnv;
  });
});
