import express from 'express';
import morgan from 'morgan';
import transcriptionRoutes from './routes/transcription.routes.js';
import { errorHandler } from './utils/errorHandler.js';

const app = express();

app.use(express.json());
app.use(morgan('dev'));

app.use('/api', transcriptionRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

export default app;
