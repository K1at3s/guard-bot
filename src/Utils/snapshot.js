import { ChannelType } from "discord.js";
import Snapshot from "../Database/schemas/Snapshot.js";
import { acquireLease } from "./lease.js";

export const MAX_SNAP = 3;
const busy = new Set();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const COPYABLE = new Set([
  ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildCategory,
  ChannelType.GuildAnnouncement, ChannelType.GuildStageVoice, ChannelType.GuildForum,
]);

const isTr = (guild) => String(guild?.preferredLocale ?? "").toLowerCase().startsWith("tr");

export async function takeSnapshot(guild, createdBy, log) {
  const tr = isTr(guild);
  if (busy.has(guild.id)) throw new Error(tr ? "Bu sunucuda yedek işlemi sürüyor." : "A backup operation is already running in this server.");
  busy.add(guild.id);
  let lease;
  try {
  lease = await acquireLease(`structure:${guild.id}`, tr);
  await Promise.all([guild.members.fetch(), guild.roles.fetch(), guild.channels.fetch()]);
  const roles = [...guild.roles.cache.values()]
    .filter((r) => r.id !== guild.id && !r.managed)
    .map((r) => ({ oldId: r.id, name: r.name, color: r.color, hoist: r.hoist, permissions: r.permissions.toArray(), mentionable: r.mentionable, position: r.position, members: [...r.members.keys()] }));
  const channels = [...guild.channels.cache.values()]
    .filter((c) => COPYABLE.has(c.type))
    .map((c) => ({
      oldId: c.id, name: c.name, kind: c.type, parentOldId: c.parentId, position: c.position,
      topic: c.topic ?? null, nsfw: c.nsfw ?? false,
      rateLimit: c.rateLimitPerUser ?? 0, userLimit: c.userLimit ?? 0,
      bitrate: c.bitrate, rtcRegion: c.rtcRegion, defaultAutoArchiveDuration: c.defaultAutoArchiveDuration,
      overwrites: [...c.permissionOverwrites.cache.values()].map((o) => ({
        id: o.id, type: o.type, allow: o.allow.toArray(), deny: o.deny.toArray(),
      })),
    }));
  lease.assert();
  await Snapshot.create({ guildId: guild.id, createdBy, roles, channels });
  const excess = await Snapshot.find({ guildId: guild.id }).sort({ createdAt: -1 }).skip(MAX_SNAP);
  for (const old of excess) { lease.assert(); await Snapshot.deleteOne({ _id: old._id }); }
  log?.info(`[Snapshot] ${guild.name}: yedek alındı (${roles.length} rol, ${channels.length} kanal).`);
  return { roles: roles.length, channels: channels.length };
  } finally {
    busy.delete(guild.id);
    await lease?.release().catch((err) => log?.error(`[Snapshot kilidi] ${err.message}`));
  }
}

