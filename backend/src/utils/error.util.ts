import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.error';
import logger from '../config/logger.config';

export function appErrorHandler(err: AppError | Error, _req: Request, res: Response, _next: NextFunction): void {
    const statusCode = 'statusCode' in err ? err.statusCode : 500;
    const message = err.message || 'Something went wrong';

    logger.error(message, { statusCode, stack: (err as Error).stack });

    res.status(statusCode).json({
        success: false,
        message,
    });
}
