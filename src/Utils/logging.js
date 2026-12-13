import { EmbedBuilder, Colors } from "discord.js";
import { sendLog, FRESH_MS } from "./guard.js";

export const userLine = (user) => user ? `${user.tag} (\`${user.id}\`)` : "`Bilinmiyor`";
export const memberLine = (member) => member ? `${member.user?.tag ?? member.tag} (\`${member.id}\`)` : "`Bilinmiyor`";
export const channelLine = (channel) => channel ? `${channel} (\`${channel.id}\`)` : "`Bilinmiyor`";
export const roleLine = (role) => role ? `${role} (\`${role.id}\`)` : "`Bilinmiyor`";
export const executorLine = (entry) => entry?.executor ? `${entry.executor.tag} (\`${entry.executor.id}\`)` : "`Bilinmiyor`";
export const time = (value, style = "R") => value ? `<t:${Math.floor(Number(value) / 1000)}:${style}>` : "`—`";

export function truncate(value, max = 1000) {
  const text = String(value ?? "").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const list = (items, empty = "`—`") => {
  const values = [...items].filter(Boolean);
  return values.length ? values.join(", ").slice(0, 1024) : empty;
};

export const roleNames = (member) => list([...member.roles.cache.values()]
  .filter((role) => role.id !== member.guild.id)
  .sort((a, b) => b.position - a.position)
  .map((role) => `${role}`));

export const roleDiff = (oldMember, newMember) => {
  const before = new Set(oldMember.roles.cache.keys());
  const after = new Set(newMember.roles.cache.keys());
  const added = [...after].filter((id) => !before.has(id)).map((id) => newMember.guild.roles.cache.get(id)).filter(Boolean);
  const removed = [...before].filter((id) => !after.has(id)).map((id) => newMember.guild.roles.cache.get(id)).filter(Boolean);
  return { added, removed };
};

// Son 10 saniyedeki audit kaydından işlemi yapan yetkiliyi bul.
export async function recentAudit(guild, actions, targetId, predicate = () => true) {
  const logs = await guild.fetchAuditLogs({ limit: 25 }).catch(() => null);
  if (!logs) return null;
  const now = Date.now();
  for (const entry of logs.entries.values()) {
    if (!actions.includes(entry.action)) continue;
    if (!(now - entry.createdTimestamp >= 0 && now - entry.createdTimestamp < FRESH_MS + 5000)) continue;
    if (targetId && entry.targetId !== targetId && entry.target?.id !== targetId) continue;
    if (!predicate(entry)) continue;
    return entry;
  }
  return null;
}

export async function logEvent(guild, key, {
  title,
  color = Colors.Blurple,
  description = null,
  fields = [],
  footer = null,
  thumbnail = null,
} = {}) {
  const embed = new EmbedBuilder().setColor(color).setTimestamp();
  if (title) embed.setTitle(truncate(title, 256));
  if (description) embed.setDescription(truncate(description, 4000));
  const valid = fields
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    .slice(0, 25)
    .map(([name, value, inline]) => ({ name: truncate(name, 256), value: truncate(value, 1024), inline: Boolean(inline) }));
  if (valid.length) embed.addFields(valid);
  if (footer) embed.setFooter({ text: truncate(footer, 2048) });
  if (thumbnail) embed.setThumbnail(thumbnail);
  return sendLog(guild, key, embed);
}

export const COLORS = Colors;
