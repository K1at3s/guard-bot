import { Events, Colors, AuditLogEvent } from "discord.js";
import { settings } from "../Utils/guard.js";
import { logEvent, executorLine, recentAudit } from "../Utils/logging.js";

const text = (value) => value === null || value === undefined || value === "" ? "`—`" : `\`${String(value).slice(0, 180)}\``;

export default {
  name: Events.GuildUpdate,
  roles: ["guard3"],
  async execute(a, b) {
    try {
      const guild = b;
      if (!guild) return;
      const data = await settings(guild.id);
      if (data.guards.server?.enabled) return; // koruma açıkken ayrıntılı guard kaydı gider

      const fields = [
        ["name", "Sunucu adı"], ["description", "Açıklama"], ["verificationLevel", "Doğrulama seviyesi"],
        ["explicitContentFilter", "Açık içerik filtresi"], ["defaultMessageNotifications", "Varsayılan bildirim"],
        ["afkTimeout", "AFK süresi"], ["afkChannelId", "AFK kanalı"], ["systemChannelId", "Sistem kanalı"],
        ["rulesChannelId", "Kurallar kanalı"], ["publicUpdatesChannelId", "Güncelleme kanalı"],
        ["preferredLocale", "Tercih edilen dil"], ["vanityURLCode", "Özel davet adresi"],
      ];
      const changes = fields
        .filter(([key]) => a[key] !== b[key])
        .map(([key, label]) => `**${label}:** ${text(a[key])} → ${text(b[key])}`);
      if ((a.icon ?? null) !== (b.icon ?? null)) changes.push(`**Simge:** ${a.icon ? "Değişti" : "Eklendi/Kaldırıldı"}`);
      if ((a.banner ?? null) !== (b.banner ?? null)) changes.push(`**Afiş:** ${a.banner ? "Değişti" : "Eklendi/Kaldırıldı"}`);
      if (!changes.length) return;

      const entry = await recentAudit(guild, [AuditLogEvent.GuildUpdate], guild.id);
      await logEvent(guild, "server", {
        title: "🌐 Sunucu Ayarları Güncellendi",
        color: Colors.Blue,
        thumbnail: guild.iconURL({ size: 128 }),
        fields: [
          ["Sunucu", `${guild.name} (\`${guild.id}\`)`],
          ["Değişiklikler", changes.join("\n").slice(0, 1024)],
          ["Yetkili", executorLine(entry)],
        ],
      });
    } catch (err) {
      b?.client?.logger?.error(`[generalServerLog] ${err.message}`);
    }
  },
};
