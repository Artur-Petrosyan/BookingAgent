import { Specialist } from '../models/Specialist.js';
import { Service } from '../models/Service.js';
import { Booking } from '../models/Booking.js';
import {
  parseTimeToMinutes,
  minutesToTime,
  getDayOfWeek,
  formatDateKey,
  addMinutes,
  rangesOverlap,
} from '../utils/time.js';

const SLOT_STEP_MINUTES = 15;

function isSpecialistAvailableOnDate(specialist, dateKey) {
  const exc = specialist.exceptions?.find((e) => e.date === dateKey);
  if (exc?.unavailable) return false;
  return true;
}

function getWorkingWindows(specialist, date) {
  const dow = getDayOfWeek(date);
  return (specialist.schedule || []).filter((s) => s.dayOfWeek === dow);
}

async function getBusyRanges(businessId, specialistId, dateKey) {
  const dayStart = new Date(`${dateKey}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateKey}T23:59:59.999Z`);

  const bookings = await Booking.find({
    businessId,
    status: { $in: ['reserved', 'confirmed'] },
    'services.specialistId': specialistId,
    'services.startAt': { $gte: dayStart, $lte: dayEnd },
  }).lean();

  const ranges = [];
  for (const b of bookings) {
    for (const s of b.services) {
      if (s.specialistId.toString() !== specialistId.toString()) continue;
      ranges.push({ start: new Date(s.startAt), end: new Date(s.endAt) });
    }
  }
  return ranges;
}

export async function getAvailableSlots({
  businessId,
  branchId,
  serviceIds,
  date,
  preferredSpecialistId,
}) {
  const dateKey = typeof date === 'string' ? date : formatDateKey(date);
  const services = await Service.find({
    _id: { $in: serviceIds },
    businessId,
    isActive: true,
  }).lean();

  if (services.length !== serviceIds.length) {
    throw new Error('One or more services not found');
  }

  const totalDuration = services.reduce((sum, s) => sum + s.durationMinutes, 0);

  let specialists = await Specialist.find({
    businessId,
    branchId,
    isActive: true,
    services: { $all: serviceIds },
  }).lean();

  if (preferredSpecialistId) {
    specialists = specialists.filter((s) => s._id.toString() === preferredSpecialistId);
  }

  const slots = [];

  for (const specialist of specialists) {
    if (!isSpecialistAvailableOnDate(specialist, dateKey)) continue;

    const windows = getWorkingWindows(specialist, dateKey);
    if (!windows.length) continue;

    const busy = await getBusyRanges(businessId, specialist._id, dateKey);

    for (const window of windows) {
      const winStart = parseTimeToMinutes(window.startTime);
      const winEnd = parseTimeToMinutes(window.endTime);

      for (let startMin = winStart; startMin + totalDuration <= winEnd; startMin += SLOT_STEP_MINUTES) {
        const slotStart = new Date(`${dateKey}T${minutesToTime(startMin)}:00.000Z`);
        const slotEnd = addMinutes(slotStart, totalDuration);

        const overlaps = busy.some((b) =>
          rangesOverlap(slotStart, slotEnd, b.start, b.end)
        );
        if (!overlaps) {
          slots.push({
            specialistId: specialist._id,
            specialistName: specialist.name,
            startAt: slotStart.toISOString(),
            endAt: slotEnd.toISOString(),
            durationMinutes: totalDuration,
          });
        }
      }
    }
  }

  slots.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  return slots;
}

export async function findSequentialMultiServiceSlots({
  businessId,
  branchId,
  serviceItems,
  date,
}) {
  const dateKey = typeof date === 'string' ? date : formatDateKey(date);
  const results = [];

  const firstService = serviceItems[0];
  const firstSlots = await getAvailableSlots({
    businessId,
    branchId,
    serviceIds: [firstService.serviceId],
    date: dateKey,
    preferredSpecialistId: firstService.specialistId,
  });

  for (const slot of firstSlots.slice(0, 20)) {
    let chain = [
      {
        serviceId: firstService.serviceId,
        specialistId: slot.specialistId,
        startAt: slot.startAt,
        endAt: slot.endAt,
      },
    ];
    let currentEnd = new Date(slot.endAt);
    let valid = true;

    for (let i = 1; i < serviceItems.length; i++) {
      const item = serviceItems[i];
      const svc = await Service.findById(item.serviceId).lean();
      if (!svc) {
        valid = false;
        break;
      }

      const nextSlots = await getAvailableSlots({
        businessId,
        branchId,
        serviceIds: [item.serviceId],
        date: dateKey,
        preferredSpecialistId: item.specialistId,
      });

      const match = nextSlots.find((s) => {
        const start = new Date(s.startAt);
        return start >= currentEnd;
      });

      if (!match) {
        valid = false;
        break;
      }

      chain.push({
        serviceId: item.serviceId,
        specialistId: match.specialistId,
        startAt: match.startAt,
        endAt: match.endAt,
      });
      currentEnd = new Date(match.endAt);
    }

    if (valid) {
      results.push({ services: chain, totalEndAt: currentEnd.toISOString() });
    }
  }

  return results;
}
