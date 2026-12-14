import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { openapi } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middleware/error';
import { apiLimiter } from './middleware/rateLimit';
import { v1 } from './routes/v1';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGINS, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '300kb' }));
  app.use(cookieParser());

  app.get('/api/openapi.json', (_req, res) => { res.json(openapi); });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi as any, { customSiteTitle: 'Udvexa API' }));
  app.use('/api/v1', apiLimiter, v1);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
