import { UserInputError } from "../../Utils/errors.js";
import { PermissionsBitField } from "discord.js";
import Snapshot from "../../Database/schemas/Snapshot.js";
import config from "../../Base/config.js";
import { takeSnapshot, restoreGuild, snapshotPlan, MAX_SNAP } from "../../Utils/snapshot.js";
import { report, recordCase } from "../../Utils/command.js";

export const commandBase = {
  name: "snapshot",
  aliases: ["yedek"],
  description: "Sunucu yapısını yedekler / geri yükler.",
  perms: PermissionsBitField.Flags.Administrator,
  cooldown: 10,
  async run(client, message, args) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const [sub, no] = args;
    const log = client.logger;

    if (sub === "liste" || sub === "list") {
      const snaps = await Snapshot.find({ guildId: message.guild.id }).sort({ createdAt: -1 });
      if (!snaps.length) return message.channel.send(isTurkish
        ? "📭 Yedek yok. `.snapshot al` ile oluşturun (otomatik bot da periyodik alır)."
        : "📭 No snapshots. Create one with `.snapshot take` (the automatic bot also takes them periodically).");
      const lines = snaps.map((s, i) =>
        `\`${i + 1}.\` <t:${Math.floor(s.createdAt.getTime() / 1000)}:F> — ${s.roles.length} ${isTurkish ? "rol" : "roles"}, ${s.channels.length} ${isTurkish ? "kanal" : "channels"} (${isTurkish ? "alan" : "by"}: ${s.createdBy})`).join("\n");
      return message.channel.send((isTurkish ? "📸 **Yedekler:**\n" : "📸 **Snapshots:**\n") + lines
        + (isTurkish ? "\n\nYüklemek için: `.snapshot yükle <sıra>` (sadece sahipler)." : "\n\nTo restore: `.snapshot load <index>` (owners only)."));
    }

    if (sub === "yükle" || sub === "incele") {
      const index = Number(no ?? 1);
      if (!Number.isInteger(index) || index < 1 || index > MAX_SNAP) throw new UserInputError(isTurkish ? "Yedek sırası 1–3 arasında olmalı." : "Snapshot index must be between 1 and 3.");
      const snaps = await Snapshot.find({ guildId: message.guild.id }).sort({ createdAt: -1 });
      const snap = snaps[index - 1];
      if (!snap) throw new UserInputError(isTurkish ? "Yedek bulunamadı." : "Snapshot not found.");
      if (sub === "incele" || !["ONAY", "CONFIRM"].includes(args[2])) {
        await Promise.all([message.guild.roles.fetch(), message.guild.channels.fetch()]);
        const plan = snapshotPlan(message.guild, snap);
        return report(message, isTurkish ? "Yedek geri yükleme önizlemesi" : "Snapshot restore preview", [
          [isTurkish ? "Oluşturulacak" : "To create", `${plan.roles.length} ${isTurkish ? "rol" : "roles"} • ${plan.channels.length} ${isTurkish?"kanal":"channels"}`],
          [isTurkish ? "Mevcut" : "Existing", `${snap.roles.length - plan.roles.length} ${isTurkish ? "rol" : "roles"} • ${snap.channels.length - plan.channels.length} ${isTurkish?"kanal":"channels"}`],
          [isTurkish ? "Uygulama" : "Apply", isTurkish
            ? `snapshot yükle ${index} ONAY — yalnız eksik yapılar oluşturulur; üye yetkileri otomatik geri verilmez.`
            : `snapshot load ${index} CONFIRM — only missing structures are created; member permissions are not restored automatically.`],
        ]);
      }
      if (!config.owners.includes(message.author.id)) return message.channel.send(isTurkish ? "❌ Yükleme sadece bot sahiplerine açık." : "❌ Restore is only available to bot owners.");
      const status = await message.channel.send(isTurkish
        ? `⏳ Geri yükleme başladı (${snap.roles.length} rol, ${snap.channels.length} kanal)...`
        : `⏳ Restore started (${snap.roles.length} roles, ${snap.channels.length} channels)...`);
      try {
        const res = await restoreGuild(message.guild, snap, log);
        await recordCase(message, "snapshot-restore", message.guild.id, isTurkish ? `Yedek ${index}` : `Snapshot ${index}`, res);
        return status.edit(isTurkish
          ? `Geri yükleme tamamlandı.\n• Roller: ${res.roles} açıldı, ${res.rolesRe} mevcut kullanıldı\n• Kanallar: ${res.channels} açıldı, ${res.channelsRe} mevcut kullanıldı\n• Başarısız adım: ${res.failed}${res.errors.length ? "\n" + res.errors.slice(0, 10).join("\n") : ""}`
          : `Restore complete.\n• Roles: ${res.roles} created, ${res.rolesRe} existing reused\n• Channels: ${res.channels} created, ${res.channelsRe} existing reused\n• Failed steps: ${res.failed}${res.errors.length ? "\n" + res.errors.slice(0, 10).join("\n") : ""}`);
      } catch (err) {
        log.error(`[Snapshot] yükleme hatası: ${err.message}`);
        return status.edit(isTurkish ? "❌ Yükleme sırasında hata oluştu, kısmi tamamlanmış olabilir." : "❌ Restore failed; it may be partially applied.");
      }
    }

    if (sub !== "al") return message.channel.send(isTurkish ? "❌ Kullanım: `.snapshot al | liste | yükle <sıra>`" : "❌ Usage: `.snapshot take | list | load <index>`");
    const res = await takeSnapshot(message.guild, message.author.tag, log);
    return message.channel.send(isTurkish
      ? `📸 Yedek alındı: **${res.roles}** rol, **${res.channels}** kanal. (en fazla ${MAX_SNAP} yedek tutulur)`
      : `📸 Snapshot taken: **${res.roles}** roles, **${res.channels}** channels. (maximum ${MAX_SNAP} snapshots are kept)`);
  },
};
