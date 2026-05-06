import express from 'express';
import { aggregateHandler, aggregateStreamHandler } from '../../controllers/aggregate.controller';
import { requestValidator } from '../../validators/requestValidator';
import { askSchema } from '../../validators/aggregate.schema';
import { verifyApiKey } from '../../middleware/auth.middleware';

const aggregateRouter = express.Router();

aggregateRouter.post('/', verifyApiKey, requestValidator(askSchema), aggregateHandler);
aggregateRouter.post('/stream', verifyApiKey, requestValidator(askSchema), aggregateStreamHandler);

export default aggregateRouter;
