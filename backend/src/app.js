import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import faultRoutes from './routes/faults.routes.js';
import incidentRoutes from './routes/incidents.routes.js';
import technicianRoutes from './routes/technicians.routes.js';
import notificationRoutes from './routes/notifications.routes.js';
import deviceRoutes from './routes/devices.routes.js';
import miscRoutes from './routes/misc.routes.js';
import publicRoutes from './routes/public.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

export function createApp() {
  const app = express();
  // Behind the hosting proxy, req.ip is the visitor's address, which the guest rate limit counts by.
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        callback(null, false);
      },
    })
  );
  app.use(express.json({ limit: '2mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev')); // keep automated test output readable

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/faults', faultRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/technicians', technicianRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/devices', deviceRoutes);
  app.use('/api', miscRoutes);

  // The 404 and error handlers go last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
