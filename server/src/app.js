import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import workoutRoutes from './routes/workouts.js';
import dietRoutes from './routes/diets.js';
import messageRoutes from './routes/messages.js';
import recipeRoutes from './routes/recipes.js';
import forumRoutes from './routes/forum.js';

dotenv.config();

const app = express();

// ✅ Define allowed origins
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5174')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// ✅ CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
};

// ✅ Must be before all routes
app.use(helmet());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // 👈 handles preflight
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/diets', dietRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/forum', forumRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.message === 'Not allowed by CORS' ? 403 : 500);
  res.status(status).json({ error: err.message || 'Server Error' });
});

export default app;