export async function restoreGuild(guild, snap, log) {
  const tr = isTr(guild);
  if (snap.guildId !== guild.id) throw new Error(tr ? "Yedek farklı sunucuya ait." : "The snapshot belongs to a different server.");
  if (busy.has(guild.id)) throw new Error(tr ? "Bu sunucuda yedek işlemi sürüyor." : "A backup operation is already running in this server.");
  busy.add(guild.id);
  let lease;
  try {
  lease = await acquireLease(`structure:${guild.id}`, tr);
  if (snap._id) {
    snap = await Snapshot.findOne({ _id: snap._id, guildId: guild.id });
    if (!snap) throw new Error(tr ? "Yedek kaydı bulunamadı; geri yükleme durduruldu." : "Snapshot record not found; restore stopped.");
  }
  await Promise.all([guild.roles.fetch(), guild.channels.fetch()]);
  const res = { roles: 0, rolesRe: 0, channels: 0, channelsRe: 0, failed: 0, errors: [] };
  const failure = (label, err) => { res.failed++; res.errors.push(label); log?.error(`[Snapshot] ${label}: ${err.message}`); return null; };
  const roleMap = new Map();
  const previousRoles = new Map((snap.restoredRoles ?? []).map((r) => [r.oldId, r.newId]));
  const previousChannels = new Map((snap.restoredChannels ?? []).map((c) => [c.oldId, c.newId]));

  for (const r of [...snap.roles].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))) {
    lease.assert();
    const existing = guild.roles.cache.get(r.oldId) ?? guild.roles.cache.get(previousRoles.get(r.oldId));
    if (existing) { roleMap.set(r.oldId, existing.id); res.rolesRe++; continue; }
    const created = await guild.roles.create({
      name: r.name, color: r.color, hoist: r.hoist,
      permissions: r.permissions, mentionable: r.mentionable, reason: tr ? "Snapshot geri yükleme." : "Snapshot restore.",
    }).catch((err) => failure(`${tr ? "Rol" : "Role"}: ${r.name}`, err));
    if (created) {
      roleMap.set(r.oldId, created.id);
      res.roles++;
      const saved = await Snapshot.updateOne({ _id: snap._id, guildId: guild.id }, { $push: { restoredRoles: { oldId: r.oldId, newId: created.id } } });
      if (!saved.matchedCount) throw new Error(tr ? "Yedek kaydı kayboldu; geri yükleme durduruldu." : "Snapshot record disappeared; restore stopped.");
      if (typeof r.position === "number") await created.setPosition(r.position).catch((err) => failure(`${tr ? "Rol sırası" : "Role position"}: ${r.name}`, err));
    }
    await sleep(800); // rate-limit dostu
  }

  const chMap = new Map();
  const placed = []; // [channel, position] — ikinci turda dizilir
  const ordered = [...snap.channels].sort((a, b) =>
    (a.kind === ChannelType.GuildCategory ? 0 : 1) - (b.kind === ChannelType.GuildCategory ? 0 : 1));
  for (const c of ordered) {
    lease.assert();
    const parentId = c.parentOldId ? (chMap.get(c.parentOldId) ?? null) : null;
    const existing = guild.channels.cache.get(c.oldId) ?? guild.channels.cache.get(previousChannels.get(c.oldId));
    if (existing) { chMap.set(c.oldId, existing.id); res.channelsRe++; continue; }
    if (c.parentOldId && !parentId) { failure(`${tr ? "Kategori bulunamadı" : "Category not found"}: ${c.name}`, new Error(tr ? "Üst kategori oluşturulamadı" : "Parent category could not be created")); continue; }
    const missingRole = (c.overwrites || []).find((o) => (o.type === 0 || snap.roles.some((r) => r.oldId === o.id)) && o.id !== guild.id && !roleMap.has(o.id) && !guild.roles.cache.has(o.id));
    if (missingRole) { failure(`${tr ? "İzin rolü eksik" : "Permission role missing"}: ${c.name}`, new Error(missingRole.id)); continue; }
    const overwrites = (c.overwrites || [])
      .map((o) => ({ id: roleMap.get(o.id) ?? o.id, type: o.type, allow: o.allow, deny: o.deny }));
    const created = await guild.channels.create({
      name: c.name, type: c.kind, parent: parentId,
      topic: c.topic, nsfw: c.nsfw, rateLimitPerUser: c.rateLimit || undefined,
      ...(c.kind === ChannelType.GuildVoice || c.kind === ChannelType.GuildStageVoice ? { userLimit: c.userLimit, bitrate: c.bitrate, rtcRegion: c.rtcRegion } : {}),
      ...(c.defaultAutoArchiveDuration ? { defaultAutoArchiveDuration: c.defaultAutoArchiveDuration } : {}),
      permissionOverwrites: overwrites, reason: tr ? "Snapshot geri yükleme." : "Snapshot restore.",
    }).catch((err) => failure(`${tr ? "Kanal" : "Channel"}: ${c.name}`, err));
    if (created) {
      chMap.set(c.oldId, created.id);
      res.channels++;
      const saved = await Snapshot.updateOne({ _id: snap._id, guildId: guild.id }, { $push: { restoredChannels: { oldId: c.oldId, newId: created.id } } });
      if (!saved.matchedCount) throw new Error(tr ? "Yedek kaydı kayboldu; geri yükleme durduruldu." : "Snapshot record disappeared; restore stopped.");
      if (typeof c.position === "number") placed.push([created, c.position]);
    }
    await sleep(800);
  }
  for (const [ch, pos] of placed) {
    lease.assert();
    await ch.setPosition(pos).catch((err) => failure(`${tr ? "Kanal sırası" : "Channel position"}: ${ch.name}`, err));
    await sleep(800);
  }
  log?.warn(`[Snapshot] ${guild.name}: geri yükleme (${res.roles + res.channels} oluşturuldu).`);
  return res;
  } finally {
    busy.delete(guild.id);
    await lease?.release().catch((err) => log?.error(`[Snapshot kilidi] ${err.message}`));
  }
}

export function snapshotPlan(guild, snap) {
  const roleIds = new Map((snap.restoredRoles ?? []).map((r) => [r.oldId, r.newId]));
  const channelIds = new Map((snap.restoredChannels ?? []).map((c) => [c.oldId, c.newId]));
  return {
    roles: snap.roles.filter((r) => !guild.roles.cache.has(r.oldId) && !guild.roles.cache.has(roleIds.get(r.oldId))),
    channels: snap.channels.filter((c) => !guild.channels.cache.has(c.oldId) && !guild.channels.cache.has(channelIds.get(c.oldId))),
  };
}
