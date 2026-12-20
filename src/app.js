import fs from 'node:fs';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { YAML } from 'yaml';
import { registerMiddleware } from './config/middleware.js';
import { isDatabaseReady } from './config/db.js';
import { csrfGuard } from './middlewares/csrfGuards.js';
import { errorHandler, notFound } from './middlewares/errorMiddleware.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import routes from './routes/index.js';
import { AppError } from './utils/AppError.js';
import { sendSuccess } from './utils/response.js';

const app = express();
registerMiddleware(app);
app.use(csrfGuard); // after the cookie parser and before any route that changes data

// Liveness: "is the process running?" The host restarts the app if this stops answering.
app.get('/health', (req, res) =>
  sendSuccess(res, { message: 'OK', data: { uptimeSeconds: Math.round(process.uptime()) } }),
);

// Readiness: "can the app do its job?" Without a database connection it cannot,
// so answer 503 (service unavailable)
// A load balancer uses this to stop sending visitors to an instance that is not ready.
app.get('/ready', (req, res) => {
  if (!isDatabaseReady()) throw new AppError('Database is not connected', 503);
  return sendSuccess(res, { message: 'Ready' });
});

// Interactive documentation, built from docs/api-spec.yaml.
// Open http://localhost:3000/docs
const apiSpec = YAML.parse(fs.readFileSync(new URL('.../docs/api-spec.yaml', import.meta.url), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(apiSpec));

app.use('/api/v1', apiLimiter, routes);

// Always last: the 404 handler first, then the error handler.
app.use(notFound);
app.use(errorHandler);

export default app;
