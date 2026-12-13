import { Events, Colors, AuditLogEvent } from "discord.js";
import { settings } from "../Utils/guard.js";
import { logEvent, executorLine, channelLine } from "../Utils/logging.js";

const ACTIONS = new Map([
  [AuditLogEvent.WebhookCreate, ["🪝 Webhook Oluşturuldu", Colors.Green, "Webhook oluşturuldu"]],
  [AuditLogEvent.WebhookUpdate, ["✏️ Webhook Güncellendi", Colors.Blue, "Webhook güncellendi"]],
  [AuditLogEvent.WebhookDelete, ["🗑️ Webhook Silindi", Colors.Red, "Webhook silindi"]],
  [AuditLogEvent.IntegrationCreate, ["🔌 Entegrasyon Eklendi", Colors.Green, "Entegrasyon eklendi"]],
  [AuditLogEvent.IntegrationUpdate, ["✏️ Entegrasyon Güncellendi", Colors.Blue, "Entegrasyon güncellendi"]],
  [AuditLogEvent.IntegrationDelete, ["🔌 Entegrasyon Kaldırıldı", Colors.Red, "Entegrasyon kaldırıldı"]],
]);

export default {
  name: Events.GuildAuditLogEntryCreate,
  roles: ["guard3"],
  async execute(entry, guild) {
    try {
      const action = ACTIONS.get(entry?.action);
      if (!action || !guild) return;
      const data = await settings(guild.id);
      if (data.guards.webhook?.enabled) return; // koruma açıkken ayrıntılı guard kaydı gider

      const [title, color] = action;
      const target = entry.target;
      const targetName = target?.name ?? target?.code ?? entry.targetId ?? "`Bilinmiyor`";
      const changes = (entry.changes ?? [])
        .map((change) => `**${change.key}:** \`${String(change.old ?? "—").slice(0, 120)}\` → \`${String(change.new ?? "—").slice(0, 120)}\``)
        .join("\n").slice(0, 1024);
      await logEvent(guild, "webhook", {
        title,
        color,
        fields: [
          ["Hedef", `\`${String(targetName).slice(0, 200)}\` (\`${entry.targetId ?? target?.id ?? "—"}\`)`],
          ["İşlem", action[2], true],
          ["Kanal", channelLine(entry.extra?.channel)],
          ["Yetkili", executorLine(entry)],
          ...(changes ? [["Değişiklikler", changes]] : []),
        ],
        footer: `Audit ID: ${entry.id}`,
      });
    } catch (err) {
      guild?.client?.logger?.error(`[generalWebhookLog] ${err.message}`);
    }
  },
};
