import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRouter } from './routes/auth.js';
import { coursesRouter } from './routes/courses.js';
import { cohortsRouter } from './routes/cohorts.js';
import { paymentsRouter } from './routes/payments.js';
import { sessionsRouter } from './routes/sessions.js';
import { assignmentsRouter } from './routes/assignments.js';
import { quizzesRouter } from './routes/quizzes.js';
import { communityRouter } from './routes/community.js';
import { notificationsRouter } from './routes/notifications.js';
import { certificatesRouter } from './routes/certificates.js';
import { adminRouter } from './routes/admin.js';
import { supportRouter } from './routes/support.js';
import { learningRouter } from './routes/learning.js';

const app = express();
const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });
const port = Number(process.env.PORT ?? 4000);
const webUrl = process.env.WEB_URL ?? 'http://localhost:3000';
const openApiPath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/openapi.yaml');

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: webUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

app.get('/api/openapi.yaml', (_request, response) => response.sendFile(openApiPath));
app.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok', service: 'cohortflow-api', timestamp: new Date().toISOString() });
});
app.get('/api/v1', (_request, response) => {
  response.status(200).json({ data: { name: 'CohortFlow API', version: 'v1' }, message: 'API is running' });
});
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/courses', coursesRouter);
app.use('/api/v1/cohorts', cohortsRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/sessions', sessionsRouter);
app.use('/api/v1/assignments', assignmentsRouter);
app.use('/api/v1/quizzes', quizzesRouter);
app.use('/api/v1/community', communityRouter);
app.use('/api/v1/notifications', notificationsRouter);
app.use('/api/v1/certificates', certificatesRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/support', supportRouter);
app.use('/api/v1/learning', learningRouter);

app.use((_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' } });
});
app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  logger.error({ err: error }, 'Unhandled request error');
  response.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred.' } });
});
app.listen(port, () => logger.info({ port }, 'CohortFlow API listening'));
