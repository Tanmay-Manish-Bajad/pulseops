import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import serviceRoutes from './routes/serviceRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
      status: 'ok',
      dbState: states[mongoose.connection.readyState] || 'unknown',
    });
  });

  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/incidents', incidentRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
