import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { serverConfig } from './config';
import apiRouter from './routes/index.router';
import { appErrorHandler } from './utils/error.util';
import { attachCorrelationId } from './utils/correlation.util';
import logger from './config/logger.config';
import prisma from './db/client';
import { loadEmbeddingModel } from './services/embedding.service';
import { loadSentimentModel } from './services/sentiment.service';
import { loadNLIModel } from './services/nli.service';
import { nliConfig } from './config/models.config';

const app = express();

app.use(helmet());
app.use(cors({
    origin: serverConfig.ALLOWED_ORIGINS,
    credentials: true,
}));
app.use(express.json());

app.use(attachCorrelationId);

const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
});
app.use('/api', limiter);

app.get('/', (_req, res) => {
    res.json({ status: 'LLMASSEMBLE API is running', version: '2.0.0' });
});

app.use('/api', apiRouter);

app.use(appErrorHandler);

const httpServer = http.createServer(app);

async function bootstrap() {
    await prisma.$connect();
    logger.info('Database connected');

    logger.info('Pre-loading ML models...');
    await loadEmbeddingModel();
    await loadSentimentModel();

    if (nliConfig.USE_NLI) {
        await loadNLIModel();
    }

    logger.info('ML models loaded');

    httpServer.listen(serverConfig.PORT, () => {
        logger.info(`LLMASSEMBLE server running at http://127.0.0.1:${serverConfig.PORT}`);
    });
}

async function shutdown(signal: string) {
    logger.info(`${signal} received, shutting down gracefully...`);
    httpServer.close();
    await prisma.$disconnect();
    process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

bootstrap().catch(err => {
    logger.error(`Failed to start server: ${err}`);
    process.exit(1);
});
