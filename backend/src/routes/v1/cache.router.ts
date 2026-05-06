import express from 'express';
import { clearCacheHandler } from '../../controllers/cache.controller';
import { verifyApiKey } from '../../middleware/auth.middleware';

const cacheRouter = express.Router();

cacheRouter.post('/clear', verifyApiKey, clearCacheHandler);

export default cacheRouter;
