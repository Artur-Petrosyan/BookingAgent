import cron from 'node-cron';
import { Booking } from '../models/Booking.js';
import { broadcastToBusiness } from '../websocket/hub.js';

export function startNoShowCheckJob() {
  cron.schedule('*/15 * * * *', async () => {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const bookings = await Booking.find({
      status: 'confirmed',
      attended: null,
      noShowAskedAt: { $exists: false },
      'services.0.endAt': { $lte: hourAgo },
    }).limit(20);

    for (const booking of bookings) {
      broadcastToBusiness(booking.businessId.toString(), {
        type: 'booking.no_show_check',
        bookingId: booking._id,
        message: 'Did client attend?',
      });
    }
  });
}
