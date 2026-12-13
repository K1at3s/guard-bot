import { UserInputError } from "../../Utils/errors.js";
import { PermissionsBitField, EmbedBuilder, Colors, ChannelType } from "discord.js";
import Guild from "../../Database/schemas/Guild.js";
import { settings, activeGuardBotIds, sendLog } from "../../Utils/guard.js";
import { report } from "../../Utils/command.js";

// kanal adı -> logs anahtarı (emoji adları Discord kanal listesinde görünür)
// Kanal adları sunucu diline göre seçilir: [Türkçe, İngilizce, logs anahtarı]
const LOG_CATEGORY = { tr: "📋・loglar", en: "📋・logs" };
const LOGS = [
  ["🎉・giriş-çıkış-log", "🎉・joins-leaves-log", "member"],
  ["💬・mesaj-log", "💬・message-log", "message"],
  ["✨・isim-log", "✨・name-log", "name"],
  ["⛔・ban-log", "⛔・ban-log", "ban"],
  ["👢・kick-log", "👢・kick-log", "kick"],
  ["🔒・jail-log", "🔒・jail-log", "jail"],
  ["🚫・ceza-log", "🚫・punishment-log", "punish"],
  ["🌐・koruma-log", "🌐・guard-log", "guard"],
  ["🔒・mod-log", "🔒・mod-log", "mod"],
  ["📺・kanal-log", "📺・channel-log", "channel"],
  ["🎭・rol-log", "🎭・role-log", "role"],
  ["😊・emoji-log", "😊・emoji-log", "emoji"],
  ["🏷️・sticker-log", "🏷️・sticker-log", "sticker"],
  ["🪝・webhook-log", "🪝・webhook-log", "webhook"],
  ["🌐・sunucu-log", "🌐・server-log", "server"],
  ["🏷️・tag-log", "🏷️・tag-log", "tag"],
  ["🚨・raid-log", "🚨・raid-log", "raid"],
  ["⏳・timeout-log", "⏳・timeout-log", "timeout"],
  ["🤖・bot-log", "🤖・bot-log", "bot"],
  ["🔗・davet-log", "🔗・invite-log", "invite"],
  ["📢・ses-log", "📢・voice-log", "voice"],
];

