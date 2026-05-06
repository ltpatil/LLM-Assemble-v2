import express from 'express';
import { overrideConfigHandler } from '../../controllers/config.controller';
import { requestValidator } from '../../validators/requestValidator';
import { configOverrideSchema } from '../../validators/aggregate.schema';
import { verifyApiKey } from '../../middleware/auth.middleware';

const configRouter = express.Router();

configRouter.post('/override', verifyApiKey, requestValidator(configOverrideSchema), overrideConfigHandler);

export default configRouter;
