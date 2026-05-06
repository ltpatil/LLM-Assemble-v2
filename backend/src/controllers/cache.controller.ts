import { Request, Response, NextFunction } from 'express';
import { clearCache } from '../services/cache.service';

export async function clearCacheHandler(_req: Request, res: Response, next: NextFunction) {
    try {
        clearCache();
        res.status(200).json({
            success: true,
            message: 'Semantic cache cleared',
        });
    } catch (err) {
        next(err);
    }
}
