# BookinAgent

Мультитенантная SaaS-платформа для AI-бронирования с омниканальными сообщениями, календарём и внешней оплатой.

## Стек

- **Frontend:** React (JavaScript, ESM), Vite
- **Backend:** Node.js (ESM), Express, MongoDB, Mongoose
- **AI:** Mastra (`@mastra/core`)
- **Realtime:** WebSocket
- **Каналы:** Telegram, WhatsApp, Instagram, Facebook, Web widget

## Быстрый старт

### Требования

- Node.js 20+
- MongoDB

### Установка

```bash
cp .env.example .env
# AI: по умолчанию локальная Ollama (см. раздел AI ниже)

npm run install:all
cd backend && npm run seed
cd ..
npm run dev
```

- API: http://localhost:4000
- Admin UI: http://localhost:5173
- Web widget: http://localhost:5173/widget/{businessId}

### Демо-аккаунты (после seed)

| Роль | Email | Пароль |
|------|-------|--------|
| Super Admin | super@bookin.local | superadmin123 |
| Business Admin | admin@demo.local | admin123 |

## Архитектура

```
backend/src/
├── ai/              # Mastra booking agent + tools
├── channels/        # Omnichannel adapters
├── jobs/            # TTL expire, reminders, no-show
├── models/          # Mongoose schemas
├── routes/          # REST API
├── services/        # Slots, bookings, conversations
└── websocket/       # Admin realtime

frontend/src/
├── components/      # Calendar, Layout
└── pages/           # Admin panels + widget + pay
```

## Поток бронирования

1. AI определяет намерение (FAQ → booking → handoff)
2. Поиск слотов (`slotService`)
3. Резерв на 15 мин (`reserved` + `expiresAt`)
4. Отправка payment link
5. Webhook `/api/payments/webhook` → `confirmed`
6. Напоминание за 1 час (cron)

## API (основное)

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/auth/login` | Вход админа |
| GET | `/api/tenant/bookings` | Список броней |
| GET | `/api/tenant/bookings/slots` | Свободные слоты |
| POST | `/api/channels/web/:businessId/message` | Web widget |
| POST | `/api/payments/webhook` | Подтверждение оплаты |
| POST | `/api/payments/simulate/:ref` | Dev-симуляция |

Webhook header: `X-Webhook-Secret: {PAYMENT_WEBHOOK_SECRET}`

## AI-агент (Ollama / OpenAI)

По умолчанию используется **локальная Ollama** через OpenAI-совместимый API Mastra + AI SDK.

1. Установите и запустите [Ollama](https://ollama.com): `ollama serve`
2. Скачайте модель с поддержкой tools (рекомендуется):
   ```bash
   ollama pull llama3.2
   # или: qwen2.5:7b, mistral, llama3.1
   ```
3. В `backend/.env`:
   ```env
   AI_PROVIDER=ollama
   OLLAMA_MODEL=llama3.2
   OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
   ```
4. Перезапустите backend — в консоли: `[ai] Provider: ollama/llama3.2 @ ...`

**Позже OpenAI:** `AI_PROVIDER=openai` и `OPENAI_API_KEY=sk-...`

**Без LLM (только FAQ-шаблоны):** `AI_PROVIDER=fallback`

Список моделей: `ollama list` — имя укажите в `OLLAMA_MODEL`.

## Ограничения (по спецификации)

- Нет аккаунтов клиентов
- Нет TypeScript — только JavaScript ESM
- FAQ — единственная база знаний для AI
- Только внешние payment links
- TTL резерва: 15 минут
- Без системы перерывов (breaks)

## Лицензия

Private / MIT — на ваш выбор.
