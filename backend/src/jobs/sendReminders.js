import cron from 'node-cron';
import { Booking } from '../models/Booking.js';
import {
  notifyClient,
  buildReminderMessage,
} from '../services/notificationService.js';

export function startReminderJob() {
  cron.schedule('*/5 * * * *', async () => {
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
    const windowEnd = new Date(inOneHour.getTime() + 5 * 60 * 1000);

    const bookings = await Booking.find({
      status: 'confirmed',
      reminderSentAt: { $exists: false },
      'services.0.startAt': { $gte: inOneHour, $lte: windowEnd },
    }).limit(30);

    for (const booking of bookings) {
      await notifyClient(booking, buildReminderMessage(booking));
      booking.reminderSentAt = new Date();
      await booking.save();
      console.log('[cron] Reminder sent', booking._id);
    }
  });
}
