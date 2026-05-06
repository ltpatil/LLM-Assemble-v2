import express from 'express';
import v1Router from './v1/index.router';

const apiRouter = express.Router();

apiRouter.use('/', v1Router);

export default apiRouter;
