import { EmbedBuilder, Colors, PermissionsBitField } from "discord.js";
import mongoose from "mongoose";
import { settings, GUARDS } from "../../Utils/guard.js";

export const commandBase = {
  name: "kontrol", aliases: ["diagnostic", "check"], description: "Yetki, log, karantina ve veritabanı durumunu denetler.",
  perms: PermissionsBitField.Flags.ManageGuild, cooldown: 10,
  async run(client, message) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const T = isTurkish ? {
      title: "🛡️ Guard Bot • Güvenlik kontrolü", roleDb: "Görev / veritabanı", connected: "Bağlı", disconnected: "Bağlı değil",
      missingPerms: "Eksik bot yetkileri", noneMissing: "Eksik yok", logProblems: "Log sorunu olan korumalar", noProblems: "Sorun yok",
      quarantine: "Karantina rolü", quarantineOk: "Yönetilebilir ve yetkisiz; kanal izinlerini ayrıca inceleyin.",
      quarantineBad: "Ayarlanmamış veya uygun değil", panic: "Panik modu", panicEnds: "sona erer", off: "Kapalı",
      signals: "Bot durum sinyalleri", stale: "Durum sinyali eski", fresh: "Son durum sinyali güncel", noSignal: "Henüz durum sinyali yok",
      highRoles: "Bu botun üstündeki yetki rolleri", exemptions: "Muafiyetler",
      exemptValue: (a, b) => `${a} güvenli kullanıcı • ${b} kayıtlı guard botu`,
      footer: "Durum sinyali 60 saniyede yenilenir; anlık bağlantı garantisi değildir. Rol sırasını her bot için denetleyin.",
    } : {
      title: "🛡️ Guard Bot • Security check", roleDb: "Role / database", connected: "Connected", disconnected: "Disconnected",
      missingPerms: "Missing bot permissions", noneMissing: "None missing", logProblems: "Guards with log problems", noProblems: "No problems",
      quarantine: "Quarantine role", quarantineOk: "Manageable and permissionless; also review channel permissions.",
      quarantineBad: "Not set or not suitable", panic: "Panic mode", panicEnds: "ends", off: "Off",
      signals: "Bot status signals", stale: "Status signal is stale", fresh: "Latest status signal is fresh", noSignal: "No status signal yet",
      highRoles: "Authority roles above this bot", exemptions: "Exemptions",
      exemptValue: (a, b) => `${a} safelisted users • ${b} registered guard bots`,
      footer: "Status signals refresh every 60 seconds; this is not a live connection guarantee. Check role hierarchy for every bot.",
    };
    const data = await settings(message.guild.id);
    const me = await message.guild.members.fetchMe();
    const required = ["ViewAuditLog", "ManageRoles", "ManageChannels", "ManageWebhooks", "BanMembers", "KickMembers", "ModerateMembers"];
    const missing = required.filter((name) => !me.permissions.has(PermissionsBitField.Flags[name]));
    const role = message.guild.roles.cache.get(data.quarantineRole);
    const services = [...(data.services?.entries?.() ?? [])];
    const serviceText = services.map(([name, service]) => `${name}: ${Date.now() - service.lastSeen?.getTime() < 150000 ? T.fresh : T.stale} (${service.userId})`).join("\n") || T.noSignal;
    const highRoles = message.guild.roles.cache.filter((r) => r.id !== message.guild.id && !r.managed && r.permissions.bitfield !== 0n && r.comparePositionTo(me.roles.highest) >= 0);
    const problems = [];
    for (const [key, guard] of Object.entries(GUARDS)) {
      if (!data.guards[key]?.enabled) continue;
      const channel = message.guild.channels.cache.get(data.logs?.[key]);
      if (!channel?.isTextBased() || !channel.permissionsFor(me)?.has([PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.EmbedLinks])) {
        problems.push(isTurkish ? guard.name : key);
      }
    }
    return message.channel.send({ embeds: [new EmbedBuilder().setColor(missing.length || problems.length ? Colors.Yellow : Colors.Green)
      .setTitle(T.title).addFields(
        { name: T.roleDb, value: `${client.role} / ${mongoose.connection.readyState === 1 ? T.connected : T.disconnected}` },
        { name: T.missingPerms, value: missing.join(", ") || T.noneMissing },
        { name: T.logProblems, value: problems.join(", ") || T.noProblems },
        { name: T.quarantine, value: role?.editable && !role.managed && role.permissions.bitfield === 0n ? T.quarantineOk : T.quarantineBad },
        { name: T.panic, value: data.raidUntil > new Date() ? `<t:${Math.floor(data.raidUntil.getTime() / 1000)}:R> ${T.panicEnds}` : T.off },
        { name: T.signals, value: serviceText.slice(0, 1024) },
        { name: T.highRoles, value: highRoles.map((r) => r.name).join(", ").slice(0, 1024) || (isTurkish ? "Yok" : "None") },
        { name: T.exemptions, value: T.exemptValue(data.safelist.length, data.guardBots.length) },
      ).setFooter({ text: T.footer }).setTimestamp()] });
  },
};
