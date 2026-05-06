import express from 'express';
import aggregateRouter from './aggregate.router';
import historyRouter from './history.router';
import cacheRouter from './cache.router';
import configRouter from './config.router';

const v1Router = express.Router();

v1Router.use('/aggregate', aggregateRouter);
v1Router.use('/history', historyRouter);
v1Router.use('/cache', cacheRouter);
v1Router.use('/config', configRouter);

export default v1Router;
