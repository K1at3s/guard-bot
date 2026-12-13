import { UserInputError } from "../../Utils/errors.js";
import { Colors, EmbedBuilder, PermissionsBitField } from "discord.js";
import { raidMode, sendLog, settings } from "../../Utils/guard.js";
import { duration, recordCase, report } from "../../Utils/command.js";
export const commandBase = {
  name: "panik", aliases: ["panic", "beast"], description: "Süreli katılım engeli açar, kapatır ve kalan süreyi gösterir.", perms: PermissionsBitField.Flags.Administrator, cooldown: 5,
  async run(client, message, args) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const SUB = {
      "durum": "durum", status: "durum", info: "durum",
      "kapat": "kapat", close: "kapat", disable: "kapat", off: "kapat",
      "aç": "aç", ac: "aç", on: "aç", enable: "aç", open: "aç",
    };
    const sub = SUB[args[0]] ?? args[0] ?? "durum";
    if (["durum","status","info"].includes(sub)) {
      const data = await settings(message.guild.id);
      return report(message, isTurkish ? "Panik modu" : "Panic mode", [[isTurkish?"Durum":"Status", data.raidUntil > new Date() ? (isTurkish?"Aktif • <t:":"Active • <t:") + Math.floor(data.raidUntil.getTime() / 1000) + (isTurkish?":R> biter":":R> ends") : (isTurkish?"Kapalı":"Off")]]);
    }
    if (["kapat","close","disable","off"].includes(sub)) {
      await raidMode.off(message.guild.id);
      await recordCase(message, "panic-off", message.guild.id, isTurkish ? "Manuel kapatma" : "Manual disable");
      await sendLog(message.guild, "guard", new EmbedBuilder().setColor(Colors.Green)
        .setTitle("✅ Panik Modu Kapatıldı")
        .addFields({ name: "Yetkili", value: `${message.author.tag} (\`${message.author.id}\`)`, inline: true })
        .setTimestamp());
      return message.reply(isTurkish ? "🔓 Panik modu kapatıldı." : "🔓 Panic mode disabled.");
    }
    if (sub !== "aç") throw new UserInputError(isTurkish ? "Kullanım: panik aç [10m] | kapat | durum" : "Usage: panic on [10m] | off | status");
    const ms = duration(args[1] ?? "10m", 3600000);
    if (!ms || ms < 60000) throw new UserInputError(isTurkish ? "Panik süresi 1 dakika–1 saat arasında olmalı." : "Panic duration must be between 1 minute and 1 hour.");
    await raidMode.on(message.guild.id, ms);
    await recordCase(message, "panic-on", message.guild.id, isTurkish ? "Manuel açma" : "Manual enable", { durationMs: ms });
    await sendLog(message.guild, "guard", new EmbedBuilder().setColor(Colors.Red)
      .setTitle("🚨 Panik Modu Açıldı")
      .addFields(
        { name: "Yetkili", value: `${message.author.tag} (\`${message.author.id}\`)`, inline: true },
        { name: "Süre", value: `\`${ms / 60000} ${isTurkish ? "dakika" : "minutes"}\``, inline: true },
      ).setTimestamp());
    return report(message, isTurkish ? "Panik modu açıldı" : "Panic mode enabled", [[isTurkish?"Süre":"Duration", ms / 60000 + " " + (isTurkish?"dakika":"minutes")], [isTurkish?"Davranış":"Behavior", isTurkish ? "Muaf olmayan yeni katılımlar atılır. guard1 veya all botunun çalışması gerekir." : "Non-exempt new joins are kicked. guard1 or all bot must be running."]]);
  },
};
