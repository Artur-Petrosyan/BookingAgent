import { TelegramAdapter } from './telegramAdapter.js';
import { WebAdapter } from './webAdapter.js';
import { WhatsAppAdapter } from './whatsappAdapter.js';
import { InstagramAdapter } from './instagramAdapter.js';
import { FacebookAdapter } from './facebookAdapter.js';

const adapters = {
  telegram: new TelegramAdapter(),
  web: new WebAdapter(),
  whatsapp: new WhatsAppAdapter(),
  instagram: new InstagramAdapter(),
  facebook: new FacebookAdapter(),
};

export function getChannelAdapter(channel) {
  return adapters[channel] || null;
}

export { adapters };
