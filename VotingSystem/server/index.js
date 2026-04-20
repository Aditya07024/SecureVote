import 'dotenv/config';
import http from 'http';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { Server } from 'socket.io';
import path from 'path';
import { pool } from './config/db.js';
import initSchema from './config/initSchema.js';
import redis from './config/redis.js';
import adminRoutes from './routes/admin.js';
import auditRoutes from './routes/audit.js';
import authRoutes from './routes/auth.js';
import partyRoutes from './routes/party.js';
import partyMemberRoutes from './routes/partyMember.js';
import voteRoutes from './routes/vote.js';
import candidateRoutes from './routes/candidate.js';
import campaignRoutes from './routes/campaign.js';
import electionRoutes from './routes/elections.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('join:election', (electionId) => {
    socket.join(`election:${electionId}`);
  });

  socket.on('leave:election', (electionId) => {
    socket.leave(`election:${electionId}`);
  });
});

app.set('io', io);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/vote', voteRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/party', partyRoutes);
app.use('/api/party-members', partyMemberRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/campaign', campaignRoutes);
app.use('/api/elections', electionRoutes);

app.use((err, _req, res, _next) => {
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    success: false,
    error: err.message,
    code: statusCode,
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await pool.query('SELECT 1');
  await initSchema();

  try {
    await redis.connect();
    await redis.ping();
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }

    console.warn(`[${new Date().toISOString()}] [warn] Redis unavailable, continuing in development mode`);
  }

  server.listen(PORT, () => {
    console.log(`🚀 CivicChain server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error(`[${new Date().toISOString()}] [error] Startup failed: ${error.message}`);
  process.exit(1);
});

export { io };
