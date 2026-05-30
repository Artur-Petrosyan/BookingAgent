import cron from 'node-cron';
import { Booking } from '../models/Booking.js';
import { expireBooking } from '../services/bookingService.js';
import { Waitlist } from '../models/Waitlist.js';
import { getAvailableSlots } from '../services/slotService.js';
import { notifyClient } from '../services/notificationService.js';
import { getChannelAdapter } from '../channels/index.js';
import { Client } from '../models/Client.js';
import { Conversation } from '../models/Conversation.js';

export function startExpireReservationsJob() {
  cron.schedule('* * * * *', async () => {
    const now = new Date();
    const expired = await Booking.find({
      status: 'reserved',
      expiresAt: { $lte: now },
    }).limit(50);

    for (const booking of expired) {
      await expireBooking(booking._id);
      console.log('[cron] Expired reservation', booking._id);
      await tryNotifyWaitlist(booking);
    }
  });
}

async function tryNotifyWaitlist(freedBooking) {
  for (const svc of freedBooking.services) {
    const waiters = await Waitlist.find({
      businessId: freedBooking.businessId,
      serviceId: svc.serviceId,
      status: 'waiting',
    }).limit(5);

    for (const w of waiters) {
      const slots = await getAvailableSlots({
        businessId: freedBooking.businessId,
        branchId: freedBooking.branchId,
        serviceIds: [svc.serviceId],
        date: new Date(svc.startAt).toISOString().slice(0, 10),
      });

      if (!slots.length) continue;

      const client = await Client.findById(w.clientId).lean();
      const conv = await Conversation.findOne({ clientId: w.clientId }).sort({
        lastMessageAt: -1,
      });

      if (conv) {
        const adapter = getChannelAdapter(conv.channel);
        const msg = `🎉 Освободилось время! Слот: ${new Date(slots[0].startAt).toLocaleString()}. Напишите для бронирования.`;
        if (adapter) {
          await adapter.sendMessage({
            channelUserId: conv.channelUserId,
            businessId: freedBooking.businessId,
            text: msg,
          });
        }
      }

      w.status = 'notified';
      w.notifiedAt = new Date();
      await w.save();
    }
  }
}
