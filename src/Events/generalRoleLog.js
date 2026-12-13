import { Events, Colors, AuditLogEvent, PermissionsBitField } from "discord.js";
import { settings } from "../Utils/guard.js";
import { logEvent, executorLine, recentAudit } from "../Utils/logging.js";

const color = (role) => role.hexColor === "#000000" ? "`Varsayılan`" : `\`${role.hexColor}\``;

export default {
  name: [Events.GuildRoleCreate, Events.GuildRoleDelete, Events.GuildRoleUpdate],
  roles: ["guard2"],
  async execute(a, b) {
    try {
      const role = b ?? a;
      const guild = role?.guild;
      if (!guild) return;
      const data = await settings(guild.id);
      if (data.guards.role?.enabled) return; // koruma açıkken ayrıntılı guard kaydı gider

      if (this.eventName === Events.GuildRoleCreate) {
        await logEvent(guild, "role", {
          title: "🎭 Rol Oluşturuldu",
          color: Colors.Green,
          fields: [
            ["Rol", `${role} (\`${role.id}\`)`],
            ["Renk", color(role), true],
            ["Sıra", `\`${role.position}\``, true],
            ["Yönetilen", role.managed ? "Evet" : "Hayır", true],
            ["İzinler", role.permissions.toArray().slice(0, 20).join(", ") || "`—`"],
          ],
          footer: `ID: ${role.id}`,
        });
        return;
      }

      if (this.eventName === Events.GuildRoleDelete) {
        const entry = await recentAudit(guild, [AuditLogEvent.RoleDelete], role.id);
        await logEvent(guild, "role", {
          title: "🗑️ Rol Silindi",
          color: Colors.Red,
          fields: [
            ["Rol", `\`${role.name}\` (\`${role.id}\`)`],
            ["Renk", color(role), true],
            ["Sıra", `\`${role.position}\``, true],
            ["Üye sayısı", `\`${role.members?.size ?? 0}\``, true],
            ["Silen", executorLine(entry)],
          ],
          footer: `ID: ${role.id}`,
        });
        return;
      }

      // Rol güncellemesi
      const oldRole = a;
      const newRole = b;
      const changes = [];
      for (const [key, label] of [["name", "Ad"], ["hexColor", "Renk"], ["hoist", "Ayrı göster"], ["mentionable", "Etiketlenebilir"], ["position", "Sıra"]]) {
        if (oldRole[key] !== newRole[key]) changes.push(`**${label}:** \`${oldRole[key] ?? "—"}\` → \`${newRole[key] ?? "—"}\``);
      }
      if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) {
        const before = new PermissionsBitField(oldRole.permissions.bitfield);
        const after = new PermissionsBitField(newRole.permissions.bitfield);
        const added = after.toArray().filter((permission) => !before.has(permission));
        const removed = before.toArray().filter((permission) => !after.has(permission));
        if (added.length) changes.push(`**Eklenen izinler:** ${added.join(", ")}`);
        if (removed.length) changes.push(`**Kaldırılan izinler:** ${removed.join(", ")}`);
      }
      if (!changes.length) return;
      const entry = await recentAudit(guild, [AuditLogEvent.RoleUpdate], newRole.id);
      await logEvent(guild, "role", {
        title: "✏️ Rol Güncellendi",
        color: Colors.Blue,
        fields: [
          ["Rol", `${newRole} (\`${newRole.id}\`)`],
          ["Değişiklikler", changes.join("\n").slice(0, 1024)],
          ["Yetkili", executorLine(entry)],
        ],
        footer: `ID: ${newRole.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[generalRoleLog] ${err.message}`);
    }
  },
};
