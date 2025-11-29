import app from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import { startWorkflowWorker } from './workers/workflowWorker.js';
export const startServer = async () => {
    try {
        await connectDb();
        app.listen(env.port, () => {
            console.log(`Server running on http://localhost:${env.port}`);
        });
        // Kick off workflow worker after DB connection
        startWorkflowWorker();
    }
    catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
};
if (process.env.NODE_ENV !== 'test') {
    void startServer();
}
