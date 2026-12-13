import { Events, Colors } from "discord.js";
import { logEvent, userLine, channelLine, truncate } from "../Utils/logging.js";

const ACTION_TYPE = { 1: "Mesajı engelle", 2: "Uyarı gönder", 3: "Susturma uygula", 4: "Etkileşimi engelle" };
const TRIGGER_TYPE = { 1: "Anahtar kelime", 2: "Spam", 3: "Anahtar kelime ön ayarı", 4: "Mention spam", 5: "Özel anahtar kelime" };

export default {
  name: [
    Events.AutoModerationRuleCreate, Events.AutoModerationRuleUpdate, Events.AutoModerationRuleDelete,
    Events.AutoModerationActionExecution,
  ],
  roles: ["guard3"],
  async execute(a, b) {
    try {
      if (this.eventName === Events.AutoModerationActionExecution) {
        const execution = a;
        const guild = execution?.guild;
        if (!guild) return;
        const rule = await guild.autoModerationRules.fetch(execution.ruleId).catch(() => null);
        await logEvent(guild, "guard", {
          title: "🤖 AutoMod Kuralı Tetiklendi",
          color: Colors.Orange,
          fields: [
            ["Kural", rule ? `\`${rule.name}\` (\`${rule.id}\`)` : `\`${execution.ruleId}\``],
            ["Tetikleyici", TRIGGER_TYPE[execution.ruleTriggerType] ?? String(execution.ruleTriggerType ?? "—"), true],
            ["Aksiyon", ACTION_TYPE[execution.action?.type] ?? String(execution.action?.type ?? "—"), true],
            ["Kullanıcı", userLine(execution.member?.user ?? execution.user)],
            ["Kanal", channelLine(execution.channel)],
            ["Eşleşen içerik", truncate(execution.matchedContent ?? execution.content ?? "—", 500)],
          ],
          footer: `Kural ID: ${execution.ruleId}`,
        });
        return;
      }

      const isUpdate = this.eventName === Events.AutoModerationRuleUpdate;
      const rule = isUpdate ? b : a;
      const guild = rule?.guild;
      if (!guild) return;
      const action = this.eventName === Events.AutoModerationRuleCreate
        ? "Oluşturuldu" : isUpdate ? "Güncellendi" : "Silindi";
      const changes = isUpdate
        ? (b && a ? ["name", "eventType", "triggerType", "enabled", "exemptRoles", "exemptChannels"]
          .filter((key) => String(a[key]) !== String(b[key]))
          .map((key) => `**${key}:** \`${String(a[key] ?? "—")}\` → \`${String(b[key] ?? "—")}\``).join("\n") : "")
        : "";
      await logEvent(guild, "guard", {
        title: `🤖 AutoMod Kuralı ${action}`,
        color: this.eventName === Events.AutoModerationRuleDelete ? Colors.Red
          : this.eventName === Events.AutoModerationRuleCreate ? Colors.Green : Colors.Blue,
        fields: [
          ["Kural", `\`${rule.name ?? "—"}\` (\`${rule.id}\`)`],
          ["Tetikleyici", TRIGGER_TYPE[rule.triggerType] ?? String(rule.triggerType ?? "—"), true],
          ["Durum", rule.enabled ? "🟢 Açık" : "🔴 Kapalı", true],
          ...(changes ? [["Değişiklikler", changes.slice(0, 1024)]] : []),
        ],
        footer: `ID: ${rule.id}`,
      });
    } catch (err) {
      (b ?? a)?.client?.logger?.error(`[autoModLog] ${err.message}`);
    }
  },
};
