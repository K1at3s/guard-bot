import { Events, Colors } from "discord.js";
import { logEvent, channelLine, userLine, time } from "../Utils/logging.js";

const SCHEDULED = [Events.GuildScheduledEventCreate, Events.GuildScheduledEventUpdate, Events.GuildScheduledEventDelete];
const STAGE = [Events.StageInstanceCreate, Events.StageInstanceUpdate, Events.StageInstanceDelete];

export default {
  name: [...SCHEDULED, ...STAGE],
  roles: ["guard3"],
  async execute(a, b) {
    try {
      const scheduled = SCHEDULED.includes(this.eventName);
      const isUpdate = [Events.GuildScheduledEventUpdate, Events.StageInstanceUpdate].includes(this.eventName);
      const item = isUpdate ? b : a;
      const guild = item?.guild;
      if (!guild) return;

      if (scheduled) {
        const event = item;
        const action = this.eventName === Events.GuildScheduledEventCreate
          ? "Oluşturuldu" : this.eventName === Events.GuildScheduledEventUpdate ? "Güncellendi" : "Silindi";
        await logEvent(guild, "server", {
          title: `📅 Etkinlik ${action}`,
          color: this.eventName === Events.GuildScheduledEventDelete ? Colors.Red
            : this.eventName === Events.GuildScheduledEventCreate ? Colors.Green : Colors.Blue,
          fields: [
            ["Etkinlik", `\`${event.name ?? "—"}\` (\`${event.id}\`)`],
            ["Kanal", channelLine(event.channel)],
            ["Oluşturan", userLine(event.creator)],
            ["Başlangıç", event.scheduledStartAt ? time(event.scheduledStartAt, "f") : "`—`", true],
            ["Durum", String(event.status ?? "—"), true],
            ["Açıklama", event.description || "`—`"],
          ],
          footer: `ID: ${event.id}`,
        });
        return;
      }

      const stage = item;
      const action = this.eventName === Events.StageInstanceCreate
        ? "Oluşturuldu" : this.eventName === Events.StageInstanceUpdate ? "Güncellendi" : "Silindi";
      await logEvent(guild, "voice", {
        title: `🎤 Sahne ${action}`,
        color: this.eventName === Events.StageInstanceDelete ? Colors.Red
          : this.eventName === Events.StageInstanceCreate ? Colors.Green : Colors.Blue,
        fields: [
          ["Kanal", channelLine(stage.channel)],
          ["Konu", stage.topic || "`—`"],
          ["Gizlilik", String(stage.privacyLevel ?? "—"), true],
        ],
        footer: `ID: ${stage.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[generalActivityLog] ${err.message}`);
    }
  },
};
