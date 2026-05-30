import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 4000,
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bookinagent',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  aiProvider: (process.env.AI_PROVIDER || 'ollama').toLowerCase(),
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1',
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3.2',
  ollamaApiKey: process.env.OLLAMA_API_KEY || 'ollama',
  reservationTtlMinutes: Number(process.env.RESERVATION_TTL_MINUTES) || 15,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || 'whsec_dev',
};
