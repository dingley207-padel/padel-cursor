import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:8081',
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
import authRoutes from './routes/auth';
import communityRoutes from './routes/communities';
app.use('/api/auth', authRoutes);
app.use('/api/communities', communityRoutes);
import sessionRoutes from './routes/sessions';
import chatRoutes from './routes/chat';
import templateRoutes from './routes/session-templates';
import announcementRoutes from './routes/announcements';
import friendshipRoutes from './routes/friendships';
app.use('/api/sessions', sessionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/session-templates', templateRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/friendships', friendshipRoutes);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

