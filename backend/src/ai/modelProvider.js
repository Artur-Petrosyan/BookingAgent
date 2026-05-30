import { createOpenAI } from '@ai-sdk/openai';
import { openai } from '@ai-sdk/openai';
import { env } from '../config/env.js';

let ollamaClient = null;

function getOllamaClient() {
  if (!ollamaClient) {
    ollamaClient = createOpenAI({
      baseURL: env.ollamaBaseUrl,
      apiKey: env.ollamaApiKey,
      name: 'ollama',
    });
  }
  return ollamaClient;
}

export function getChatModel() {
  if (env.aiProvider === 'fallback') {
    return null;
  }

  if (env.aiProvider === 'openai') {
    if (!env.openaiApiKey || env.openaiApiKey === 'sk-your-key') {
      return null;
    }
    return openai(env.openaiModel);
  }

  if (env.aiProvider === 'ollama') {
    return getOllamaClient()(env.ollamaModel);
  }

  return null;
}

export function getAiProviderLabel() {
  if (env.aiProvider === 'ollama') {
    return `ollama/${env.ollamaModel} @ ${env.ollamaBaseUrl}`;
  }
  if (env.aiProvider === 'openai') {
    return `openai/${env.openaiModel}`;
  }
  return 'fallback (no LLM)';
}

export async function checkOllamaConnection() {
  if (env.aiProvider !== 'ollama') return true;

  const tagsUrl = env.ollamaBaseUrl.replace(/\/v1\/?$/, '') + '/api/tags';
  try {
    const res = await fetch(tagsUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      console.warn('[ai] Ollama не отвечает:', res.status, tagsUrl);
      return false;
    }
    const data = await res.json();
    const names = (data.models || []).map((m) => m.name);
    const hasModel = names.some(
      (n) => n === env.ollamaModel || n.startsWith(`${env.ollamaModel}:`)
    );
    if (!hasModel && names.length) {
      console.warn(
        `[ai] Модель "${env.ollamaModel}" не найдена в Ollama. Доступны: ${names.slice(0, 8).join(', ')}`
      );
      console.warn(`[ai] Укажите OLLAMA_MODEL в backend/.env, например: ${names[0]?.split(':')[0]}`);
    }
    return true;
  } catch (err) {
    console.warn('[ai] Ollama недоступна. Запустите: ollama serve');
    console.warn('[ai]', err.message);
    return false;
  }
}
