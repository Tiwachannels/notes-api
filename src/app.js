import express from 'express';
import { registerMiddleware } from './config/middleware.js';
import { errorHandler, notFound } from './middlewares/errorMiddleware.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import routes from './routes/index.js';
import { sendSuccess } from './utils/response.js';

const app = express();
registerMiddleware(app);

//Used by the hosting platform to check that the server is alive
app.get('/health', (req, res) =>
  sendSuccess(res, { message: 'OK', data: { uptimeSeconds: Math.round(process.uptime()) } }),
);

app.use('/api/v1', apiLimiter, routes);

//Always last: the 404 handler first, then the error handler.
app.use(notFound);
app.use(errorHandler);

export default app;
