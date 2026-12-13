import { UserInputError } from "../../Utils/errors.js";
import { PermissionsBitField, EmbedBuilder, Colors } from "discord.js";
import Guild from "../../Database/schemas/Guild.js";
import { GUARDS, LOG_KEYS, settings } from "../../Utils/guard.js";
import { MESSAGE_OPTIONS, RAID_OPTIONS, policyValue } from "../../Utils/policy.js";
import { snowflake, duration, recordCase, report } from "../../Utils/command.js";

const dot = (v) => v ? "🟢" : "🔴";
const ch = (id) => id ? `<#${id}>` : "`—`";
const rl = (id) => id ? `<@&${id}>` : "`—`";
const GUARD_NAMES_EN = {
  ban: "Ban", kick: "Kick", bot: "Bot", raid: "Raid", channel: "Channel", role: "Role",
  emoji: "Emoji", sticker: "Sticker", webhook: "Webhook", server: "Server", message: "Message",
  tag: "Tag", timeout: "Timeout",
};
const fmtMs = (ms, isTurkish = true) => {
  const total = Math.max(0, Math.floor(Number(ms) / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [];
  if (d) parts.push(`${d}${isTurkish ? "g" : "d"}`);
  if (h) parts.push(`${h}${isTurkish ? "sa" : "h"}`);
  if (m) parts.push(`${m}${isTurkish ? "dk" : "m"}`);
  if (s || !parts.length) parts.push(`${s}${isTurkish ? "sn" : "s"}`);
  return parts.join(" ");
};

export const commandBase = {
  name: "settings",
  aliases: ["ayarlar"],
  description: "Sistem durumunu gösterir.",
  perms: PermissionsBitField.Flags.ManageGuild,
  cooldown: 5,
  async run(client, message, args) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const data = await settings(message.guild.id);
    if (args[0]) {
      const [sub, key, raw] = args;
      const set = {};
      if (sub === "log") {
        if (!LOG_KEYS.has(key)) throw new UserInputError(isTurkish ? "Geçerli bir log sistemi girin." : "Enter a valid log system.");
        const channel = message.guild.channels.cache.get(snowflake(raw));
        if (!channel?.isTextBased() || channel.isThread?.()) throw new UserInputError(isTurkish ? "Geçerli log kanalı seçin." : "Select a valid log channel.");
        if (channel.permissionsFor(message.guild.roles.everyone)?.has(PermissionsBitField.Flags.ViewChannel)) throw new UserInputError(isTurkish ? "Log kanalı herkese açık olamaz. Önce @everyone için Kanalı Görüntüle iznini kapatın." : "Log channel cannot be public. Disable View Channel for @everyone first.");
        set[`logs.${key}`] = channel.id;
      } else if (sub === "mesaj" || sub === "message" || sub === "raid") {
        if ((sub === "mesaj" || sub === "message") && ["hariç-ekle","haric-ekle","exclude-add","hariç-kaldır","haric-kaldir","exclude-remove"].includes(key)) {
          const id = snowflake(raw);
          if (!message.guild.channels.cache.get(id)?.isTextBased()) throw new UserInputError(isTurkish ? "Geçerli kanal seçin." : "Select a valid channel.");
          await Guild.updateOne({ guildId: message.guild.id }, { [["hariç-ekle","haric-ekle","exclude-add"].includes(key) ? "$addToSet" : "$pull"]: { "messagePolicy.ignoredChannels": id } }, { upsert: true });
          return message.reply(isTurkish ? "✅ Mesaj korumasının kanal istisnası güncellendi. Token sızıntısı kontrolü devam eder." : "✅ Message protection channel exception updated. Token leak scanning still applies.");
        }
        set[`${(sub === "mesaj" || sub === "message") ? "messagePolicy" : "raidPolicy"}.${key}`] = policyValue((sub === "mesaj" || sub === "message") ? MESSAGE_OPTIONS : RAID_OPTIONS, key, raw, isTurkish);
      } else if (sub === "uyarı" || sub === "uyari" || sub === "warning") {
        const threshold = Number(key), ms = duration(raw);
        if (!Number.isInteger(threshold) || threshold < 1 || threshold > 20 || !ms) throw new UserInputError(isTurkish ? "Kullanım: ayarlar uyarı <1..20> <1m|1h|1d>" : "Usage: settings warning <1..20> <1m|1h|1d>");
        set["warningPolicy.threshold"] = threshold;
        set["warningPolicy.timeoutMs"] = ms;
      } else if (sub === "politikalar" || sub === "policies") {
        const m = data.messagePolicy?.toObject?.() ?? data.messagePolicy ?? {};
        const r = data.raidPolicy?.toObject?.() ?? data.raidPolicy ?? {};
        const w = data.warningPolicy?.toObject?.() ?? data.warningPolicy ?? {};
        const ignored = (m.ignoredChannels ?? []).map((id) => `<#${id}>`).join(", ") || (isTurkish ? "`Yok`" : "`None`");
        return report(message, isTurkish ? "Koruma politikaları" : "Protection policies", [
          [isTurkish ? "Mesaj" : "Message", [
            `${isTurkish ? "Davet linkleri" : "Invite links"}: ${m.invites ? (isTurkish?"🟢 Açık":"🟢 On") : (isTurkish?"🔴 Kapalı":"🔴 Off")}`,
            `${isTurkish ? "Scam linkleri" : "Scam links"}: ${m.scam ? (isTurkish?"🟢 Açık":"🟢 On") : (isTurkish?"🔴 Kapalı":"🔴 Off")}`,
            `${isTurkish ? "Mention limiti" : "Mention limit"}: \`${m.mentions ?? "—"}\``,
            `${isTurkish ? "Flood" : "Flood"}: \`${m.flood ?? "—"}\` ${isTurkish?"mesaj":"messages"} / \`${fmtMs(m.floodWindowMs ?? 0, isTurkish)}\``,
            `${isTurkish ? "Tekrar" : "Duplicates"}: \`${m.duplicates ?? "—"}\``,
            `${isTurkish ? "Emoji limiti" : "Emoji limit"}: \`${m.emojis ?? "—"}\``,
            `${isTurkish ? "Büyük harf" : "Caps"}: \`%${m.capsPercent ?? "—"}\` (${isTurkish?"min":"min"} ${m.capsMinLength ?? "—"} ${isTurkish?"karakter":"chars"})`,
            `${isTurkish ? "Mesaj timeout" : "Message timeout"}: \`${fmtMs(m.timeoutMs ?? 0, isTurkish)}\``,
            `${isTurkish ? "İstisna kanallar" : "Ignored channels"}: ${ignored}`,
          ].join("\n")],
          [isTurkish ? "Raid" : "Raid", [
            `${isTurkish ? "Katılım penceresi" : "Join window"}: \`${fmtMs(r.windowMs ?? 0, isTurkish)}\``,
            `${isTurkish ? "Raid süresi" : "Raid duration"}: \`${fmtMs(r.durationMs ?? 0, isTurkish)}\``,
            `${isTurkish ? "Min. hesap yaşı" : "Min account age"}: \`${r.minAccountAgeHours ?? 0}\` ${isTurkish?"saat":"hours"}${(r.minAccountAgeHours ?? 0) === 0 ? (isTurkish?" (Kapalı)":" (Off)") : ""}`,
          ].join("\n")],
          [isTurkish ? "Uyarı" : "Warning", [
            `${isTurkish ? "Eşik" : "Threshold"}: \`${w.threshold ?? "—"}\` ${isTurkish?"uyarı":"warnings"}`,
            `${isTurkish ? "Timeout süresi" : "Timeout duration"}: \`${fmtMs(w.timeoutMs ?? 0, isTurkish)}\``,
          ].join("\n")],
        ]);
      } else throw new UserInputError(isTurkish ? "Kullanım: ayarlar [log|mesaj|raid|uyarı|politikalar]. Ayrıntı: yardım settings" : "Usage: settings [log|message|raid|warning|policies]. Details: help settings");
      await Guild.updateOne({ guildId: message.guild.id }, { $set: set }, { upsert: true, runValidators: true });
      await recordCase(message, "settings", message.guild.id, args.join(" "));
      return message.reply((isTurkish ? "✅ Ayarlar güncellendi: " : "✅ Settings updated: ") + Object.entries(set).map(([k, v]) => `${k} = ${v}`).join(", "));
    }
    const g = (k) => data?.guards?.[k];
    const guardName = (key, def) => isTurkish ? def.name : (GUARD_NAMES_EN[key] ?? def.name);
    const fields = Object.entries(GUARDS).map(([key, def]) => ({
      name: `${dot(g(key)?.enabled)} ${guardName(key, def)}`,
      value: key === "tag"
        ? `${isTurkish ? "Rol" : "Role"}: ${rl(data?.tagRole)}`
        : `${ch(data?.logs?.[key])} · ${g(key)?.punish ?? "—"}`,
      inline: true,
    }));
    const extraLogs = ["member", "name", "voice", "invite", "jail", "punish", "guard"]
      .map((key) => `\`${key}\`: ${ch(data?.logs?.[key])}`).join("\n");
    fields.push(
      { name: isTurkish ? "🧾 Ek loglar" : "🧾 Extra logs", value: extraLogs || "`—`" },
      { name: isTurkish ? "🎖️ Karantina" : "🎖️ Quarantine", value: `${rl(data?.quarantineRole)}`, inline: true },
      { name: "📋 Safelist", value: isTurkish ? `\`${data?.safelist?.length ?? 0}\` kişi` : `\`${data?.safelist?.length ?? 0}\` user(s)`, inline: true },
      { name: isTurkish ? "🔒 Kilit" : "🔒 Lock", value: isTurkish ? `\`${(data?.disabledChannels?.length ?? 0) + (data?.commandChannels?.length ?? 0)}\` kanal` : `\`${(data?.disabledChannels?.length ?? 0) + (data?.commandChannels?.length ?? 0)}\` channel(s)`, inline: true },
      { name: isTurkish ? "Eşikler" : "Thresholds", value: `Ban ${data.limits.ban} • Kick ${data.limits.kick} • ${isTurkish ? "Katılım" : "Joins"} ${data.limits.joins} • ${isTurkish ? "Susturma" : "Timeout"} ${data.limits.timeout}` },
      { name: isTurkish ? "Politikalar" : "Policies", value: isTurkish ? "Ayrıntı: ayarlar politikalar • Değiştirme: yardım settings" : "Details: settings policies • Change: help settings" },
    );
    return message.channel.send({ embeds: [new EmbedBuilder().setColor(Colors.Blurple)
      .setTitle(`⚙️ ${message.guild.name}`).addFields(fields).setTimestamp()] });
  },
};
