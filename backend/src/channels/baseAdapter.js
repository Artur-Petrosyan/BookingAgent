export class BaseChannelAdapter {
  constructor(channelName) {
    this.channelName = channelName;
  }

  async sendMessage({ channelUserId, businessId, text }) {
    console.log(`[${this.channelName}] -> ${channelUserId}: ${text}`);
    return { sent: true, channel: this.channelName };
  }

  normalizeInbound(payload) {
    return {
      channelUserId: payload.from,
      content: payload.text || '',
      clientData: payload.clientData || {},
    };
  }
}
