import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './utils/initDb.js';
import { startMonitoringService } from './services/monitoringService.js';
import positionRoutes from './routes/positions.js';
import thesisRoutes from './routes/thesis.js';
import analysisRoutes from './routes/analysis.js';
import marketDataRoutes from './routes/marketData.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/positions', positionRoutes);
app.use('/api/thesis', thesisRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/market', marketDataRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'An unexpected error occurred',
      code: err.code || 'INTERNAL_ERROR'
    }
  });
});

// Initialize and start
async function start() {
  try {
    // Initialize database
    initializeDatabase();
    console.log('Database initialized');

    // Start monitoring service (only during market hours)
    startMonitoringService();
    console.log('Monitoring service started');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
