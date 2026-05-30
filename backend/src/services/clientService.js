import { Client } from '../models/Client.js';

export async function findOrCreateClient(businessId, { name, phone, email, channel, channelUserId }) {
  let client = null;

  if (phone) {
    client = await Client.findOne({ businessId, phone });
  }
  if (!client && email) {
    client = await Client.findOne({ businessId, email });
  }

  if (!client) {
    client = await Client.create({
      businessId,
      name: name || '',
      phone: phone || '',
      email: email || '',
      channelIds: channel && channelUserId ? { [channel]: channelUserId } : {},
    });
  } else {
    const updates = {};
    if (name && !client.name) updates.name = name;
    if (phone && !client.phone) updates.phone = phone;
    if (email && !client.email) updates.email = email;
    if (channel && channelUserId) {
      updates[`channelIds.${channel}`] = channelUserId;
    }
    if (Object.keys(updates).length) {
      await Client.updateOne({ _id: client._id }, { $set: updates });
      client = await Client.findById(client._id);
    }
  }

  return client;
}
