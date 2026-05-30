import { BaseChannelAdapter } from './baseAdapter.js';

export class TelegramAdapter extends BaseChannelAdapter {
  constructor() {
    super('telegram');
  }

  async sendMessage({ channelUserId, text }) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      return super.sendMessage({ channelUserId, text });
    }

    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: channelUserId, text }),
      });
      if (!res.ok) throw new Error(await res.text());
      return { sent: true };
    } catch (err) {
      console.error('[telegram] send failed', err.message);
      return { sent: false, error: err.message };
    }
  }

  normalizeInbound(update) {
    const msg = update.message || update.edited_message;
    return {
      channelUserId: String(msg.chat.id),
      content: msg.text || '',
      clientData: {
        name: [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' '),
      },
    };
  }
}
