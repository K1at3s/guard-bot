import { EmbedBuilder, Colors } from "discord.js";
import config from "../../Base/config.js";

export const commandBase = {
  name: "yardım", aliases: ["yardim", "help"],
  description: "Komutları ve erişim gereksinimlerini gösterir.", cooldown: 5,
  async run(client, message, args) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const requested = args[0]?.toLowerCase();
    const command = client.commands.get(requested) ?? client.commands.get(client.commandAliases.get(requested));
    const category = requested && [...client.commands.values()].some((c) => c.category === requested) ? requested : null;
    if (requested && !command && !category) return message.reply(isTurkish ? "❌ Komut veya kategori bulunamadı. Kategoriler: info, mod, guard, setup, owner" : "❌ Command or category not found. Categories: info, mod, guard, setup, owner");
    const commands = command ? [command] : [...client.commands.values()].filter((c) =>
      (!category || c.category === category) && (!c.ownerOnly || config.owners.includes(message.author.id)) && (!c.perms || message.member.permissions.has(c.perms)));
    const displayName = (c) => isTurkish ? c.name : (c.nameEn ?? c.name);
    const T = isTurkish ? {
      missing: "Açıklama yok.", usage: "Kullanım", category: "Kategori", cooldown: "Bekleme",
      seconds: "sn", botPerms: "Bot yetkileri", noPerm: "Özel yetki gerekmiyor", access: "Erişim",
      owners: "Bot sahipleri", trusted: "Ayar değişiklikleri için sahip veya güvenli listedeki yetkili",
      everyone: "Komut yetkisi olan üyeler", aliases: "Diğer adlar", none: "Yok", example: "Örnek",
      title: "Guard Bot • Komut rehberi", footer: `Ayrıntı: ${config.prefix}yardım komut • Güvenlik kontrolü: ${config.prefix}kontrol`,
    } : {
      missing: "No description.", usage: "Usage", category: "Category", cooldown: "Cooldown",
      seconds: "s", botPerms: "Bot permissions", noPerm: "No special permission required", access: "Access",
      owners: "Bot owners", trusted: "Owner or trusted authority for settings changes",
      everyone: "Members with command permission", aliases: "Aliases", none: "None", example: "Example",
      title: "Guard Bot • Command guide", footer: `Detail: ${config.prefix}help command • Security check: ${config.prefix}check`,
    };
    const lines = commands.map((c) => {
      const description = isTurkish ? (c.description || T.missing) : (c.descriptionEn ?? c.description ?? T.missing);
      const base = `**${config.prefix}${displayName(c)}** — ${description}`;
      if (!command) return base;
      const usage = isTurkish ? c.usage : (c.usageEn ?? c.usage);
      const example = isTurkish ? c.examples?.[0] : (c.examplesEn?.[0] ?? c.examples?.[0]);
      const access = c.ownerOnly ? T.owners : c.trustedOnly ? T.trusted : T.everyone;
      const perms = (c.botPerms ?? []).join(", ") || T.noPerm;
      return `${base}\n${T.usage}: ${config.prefix}${displayName(c)} ${usage || ""}\n${T.category}: ${c.category} • ${T.cooldown}: ${c.cooldown ?? 3} ${T.seconds}\n${T.botPerms}: ${perms}\n${T.access}: ${access}\n${T.aliases}: ${(c.aliases ?? []).join(", ") || T.none}${example ? `\n${T.example}: ${config.prefix}${displayName(c)} ${example}` : ""}`;
    });
    const pages = [];
    let page = "";
    for (const line of lines) {
      if ((page + line).length > 3500) { pages.push(page); page = ""; }
      page += `${line}\n`;
    }
    if (page) pages.push(page);
    for (const description of pages) await message.channel.send({ embeds: [new EmbedBuilder()
      .setColor(Colors.Blurple).setTitle(T.title).setDescription(description)
      .setFooter({ text: T.footer })] });
  },
};
