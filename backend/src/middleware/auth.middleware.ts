import { Request, Response, NextFunction } from 'express';
import { authConfig } from '../config';
import { UnauthorizedError } from '../errors/app.error';

export function verifyApiKey(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        throw new UnauthorizedError('Authorization header is missing');
    }

    if (!authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedError('Invalid Authorization header format');
    }

    const token = authHeader.slice(7).trim();

    if (!token || token !== authConfig.AGGREGATOR_TOKEN) {
        throw new UnauthorizedError('Invalid API Key');
    }

    next();
}
