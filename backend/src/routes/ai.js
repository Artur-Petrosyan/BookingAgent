import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getAiProviderLabel, checkOllamaConnection } from '../ai/modelProvider.js';
import { env } from '../config/env.js';

const router = Router();

router.use(authenticate);

router.get(
  '/status',
  asyncHandler(async (req, res) => {
    let ollamaReachable = null;
    if (env.aiProvider === 'ollama') {
      ollamaReachable = await checkOllamaConnection();
    }

    res.json({
      provider: env.aiProvider,
      label: getAiProviderLabel(),
      model: env.aiProvider === 'ollama' ? env.ollamaModel : env.openaiModel,
      ollamaReachable,
    });
  })
);

export default router;
