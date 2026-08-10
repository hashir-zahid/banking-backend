import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { apiLimiter } from './middlewares/rateLimiterMiddleware.js';
import { notFound, errorHandler } from './middlewares/errorMiddleware.js';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import accountRoutes from './routes/accountRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();

// Security & Body Parsing
app.use(cors());
app.use(helmet());
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));

// Rate Limiter
app.use('/api', apiLimiter);

// Base Route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'Banking API (PKR) is running properly' });
});

// Mount Application Endpoints
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/admin', adminRoutes);

// Error Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;