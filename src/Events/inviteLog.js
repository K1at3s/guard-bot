import { Events, Colors, AuditLogEvent } from "discord.js";
import { logEvent, memberLine, channelLine, userLine, executorLine, recentAudit, time } from "../Utils/logging.js";
import { detectUsed, refresh } from "../Utils/inviteTracker.js";

export default {
  name: [Events.InviteCreate, Events.InviteDelete, Events.GuildMemberAdd],
  roles: ["guard3"],
  async execute(inviteOrMember) {
    try {
      const guild = inviteOrMember?.guild;
      if (!guild) return;

      if (this.eventName === Events.GuildMemberAdd) {
        const member = inviteOrMember;
        const used = await detectUsed(guild);
        if (!used) return;
        const { invite, previous } = used;
        await logEvent(guild, "invite", {
          title: "🔗 Davet Kullanıldı",
          color: Colors.Green,
          thumbnail: member.user.displayAvatarURL(),
          description: `**${member.user.tag}** bir davet ile sunucuya katıldı.`,
          fields: [
            ["Üye", memberLine(member)],
            ["Davet kodu", `\`${invite.code}\``, true],
            ["Davet eden", userLine(invite.inviter)],
            ["Kanal", channelLine(invite.channel)],
            ["Kullanım", `\`${previous} → ${invite.uses ?? "?"}\``, true],
            ["Üye sayısı", `\`${guild.memberCount}\``, true],
          ],
          footer: `ID: ${member.id}`,
        });
        return;
      }

      if (this.eventName === Events.InviteCreate) {
        const invite = inviteOrMember;
        await refresh(guild);
        await logEvent(guild, "invite", {
          title: "🔗 Davet Oluşturuldu",
          color: Colors.Blue,
          fields: [
            ["Kod", `\`${invite.code}\``, true],
            ["Kanal", channelLine(invite.channel)],
            ["Oluşturan", userLine(invite.inviter)],
            ["Kullanım", `\`${invite.uses ?? 0}\``, true],
            ["Maks. kullanım", invite.maxUses ? `\`${invite.maxUses}\`` : "`Sınırsız`", true],
            ["Bitiş", invite.expiresAt ? time(invite.expiresAt, "f") : "`—`", true],
            ["Geçici", invite.temporary ? "Evet" : "Hayır", true],
          ],
          footer: `Kod: ${invite.code}`,
        });
        return;
      }

      if (this.eventName === Events.InviteDelete) {
        const invite = inviteOrMember;
        const entry = await recentAudit(guild, [AuditLogEvent.InviteDelete], invite.code,
          (log) => !log.target?.code || log.target.code === invite.code);
        await refresh(guild);
        await logEvent(guild, "invite", {
          title: "🔗 Davet Silindi",
          color: Colors.Orange,
          fields: [
            ["Kod", `\`${invite.code}\``, true],
            ["Kanal", channelLine(invite.channel)],
            ["Kullanım", `\`${invite.uses ?? 0}\``, true],
            ["Silen", executorLine(entry)],
          ],
          footer: `Kod: ${invite.code}`,
        });
      }
    } catch (err) {
      inviteOrMember?.client?.logger?.error(`[inviteLog] ${err.message}`);
    }
  },
};
