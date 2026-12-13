import { UserInputError } from "./errors.js";
import { Colors, EmbedBuilder } from "discord.js";
import config from "../Base/config.js";
import Case from "../Database/schemas/Case.js";
import { sendLog } from "./guard.js";
import { redactSecrets } from "./secrets.js";

export function snowflake(raw) {
  const value = String(raw ?? "");
  if (!/^(?:\d{17,20}|<@!?\d{17,20}>|<@&\d{17,20}>|<#\d{17,20}>)$/.test(value)) return null;
  return value.match(/\d+/)[0];
}

export function duration(raw, max = 28 * 86400000) {
  const value = String(raw ?? "").toLowerCase();
  if (/^\d+$/.test(value)) {
    const ms = Number(value) * 60000;
    return ms > 0 && ms <= max ? ms : null;
  }
  if (!/^(?:\d+[smhd])+$/.test(value)) return null;
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const ms = [...value.matchAll(/(\d+)([smhd])/g)].reduce((total, [, n, unit]) => total + Number(n) * units[unit], 0);
  return Number.isSafeInteger(ms) && ms > 0 && ms <= max ? ms : null;
}

export async function resolveMember(guild, raw) {
  const id = snowflake(raw);
  if (!id) return null;
  return guild.members.fetch({ user: id, force: true }).catch((err) => {
    if (err.code === 10007) return null;
    throw err;
  });
}

const isTurkishContext = (ctx) => ctx?.isTurkish
  ?? (ctx?.guild?.preferredLocale ?? ctx?.preferredLocale ?? "").toLowerCase().startsWith("tr");

export function assertTarget(message, member, capability) {
  const tr = isTurkishContext(message);
  if (!member) throw new UserInputError(tr ? "Üye bulunamadı. Geçerli bir üye etiketi veya ID girin." : "Member not found. Enter a valid member mention or ID.");
  if ([message.author.id, message.client.user.id, message.guild.ownerId].includes(member.id)) {
    throw new UserInputError(tr ? "Kendinize, sunucu sahibine veya bu bota işlem yapamazsınız." : "You cannot take action on yourself, the server owner, or this bot.");
  }
  if (message.author.id !== message.guild.ownerId && message.member.roles.highest.comparePositionTo(member.roles.highest) <= 0) {
    throw new UserInputError(tr ? "Hedefin en yüksek rolü sizin rolünüzle aynı veya daha üstte." : "The target's highest role is equal to or above your highest role.");
  }
  if (capability && !member[capability]) throw new UserInputError(tr ? "Botun yetkisi veya rol sırası bu işlem için yeterli değil." : "The bot's permissions or role hierarchy are insufficient for this action.");
}

export const reasonText = (args, fallback = "Sebep belirtilmedi") => redactSecrets(args.join(" ").trim() || fallback).slice(0, 400);
export const auditReason = (message, reason) => `${reason} | ${message.author.id}`.slice(0, 512);

const ACTION_ICON = {
  ban: "🚫", kick: "👢", timeout: "⏳", untimeout: "🔊", unban: "🔓",
  warn: "⚠️", "warn-delete": "🗑️", "warn-clear": "🧹", lock: "🔒", unlock: "🔓",
  "panic-on": "🚨", "panic-off": "✅", "quarantine-role": "⛔", "quarantine-release": "✅",
  recovery: "♻️", snapshot: "📦", "snapshot-restore": "📦", settings: "⚙️",
  "command-channel": "📌", safelist: "📋", "tag-role": "🏷️", "guard-all": "🛡️", "guard-profile": "🛡️",
};

export async function recordCase(message, action, targetId, reason, details = {}) {
  const tr = isTurkishContext(message);
  reason = redactSecrets(reason);
  details = redactSecrets(details);
  const targetName = message.guild?.members?.cache?.get(targetId)?.user?.tag
    ?? message.client?.users?.cache?.get(targetId)?.tag
    ?? null;
  const icon = ACTION_ICON[action] ?? "🛡️";
  const detailText = Object.entries(details ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `\`${key}\`: ${typeof value === "object" ? JSON.stringify(value) : value}`)
    .join(" · ").slice(0, 1024);
  const embed = new EmbedBuilder().setColor(Colors.Blurple).setTitle(`${icon} ${tr ? "Moderasyon" : "Moderation"} • ${action}`)
    .addFields({ name: tr ? "Hedef" : "Target", value: targetName ? `${targetName} (\`${targetId}\`)` : `<@${targetId}> (\`${targetId}\`)`, inline: true },
      { name: tr ? "Yetkili" : "Moderator", value: `${message.author.tag} (\`${message.author.id}\`)`, inline: true },
      { name: tr ? "Sebep" : "Reason", value: reason.slice(0, 1024) });
  if (detailText) embed.addFields({ name: tr ? "Ayrıntılar" : "Details", value: detailText });
  embed.setTimestamp();
  let saved;
  try {
    saved = await Case.create({ guildId: message.guild.id, action, targetId, moderatorId: message.author.id, reason, details });
    embed.setFooter({ text: `${tr ? "İşlem kaydı" : "Case record"}: ${saved.id}` });
  } catch (err) {
    message.client.logger.error(`[${tr ? "İşlem kaydı" : "Case record"}] ${err.message}`);
  }
  await sendLog(message.guild, "mod", embed);
  return saved?.id ?? (tr ? "kayıt oluşturulamadı" : "record could not be created");
}

export async function report(message, title, fields, color = Colors.Blurple) {
  const tr = isTurkishContext(message);
  const helpName = tr ? "yardım" : "help";
  return message.channel.send({ allowedMentions: { parse: [] }, embeds: [new EmbedBuilder().setColor(color).setTitle(redactSecrets(title))
    .addFields(fields.map(([name, value]) => ({ name, value: redactSecrets(String(value ?? "—")).slice(0, 1024) || "—" })))
    .setFooter({ text: `${message.author.tag} • ${config.prefix}${helpName}` }).setTimestamp()] });
}

export function paginate(items, rawPage = "1", pageSize = 10, isTurkish = true) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Number(rawPage);
  if (!Number.isInteger(page) || page < 1 || page > pages) throw new UserInputError(isTurkish
    ? `Sayfa 1–${pages} arasında olmalı.`
    : `Page must be between 1 and ${pages}.`);
  return { items: items.slice((page - 1) * pageSize, page * pageSize), page, pages, total: items.length };
}
