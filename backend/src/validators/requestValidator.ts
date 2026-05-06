import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger.config';

export function requestValidator(schema: z.ZodType) {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            logger.info('Validating request body');
            await schema.parseAsync(req.body);
            logger.info('Request body validated');
            next();
        } catch (error) {
            logger.warn('Invalid request body', { error });
            res.status(422).json({
                success: false,
                message: 'Invalid request body',
                error,
            });
        }
    };
}
