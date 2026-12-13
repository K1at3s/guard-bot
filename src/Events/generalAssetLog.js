import { Events, Colors, AuditLogEvent } from "discord.js";
import { settings } from "../Utils/guard.js";
import { logEvent, executorLine, recentAudit } from "../Utils/logging.js";

const EMOJI_EVENTS = [Events.GuildEmojiCreate, Events.GuildEmojiDelete, Events.GuildEmojiUpdate];
const STICKER_EVENTS = [Events.GuildStickerCreate, Events.GuildStickerDelete, Events.GuildStickerUpdate];

const roleList = (emoji) => {
  const roles = [...(emoji.roles?.cache?.values?.() ?? [])];
  return roles.length ? roles.map((role) => `${role}`).join(", ").slice(0, 1024) : "`Herkese açık`";
};

export default {
  name: [...EMOJI_EVENTS, ...STICKER_EVENTS],
  roles: ["guard2"],
  async execute(a, b) {
    try {
      const isEmoji = EMOJI_EVENTS.includes(this.eventName);
      const isUpdate = [Events.GuildEmojiUpdate, Events.GuildStickerUpdate].includes(this.eventName);
      const item = isUpdate ? b : a;
      const guild = item?.guild;
      if (!guild) return;

      const data = await settings(guild.id);
      if (isEmoji ? data.guards.emoji?.enabled : data.guards.sticker?.enabled) return;

      const key = isEmoji ? "emoji" : "sticker";
      const label = isEmoji ? "Emoji" : "Sticker";
      const icon = isEmoji ? "😊" : "🏷️";
      const name = item.name ?? "bilinmiyor";

      if (this.eventName === Events.GuildEmojiCreate || this.eventName === Events.GuildStickerCreate) {
        await logEvent(guild, key, {
          title: `${icon} ${label} Oluşturuldu`,
          color: Colors.Green,
          thumbnail: isEmoji ? item.imageURL?.({ size: 128 }) ?? null : null,
          fields: [
            [`${label}`, `\`${name}\` (\`${item.id}\`)`],
            ...(isEmoji
              ? [["Animasyonlu", item.animated ? "Evet" : "Hayır", true], ["Roller", roleList(item)]]
              : [["Format", String(item.format ?? "—"), true], ["Etiketler", item.tags ? `\`${item.tags}\`` : "`—`"], ["Açıklama", item.description || "`—`"]]),
            ["Oluşturan", item.author ? `${item.author.tag} (\`${item.author.id}\`)` : "`Bilinmiyor`"],
          ],
          footer: `ID: ${item.id}`,
        });
        return;
      }

      if (this.eventName === Events.GuildEmojiDelete || this.eventName === Events.GuildStickerDelete) {
        const auditType = isEmoji ? AuditLogEvent.EmojiDelete : AuditLogEvent.StickerDelete;
        const entry = await recentAudit(guild, [auditType], item.id);
        await logEvent(guild, key, {
          title: `🗑️ ${label} Silindi`,
          color: Colors.Red,
          fields: [
            [`${label}`, `\`${name}\` (\`${item.id}\`)`],
            ...(isEmoji
              ? [["Animasyonlu", item.animated ? "Evet" : "Hayır", true], ["Roller", roleList(item)]]
              : [["Format", String(item.format ?? "—"), true], ["Etiketler", item.tags ? `\`${item.tags}\`` : "`—`"]]),
            ["Silen", executorLine(entry)],
          ],
          footer: `ID: ${item.id}`,
        });
        return;
      }

      // Güncelleme
      const oldItem = a;
      const newItem = b;
      const changes = [];
      if (oldItem.name !== newItem.name) changes.push(`**Ad:** \`${oldItem.name}\` → \`${newItem.name}\``);
      if (isEmoji && roleList(oldItem) !== roleList(newItem)) changes.push(`**Roller:** ${roleList(oldItem)} → ${roleList(newItem)}`);
      if (!isEmoji) {
        if (oldItem.description !== newItem.description) changes.push(`**Açıklama:** \`${oldItem.description ?? "—"}\` → \`${newItem.description ?? "—"}\``);
        if (oldItem.tags !== newItem.tags) changes.push(`**Etiketler:** \`${oldItem.tags ?? "—"}\` → \`${newItem.tags ?? "—"}\``);
      }
      if (!changes.length) return;
      const auditType = isEmoji ? AuditLogEvent.EmojiUpdate : AuditLogEvent.StickerUpdate;
      const entry = await recentAudit(guild, [auditType], newItem.id);
      await logEvent(guild, key, {
        title: `✏️ ${label} Güncellendi`,
        color: Colors.Blue,
        fields: [
          [`${label}`, `\`${newItem.name}\` (\`${newItem.id}\`)`],
          ["Değişiklikler", changes.join("\n").slice(0, 1024)],
          ["Yetkili", executorLine(entry)],
        ],
        footer: `ID: ${newItem.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[generalAssetLog] ${err.message}`);
    }
  },
};
