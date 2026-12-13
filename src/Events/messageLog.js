import { Events, Colors, AuditLogEvent } from "discord.js";
import {
  logEvent, truncate, userLine, channelLine, executorLine, recentAudit,
} from "../Utils/logging.js";

const attachmentNames = (message) => {
  if (!message.attachments?.size) return "`—`";
  return [...message.attachments.values()].map((file) => `\`${file.name}\``).join(", ").slice(0, 1024);
};

const contentText = (content) => content?.trim() ? truncate(content, 1000) : "`(içerik önbellekte yok)`";

export default {
  name: [Events.MessageDelete, Events.MessageUpdate, Events.MessageBulkDelete],
  roles: ["guard3"],
  async execute(a, b) {
    try {
      if (this.eventName === Events.MessageBulkDelete) {
        const messages = a;
        const channel = b;
        const first = messages?.first?.() ?? [...(messages?.values?.() ?? [])][0];
        const guild = channel?.guild ?? first?.guild;
        if (!guild) return;
        const entry = await recentAudit(guild, [AuditLogEvent.MessageBulkDelete], channel?.id);
        const authors = new Map();
        for (const message of messages.values()) {
          const key = message.author ? `${message.author.tag} (\`${message.author.id}\`)` : "`Bilinmiyor`";
          authors.set(key, (authors.get(key) ?? 0) + 1);
        }
        await logEvent(guild, "message", {
          title: "🧹 Toplu Mesaj Silindi",
          color: Colors.Red,
          description: `**${messages.size}** mesaj toplu olarak silindi. Mesaj içerikleri kurtarılamaz.`,
          fields: [
            ["Kanal", channelLine(channel)],
            ["Silen", executorLine(entry)],
            ["Yazarlar", [...authors.entries()].map(([author, count]) => `${author}: \`${count}\``).join("\n").slice(0, 1024) || "`—`"],
          ],
        });
        return;
      }

      let message = a;
      if (message.partial) message = await message.fetch().catch(() => message);
      if (!message?.guild) return;
      if (message.author?.id === message.client.user.id) return;
      const guild = message.guild;

      if (this.eventName === Events.MessageDelete) {
        const entry = await recentAudit(guild, [AuditLogEvent.MessageDelete], message.author?.id,
          (log) => !log.extra?.channel?.id || log.extra.channel.id === message.channelId);
        await logEvent(guild, "message", {
          title: "🗑️ Mesaj Silindi",
          color: Colors.Red,
          description: `**${message.author?.tag ?? "Bilinmiyor"}** tarafından gönderilen mesaj silindi.`,
          fields: [
            ["Yazan", userLine(message.author)],
            ["Kanal", channelLine(message.channel)],
            ["İçerik", contentText(message.content)],
            ["Ekler", attachmentNames(message)],
            ["Embed / Sticker", `\`${message.embeds?.length ?? 0}\` / \`${message.stickers?.size ?? 0}\``, true],
            ["Silen (audit)", executorLine(entry)],
          ],
          footer: `Mesaj ID: ${message.id}`,
        });
        return;
      }

      // MessageUpdate
      const oldMessage = a;
      const newMessage = b;
      if (!newMessage?.guild) return;
      if (oldMessage.content === newMessage.content
        && oldMessage.embeds?.length === newMessage.embeds?.length
        && oldMessage.attachments?.size === newMessage.attachments?.size) return;
      await logEvent(newMessage.guild, "message", {
        title: "✏️ Mesaj Düzenlendi",
        color: Colors.Blue,
        description: `**${newMessage.author?.tag ?? "Bilinmiyor"}** mesajını düzenledi. [Mesaja git](${newMessage.url})`,
        fields: [
          ["Yazan", userLine(newMessage.author)],
          ["Kanal", channelLine(newMessage.channel)],
          ["Eski içerik", contentText(oldMessage.content)],
          ["Yeni içerik", contentText(newMessage.content)],
        ],
        footer: `Mesaj ID: ${newMessage.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[messageLog] ${err.message}`);
    }
  },
};
