import { Events, Colors, AuditLogEvent, User } from "discord.js";
import {
  logEvent, userLine, memberLine, roleNames, roleDiff, recentAudit, executorLine, time,
} from "../Utils/logging.js";

const overtime = (member, now = Date.now()) => (member.communicationDisabledUntilTimestamp ?? 0) > now;

export default {
  name: [Events.GuildMemberAdd, Events.GuildMemberRemove, Events.GuildMemberUpdate, Events.UserUpdate],
  roles: ["guard1"],
  async execute(a, b) {
    try {
      // Kullanıcı adı değişimi guildMemberUpdate üretmez; UserUpdate ile yakalanır.
      if (a instanceof User && b instanceof User) {
        if (a.username === b.username && a.globalName === b.globalName && a.discriminator === b.discriminator) return;
        for (const guild of b.client.guilds.cache.values()) {
          if (!guild.members.cache.has(b.id)) continue;
          await logEvent(guild, "name", {
            title: "✨ Kullanıcı Adı Değişti",
            color: Colors.Blue,
            thumbnail: b.displayAvatarURL(),
            fields: [
              ["Kullanıcı", userLine(b)],
              ["Eski ad", `\`${a.tag}\``],
              ["Yeni ad", `\`${b.tag}\``],
            ],
            footer: `ID: ${b.id}`,
          });
        }
        return;
      }

      const member = b ?? a;
      if (!member?.guild) return;
      const { guild } = member;

      if (this.eventName === Events.GuildMemberAdd) {
        await logEvent(guild, "member", {
          title: "🎉 Üye Sunucuya Katıldı",
          color: Colors.Green,
          thumbnail: member.user.displayAvatarURL(),
          description: `${member} sunucuya katıldı.`,
          fields: [
            ["Kullanıcı", userLine(member.user)],
            ["Hesap oluşturulma", `${time(member.user.createdTimestamp, "f")} (${time(member.user.createdTimestamp, "R")})`],
            ["Üye sayısı", `\`${guild.memberCount}\``, true],
            ["Bot", member.user.bot ? "Evet" : "Hayır", true],
            ["Roller", roleNames(member)],
          ],
          footer: `ID: ${member.id}`,
        });
        return;
      }

      if (this.eventName === Events.GuildMemberRemove) {
        const entry = await recentAudit(guild, [AuditLogEvent.MemberKick, AuditLogEvent.MemberBanAdd], member.id);
        const reason = entry?.action === AuditLogEvent.MemberBanAdd
          ? "Banlandı"
          : entry?.action === AuditLogEvent.MemberKick ? "Atıldı (kick)" : "Ayrıldı / kaynak bilinmiyor";
        await logEvent(guild, "member", {
          title: "📤 Üye Sunucudan Ayrıldı",
          color: Colors.Orange,
          thumbnail: member.user.displayAvatarURL(),
          description: `**${member.user.tag}** sunucudan ayrıldı.`,
          fields: [
            ["Kullanıcı", userLine(member.user)],
            ["Ayrılış türü", reason, true],
            ["Katılma", member.joinedTimestamp ? `${time(member.joinedTimestamp, "f")} (${time(member.joinedTimestamp, "R")})` : "`—`"],
            ["Üye sayısı", `\`${guild.memberCount}\``, true],
            ["Roller", roleNames(member)],
            ["Yetkili", executorLine(entry)],
          ],
          footer: `ID: ${member.id}`,
        });
        return;
      }

      if (this.eventName === Events.GuildMemberUpdate) {
        const oldMember = a;
        const newMember = b;

        if (oldMember.nickname !== newMember.nickname) {
          const entry = await recentAudit(guild, [AuditLogEvent.MemberUpdate], newMember.id,
            (log) => log.changes?.some((change) => change.key === "nick"));
          await logEvent(guild, "name", {
            title: "✨ Takma Ad Değişti",
            color: Colors.Blue,
            thumbnail: newMember.user.displayAvatarURL(),
            fields: [
              ["Üye", memberLine(newMember)],
              ["Eski takma ad", oldMember.nickname ? `\`${oldMember.nickname}\`` : "`—`"],
              ["Yeni takma ad", newMember.nickname ? `\`${newMember.nickname}\`` : "`—`"],
              ["Yetkili", executorLine(entry)],
            ],
            footer: `ID: ${newMember.id}`,
          });
        }

        const { added, removed } = roleDiff(oldMember, newMember);
        if (added.length || removed.length) {
          const entry = await recentAudit(guild, [AuditLogEvent.MemberRoleUpdate], newMember.id,
            (log) => log.changes?.some((change) => ["$add", "$remove"].includes(change.key)));
          await logEvent(guild, "member", {
            title: "🎭 Üye Rolleri Güncellendi",
            color: Colors.Blurple,
            thumbnail: newMember.user.displayAvatarURL(),
            fields: [
              ["Üye", memberLine(newMember)],
              ["Eklenen roller", added.length ? added.map((role) => `${role}`).join(", ") : "`—`"],
              ["Çıkarılan roller", removed.length ? removed.map((role) => `${role}`).join(", ") : "`—`"],
              ["Yetkili", executorLine(entry)],
            ],
            footer: `ID: ${newMember.id}`,
          });
        }

        const oldTimeout = overtime(oldMember);
        const newTimeout = overtime(newMember);
        if (oldTimeout !== newTimeout || (newTimeout && oldMember.communicationDisabledUntilTimestamp !== newMember.communicationDisabledUntilTimestamp)) {
          const entry = await recentAudit(guild, [AuditLogEvent.MemberUpdate], newMember.id,
            (log) => log.changes?.some((change) => change.key === "communication_disabled_until"));
          await logEvent(guild, "timeout", {
            title: newTimeout ? "⏳ Susturma Uygulandı" : "🔊 Susturma Kaldırıldı",
            color: newTimeout ? Colors.Yellow : Colors.Green,
            thumbnail: newMember.user.displayAvatarURL(),
            fields: [
              ["Üye", memberLine(newMember)],
              ["Durum", newTimeout ? "Susturuldu" : "Susturma kaldırıldı", true],
              ["Bitiş", newTimeout ? time(newMember.communicationDisabledUntilTimestamp, "f") : "`—`", true],
              ["Yetkili", executorLine(entry)],
            ],
            footer: `ID: ${newMember.id}`,
          });
        }
      }
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[memberLog] ${err.message}`);
    }
  },
};
