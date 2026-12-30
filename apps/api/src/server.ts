import 'dotenv/config';
import pino from 'pino';
import { app } from './app.js';

const port = Number(process.env.PORT ?? 4000);
const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });

app.listen(port, () => logger.info({ port }, 'CohortFlow API listening'));
