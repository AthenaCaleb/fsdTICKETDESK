import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import swaggerUiExpress from 'swagger-ui-express';

import config from './config/index.js';
import httpLogger from './middlewares/httpLogger.js';
import errorHandler from './middlewares/errorHandler.js';
import notFound from './middlewares/notFound.js';
import routes from './routes/index.js';
import swaggerSpec from './docs/swagger.config.js';

const app = express();

if (config.trustProxy) {
  app.set('trust proxy', config.trustProxy);
}

// Security headers on every response.
app.use(helmet());

// CORS is driven entirely by FRONTEND_ORIGIN so the same image works across
// environments without a code change.
app.use(cors(config.cors));

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Strips any key starting with `$` or containing `.` from req.body/query/params
// to prevent MongoDB operator injection via user-supplied input.
app.use(mongoSanitize());

app.use(httpLogger);

app.use('/api-docs', swaggerUiExpress.serve, swaggerUiExpress.setup(swaggerSpec));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
