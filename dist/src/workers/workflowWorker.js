import { findPendingWorkflows, updateWorkflowStatus } from '../dao/transcription.dao.js';
let running = false;
export const startWorkflowWorker = (intervalMs = 5000) => {
    if (running)
        return;
    running = true;
    console.log('Workflow worker started, intervalMs=', intervalMs);
    const loop = async () => {
        try {
            const pending = await findPendingWorkflows(5);
            for (const item of pending) {
                try {
                    // Move to review (sets reviewedAt and reviewer if provided)
                    await updateWorkflowStatus(item._id.toString(), 'review', { note: 'auto-reviewed', by: 'workflow-worker' });
                    // Simulated review delay
                    await new Promise((r) => setTimeout(r, 1000));
                    // Approve
                    await updateWorkflowStatus(item._id.toString(), 'approved', { note: 'auto-approved', by: 'workflow-worker' });
                }
                catch (err) {
                    console.error('Error processing workflow item', item._id.toString(), err);
                }
            }
        }
        catch (err) {
            console.error('Workflow worker loop error:', err);
        }
    };
    // Run immediately and then at interval
    loop();
    const handle = setInterval(loop, intervalMs);
    // Return a stop function
    return () => {
        clearInterval(handle);
        running = false;
        console.log('Workflow worker stopped');
    };
};
