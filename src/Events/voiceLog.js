import { Events, Colors } from "discord.js";
import { logEvent, memberLine, channelLine } from "../Utils/logging.js";

export default {
  name: Events.VoiceStateUpdate,
  roles: ["guard2"],
  async execute(oldState, newState) {
    try {
      const member = newState.member ?? oldState.member;
      const guild = newState.guild ?? oldState.guild;
      if (!member || !guild) return;

      const fields = [["Üye", memberLine(member)]];
      let title = null;
      let color = Colors.Blurple;

      if (oldState.channelId !== newState.channelId) {
        if (!oldState.channelId && newState.channelId) {
          title = "🔊 Sese Katıldı";
          color = Colors.Green;
          fields.push(["Kanal", channelLine(newState.channel)]);
        } else if (oldState.channelId && !newState.channelId) {
          title = "🔇 Sesten Ayrıldı";
          color = Colors.Orange;
          fields.push(["Kanal", channelLine(oldState.channel)]);
        } else {
          title = "🔀 Ses Kanalı Değişti";
          color = Colors.Blue;
          fields.push(["Eski kanal", channelLine(oldState.channel)], ["Yeni kanal", channelLine(newState.channel)]);
        }
      }

      const changes = [];
      const flag = (label, before, after) => {
        if (before === after) return;
        changes.push(`${label}: ${before ? "✅" : "❌"} → ${after ? "✅" : "❌"}`);
      };
      flag("Sunucu susturma", oldState.serverMute, newState.serverMute);
      flag("Sunucu sağırlaştırma", oldState.serverDeaf, newState.serverDeaf);
      flag("Kendi susturma", oldState.selfMute, newState.selfMute);
      flag("Kendi sağırlaştırma", oldState.selfDeaf, newState.selfDeaf);
      flag("Kamera", oldState.selfVideo, newState.selfVideo);
      flag("Yayın", oldState.streaming, newState.streaming);

      if (changes.length) {
        if (!title) {
          title = "🎙️ Ses Durumu Değişti";
          color = Colors.Yellow;
          fields.push(["Kanal", channelLine(newState.channel ?? oldState.channel)]);
        }
        fields.push(["Değişiklikler", changes.join("\n")]);
      }

      if (!title) return;
      if (newState.channelId) fields.push(["Kanal üye sayısı", `\`${newState.channel?.members?.size ?? "—"}\``, true]);
      await logEvent(guild, "voice", {
        title,
        color,
        thumbnail: member.user.displayAvatarURL(),
        fields,
        footer: `ID: ${member.id}`,
      });
    } catch (err) {
      (newState ?? oldState)?.client?.logger?.error(`[voiceLog] ${err.message}`);
    }
  },
};
