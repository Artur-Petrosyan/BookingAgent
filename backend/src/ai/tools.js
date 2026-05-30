import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { Faq } from '../models/Faq.js';
import { Service } from '../models/Service.js';
import { Branch } from '../models/Branch.js';
import { Specialist } from '../models/Specialist.js';
import { getAvailableSlots } from '../services/slotService.js';
import { createReservation } from '../services/bookingService.js';
import { findOrCreateClient } from '../services/clientService.js';
import { Waitlist } from '../models/Waitlist.js';
import { buildPaymentLinkMessage } from '../services/notificationService.js';
import { getChannelAdapter } from '../channels/index.js';

export function createBookingTools(ctx) {
  const { businessId, conversation, channelUserId } = ctx;

  return {
    searchFaq: createTool({
      id: 'searchFaq',
      description: 'Search FAQ knowledge base for business-specific answers',
      inputSchema: z.object({
        query: z.string().describe('User question or keywords'),
      }),
      execute: async ({ context }) => {
        const faqs = await Faq.find({ businessId, isActive: true }).lean();
        const q = context.query.toLowerCase();
        const matches = faqs.filter(
          (f) =>
            f.question.toLowerCase().includes(q) ||
            f.answer.toLowerCase().includes(q)
        );
        if (!matches.length) {
          return { found: false, message: 'No FAQ match. Consider handoff.' };
        }
        return {
          found: true,
          items: matches.slice(0, 5).map((f) => ({
            question: f.question,
            answer: f.answer,
          })),
        };
      },
    }),

    listServices: createTool({
      id: 'listServices',
      description: 'List available services with prices and duration',
      inputSchema: z.object({}),
      execute: async () => {
        const services = await Service.find({ businessId, isActive: true })
          .select('name description price durationMinutes')
          .lean();
        return { services };
      },
    }),

    listBranches: createTool({
      id: 'listBranches',
      description: 'List business branches',
      inputSchema: z.object({}),
      execute: async () => {
        const branches = await Branch.find({ businessId, isActive: true })
          .select('name address')
          .lean();
        return { branches };
      },
    }),

    listSpecialists: createTool({
      id: 'listSpecialists',
      description: 'List specialists optionally filtered by branch',
      inputSchema: z.object({
        branchId: z.string().optional(),
      }),
      execute: async ({ context }) => {
        const filter = { businessId, isActive: true };
        if (context.branchId) filter.branchId = context.branchId;
        const specialists = await Specialist.find(filter)
          .populate('services', 'name')
          .select('name description experience branchId services')
          .lean();
        return { specialists };
      },
    }),

    checkAvailability: createTool({
      id: 'checkAvailability',
      description: 'Check available time slots for services on a date',
      inputSchema: z.object({
        branchId: z.string(),
        serviceIds: z.array(z.string()),
        date: z.string().describe('YYYY-MM-DD'),
        specialistId: z.string().optional(),
      }),
      execute: async ({ context }) => {
        const slots = await getAvailableSlots({
          businessId,
          branchId: context.branchId,
          serviceIds: context.serviceIds,
          date: context.date,
          preferredSpecialistId: context.specialistId,
        });
        return { slots: slots.slice(0, 10), total: slots.length };
      },
    }),

    reserveBooking: createTool({
      id: 'reserveBooking',
      description: 'Reserve a booking slot with 15 min payment TTL',
      inputSchema: z.object({
        branchId: z.string(),
        clientName: z.string().optional(),
        clientPhone: z.string(),
        clientEmail: z.string().optional(),
        services: z.array(
          z.object({
            serviceId: z.string(),
            specialistId: z.string(),
            startAt: z.string(),
            endAt: z.string(),
          })
        ),
      }),
      execute: async ({ context }) => {
        const client = await findOrCreateClient(businessId, {
          name: context.clientName,
          phone: context.clientPhone,
          email: context.clientEmail,
          channel: conversation.channel,
          channelUserId,
        });

        const booking = await createReservation({
          businessId,
          branchId: context.branchId,
          clientId: client._id,
          conversationId: conversation._id,
          services: context.services,
          createdBy: 'ai',
        });

        const adapter = getChannelAdapter(conversation.channel);
        if (adapter) {
          await adapter.sendMessage({
            channelUserId,
            businessId,
            text: buildPaymentLinkMessage(booking),
          });
        }

        return {
          bookingId: booking._id.toString(),
          status: booking.status,
          expiresAt: booking.expiresAt,
          paymentLink: booking.paymentLink,
        };
      },
    }),

    addToWaitlist: createTool({
      id: 'addToWaitlist',
      description: 'Add client to waitlist when no slots available',
      inputSchema: z.object({
        clientPhone: z.string(),
        clientName: z.string().optional(),
        serviceId: z.string(),
        branchId: z.string().optional(),
        preferredDate: z.string(),
      }),
      execute: async ({ context }) => {
        const client = await findOrCreateClient(businessId, {
          phone: context.clientPhone,
          name: context.clientName,
          channel: conversation.channel,
          channelUserId,
        });

        const entry = await Waitlist.create({
          businessId,
          clientId: client._id,
          serviceId: context.serviceId,
          branchId: context.branchId,
          preferredDate: context.preferredDate,
        });

        return { waitlistId: entry._id.toString(), status: 'waiting' };
      },
    }),

    requestHumanHandoff: createTool({
      id: 'requestHumanHandoff',
      description: 'Escalate conversation to human admin',
      inputSchema: z.object({
        reason: z.string(),
      }),
      execute: async ({ context }) => {
        return { handoff: true, reason: context.reason };
      },
    }),
  };
}
