import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { registerSocket } from './websocket/hub.js';
import { startExpireReservationsJob } from './jobs/expireReservations.js';
import { startReminderJob } from './jobs/sendReminders.js';
import { startNoShowCheckJob } from './jobs/noShowCheck.js';
import { User } from './models/User.js';
import { runSeed } from './scripts/seedData.js';
import { ensureArturUser } from './scripts/ensureArtur.js';
import { checkOllamaConnection, getAiProviderLabel } from './ai/modelProvider.js';

const app = express();
const server = http.createServer(app);

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api', apiRoutes);
app.use(errorHandler);

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  if (!token) {
    ws.close(4001, 'Unauthorized');
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const businessId = payload.businessId;
    if (!businessId && payload.role !== 'super_admin') {
      ws.close(4003, 'No business');
      return;
    }
    if (businessId) {
      registerSocket(businessId, ws);
    }
    ws.send(JSON.stringify({ type: 'connected' }));
  } catch {
    ws.close(4001, 'Invalid token');
  }
});

async function main() {
  await connectDb();

  if (env.useMemoryDb && (await User.countDocuments()) === 0) {
    await runSeed({ reset: false });
  }
  await ensureArturUser();

  console.log('[ai] Provider:', getAiProviderLabel());
  await checkOllamaConnection();

  startExpireReservationsJob();
  startReminderJob();
  startNoShowCheckJob();

  server.listen(env.port, () => {
    console.log(`[server] http://localhost:${env.port}`);
    console.log(`[server] ws://localhost:${env.port}/ws`);
  });
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