export const commandBase = {
  name: "setup",
  aliases: ["kurulum"],
  description: "Log kanallarını kurar, guardları varsayılanlarla açar.",
  perms: PermissionsBitField.Flags.Administrator,
  cooldown: 10,
  async run(client, message, args) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const { guild } = message;
    const log = client.logger;
    try {
      const mode = args[0] ?? "kur";
      if (!["kur","install","onar","repair","kontrol","check"].includes(mode)) throw new UserInputError(isTurkish ? "Kullanım: setup kur/install|onar/repair|kontrol/check" : "Usage: setup install/repair/check");
      const data = await settings(guild.id);
      const categoryName = isTurkish ? LOG_CATEGORY.tr : LOG_CATEGORY.en;
      if (mode === "kontrol" || mode === "check") return report(message, isTurkish ? "Kurulum kontrolü" : "Setup check", [[isTurkish?"Kategori":"Category", guild.channels.cache.has(data.logCategoryId) ? (isTurkish?"Var":"OK") : (isTurkish?"Eksik":"Missing")], [isTurkish?"Log kanalları":"Log channels", LOGS.map(([, , key]) => key + ": " + (guild.channels.cache.get(data.logs?.[key])?.isTextBased() ? (isTurkish?"Var":"OK") : (isTurkish?"Eksik":"Missing"))).join("\n")], [isTurkish?"Onarma":"Repair", isTurkish ? "setup onar — korumaların durumunu değiştirmeden logları onarır" : "setup repair — repairs logs without changing guard states"]]);

      const me = await guild.members.fetchMe();
      const botIds = [...new Set([me.id, ...activeGuardBotIds(data)])];
      const privateOverwrites = [{ id: guild.id, type: 0, deny: [PermissionsBitField.Flags.ViewChannel] },
        ...botIds.map((id) => ({ id, type: 1, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.EmbedLinks] }))];
      let category = data.logCategoryId ? guild.channels.cache.get(data.logCategoryId) : null;
      if (!category || category.type !== ChannelType.GuildCategory) {
        category = await guild.channels.create({
          name: categoryName, type: ChannelType.GuildCategory,
          permissionOverwrites: privateOverwrites,
        });
        await Guild.updateOne({ guildId: guild.id }, { $set: { logCategoryId: category.id } }, { upsert: true });
      } else if (category.name !== categoryName) {
        await category.setName(categoryName, isTurkish ? "Guard: log kategori adı güncellendi" : "Guard: log category name updated").catch((err) => log.error(`[Setup] kategori adı: ${err.message}`));
      }
      await category.permissionOverwrites.set(privateOverwrites, isTurkish ? "Guard: özel log kategorisi" : "Guard: private log category");

      const set = { logCategoryId: category.id };
      const lines = [];
      for (const [nameTr, nameEn, key] of LOGS) {
        const name = isTurkish ? nameTr : nameEn;
        let ch = guild.channels.cache.get(data.logs?.[key])
          ?? category.children.cache.find((c) => (c.name === nameTr || c.name === nameEn) && c.type === ChannelType.GuildText);
        if (ch?.type !== ChannelType.GuildText) ch = null;
        if (!ch) {
          ch = await guild.channels.create({ name, type: ChannelType.GuildText, parent: category.id, permissionOverwrites: privateOverwrites });
        } else if (ch.name !== name) {
          await ch.setName(name, isTurkish ? "Guard: log kanalı adı güncellendi" : "Guard: log channel name updated").catch((err) => log.error(`[Setup] kanal adı (${key}): ${err.message}`));
        }
        await ch.permissionOverwrites.set(privateOverwrites, isTurkish ? "Guard: özel log kanalı" : "Guard: private log channel");
        set[`logs.${key}`] = ch.id;
        await Guild.updateOne({ guildId: guild.id }, { $set: { [`logs.${key}`]: ch.id } }, { upsert: true });
        lines.push(`${ch} → ${key}`);
      }
      for (const key of ["ban", "kick", "bot", "channel", "role", "emoji", "sticker", "webhook", "server", "message", "raid", "timeout"]) {
        if (mode === "kur" || mode === "install") set[`guards.${key}.enabled`] = true;
      }
      await Guild.updateOne({ guildId: guild.id }, { $set: set }, { upsert: true });
      log.info(`[Setup] ${guild.name}: kurulum tamamlandı (${message.author.tag}).`);
      await sendLog(guild, "guard", new EmbedBuilder().setColor(Colors.Green)
        .setTitle(isTurkish ? "📋 Log Kurulumu Tamamlandı" : "📋 Log Setup Complete")
        .setDescription(isTurkish ? `**${lines.length}** log kanalı hazır.` : `**${lines.length}** log channels are ready.`)
        .addFields({ name: isTurkish ? "Kurulumu yapan" : "Installed by", value: `${message.author.tag} (\`${message.author.id}\`)`, inline: true })
        .setTimestamp());
      return message.channel.send({ embeds: [new EmbedBuilder().setColor(Colors.Green)
        .setTitle(isTurkish ? "✅ Kurulum Tamamlandı" : "✅ Setup Complete").setDescription(lines.join("\n")).setTimestamp()] });
    } catch (err) {
      log.error(`[Setup] ${err.message}`);
      return message.channel.send(isTurkish ? "❌ Kurulum hatası. Botun **Kanal Yönetimi** yetkisini, rol sırasını ve sunucu izinlerini kontrol edin." : "❌ Setup error. Check the bot's Manage Channels permission, role hierarchy, and server permissions.");
    }
  },
};
