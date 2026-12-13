import { Events, Colors, AuditLogEvent, ChannelType } from "discord.js";
import { settings } from "../Utils/guard.js";
import { logEvent, channelLine, executorLine, recentAudit, time } from "../Utils/logging.js";

const typeName = (channel) => {
  if (typeof channel?.isThread === "function" && channel.isThread()) return "Thread";
  if (typeof channel?.isVoiceBased === "function" && channel.isVoiceBased()) return "Ses";
  if (channel?.type === ChannelType.GuildCategory) return "Kategori";
  if (channel?.type === ChannelType.GuildForum) return "Forum";
  if (channel?.type === ChannelType.GuildAnnouncement) return "Duyuru";
  return "Yazı";
};

const parentName = (channel) => channel?.parent ? `${channel.parent.name} (\`${channel.parent.id}\`)` : "`—`";

export default {
  name: [
    Events.ChannelCreate, Events.ChannelDelete, Events.ChannelUpdate,
    Events.ThreadCreate, Events.ThreadDelete, Events.ThreadUpdate,
  ],
  roles: ["guard2"],
  async execute(a, b) {
    try {
      const isThreadEvent = [Events.ThreadCreate, Events.ThreadDelete, Events.ThreadUpdate].includes(this.eventName);
      const channel = isThreadEvent
        ? (this.eventName === Events.ThreadUpdate ? b : a)
        : (b ?? a);
      const guild = channel?.guild;
      if (!guild) return;
      if (isThreadEvent && this.eventName === Events.ThreadCreate && b === false) return; // açılışta mevcut thread'ler
      if (channel.partial) return;

      const data = await settings(guild.id);
      if (data.guards.channel?.enabled) return; // koruma açıkken ayrıntılı guard kaydı gider

      if (this.eventName === Events.ChannelCreate || this.eventName === Events.ThreadCreate) {
        await logEvent(guild, "channel", {
          title: isThreadEvent ? "🧵 Thread Oluşturuldu" : "📺 Kanal Oluşturuldu",
          color: Colors.Green,
          fields: [
            ["Kanal", channelLine(channel)],
            ["Tür", typeName(channel), true],
            ["Üst kategori", parentName(channel)],
            ["Sıra", `\`${channel.rawPosition ?? channel.position ?? "—"}\``, true],
            ["Oluşturulma", time(channel.createdTimestamp, "f")],
          ],
          footer: `ID: ${channel.id}`,
        });
        return;
      }

      if (this.eventName === Events.ChannelDelete || this.eventName === Events.ThreadDelete) {
        const entry = await recentAudit(guild,
          [isThreadEvent ? AuditLogEvent.ThreadDelete : AuditLogEvent.ChannelDelete], channel.id);
        await logEvent(guild, "channel", {
          title: isThreadEvent ? "🗑️ Thread Silindi" : "🗑️ Kanal Silindi",
          color: Colors.Red,
          fields: [
            ["Kanal", `\`${channel.name}\` (\`${channel.id}\`)`],
            ["Tür", typeName(channel), true],
            ["Üst kategori", parentName(channel)],
            ["Silen", executorLine(entry)],
          ],
          footer: `ID: ${channel.id}`,
        });
        return;
      }

      // Kanal / thread güncellemesi
      const oldChannel = a;
      const newChannel = b;
      const keys = [
        ["name", "Ad"], ["topic", "Konu"], ["nsfw", "NSFW"], ["parentId", "Üst kategori"],
        ["rateLimitPerUser", "Yavaş mod"], ["bitrate", "Bit hızı"], ["userLimit", "Kullanıcı limiti"],
        ["rawPosition", "Sıra"], ["archived", "Arşiv"], ["locked", "Kilit"], ["autoArchiveDuration", "Otomatik arşiv"],
      ];
      const changes = keys
        .filter(([key]) => oldChannel[key] !== newChannel[key])
        .map(([key, label]) => `**${label}:** \`${oldChannel[key] ?? "—"}\` → \`${newChannel[key] ?? "—"}\``);
      if (!changes.length) return;
      const entry = await recentAudit(guild,
        [isThreadEvent ? AuditLogEvent.ThreadUpdate : AuditLogEvent.ChannelUpdate], newChannel.id);
      await logEvent(guild, "channel", {
        title: isThreadEvent ? "✏️ Thread Güncellendi" : "✏️ Kanal Güncellendi",
        color: Colors.Blue,
        fields: [
          ["Kanal", channelLine(newChannel)],
          ["Değişiklikler", changes.join("\n").slice(0, 1024)],
          ["Yetkili", executorLine(entry)],
        ],
        footer: `ID: ${newChannel.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[generalChannelLog] ${err.message}`);
    }
  },
};
