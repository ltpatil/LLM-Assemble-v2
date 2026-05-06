import express from 'express';
import { getHistoryHandler, deleteHistoryHandler } from '../../controllers/history.controller';
import { verifyApiKey } from '../../middleware/auth.middleware';

const historyRouter = express.Router();

historyRouter.get('/', verifyApiKey, getHistoryHandler);
historyRouter.delete('/:id', verifyApiKey, deleteHistoryHandler);

export default historyRouter;
