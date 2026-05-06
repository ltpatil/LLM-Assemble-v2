import { Request, Response, NextFunction } from 'express';
import { setUseNli, setWebSearchFallback, getUseNli, getWebSearchFallback } from '../services/evidence.service';
import { setSkipGemini, getSkipGemini } from '../services/llm.service';
import logger from '../config/logger.config';

export async function overrideConfigHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { use_nli, web_search, skip_gemini } = req.body;
        const changed: Record<string, boolean> = {};

        if (use_nli !== undefined) {
            setUseNli(use_nli);
            changed['USE_NLI'] = getUseNli();
        }

        if (web_search !== undefined) {
            setWebSearchFallback(web_search);
            changed['WEB_SEARCH_FALLBACK'] = getWebSearchFallback();
        }

        if (skip_gemini !== undefined) {
            setSkipGemini(skip_gemini);
            changed['SKIP_GEMINI'] = getSkipGemini();
        }

        logger.info(`Config overridden: ${JSON.stringify(changed)}`);

        res.status(200).json({
            success: true,
            data: { changed },
        });
    } catch (err) {
        next(err);
    }
}
