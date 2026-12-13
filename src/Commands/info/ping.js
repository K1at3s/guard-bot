import mongoose from "mongoose";
import { report } from "../../Utils/command.js";
export const commandBase = {
  name: "ping", aliases: ["pong"], description: "Gateway, mesaj, veritabanı gecikmesini ve sistem durumunu ölçer.", cooldown: 5,
  async run(client, message) {
    const isTurkish = message.isTurkish ?? message.interaction?.locale?.startsWith("tr") ?? (message.guild?.preferredLocale?.startsWith("tr") ?? true);
    const T = isTurkish ? {
      measuring: "🏓 Ölçülüyor...", notMeasured: "Ölçülmedi", message: "Mesaj", database: "Veritabanı",
      dbOff: "Bağlı değil", dbFail: "Ölçüm başarısız", role: "Görev", uptime: "Çalışma", minute: "dk", memory: "Bellek",
    } : {
      measuring: "🏓 Measuring...", notMeasured: "Not measured", message: "Message", database: "Database",
      dbOff: "Disconnected", dbFail: "Measurement failed", role: "Role", uptime: "Uptime", minute: "min", memory: "Memory",
    };
    const started = performance.now();
    const status = await message.channel.send(T.measuring);
    const messageMs = Math.round(performance.now() - started);
    let database = T.dbOff;
    if (mongoose.connection.readyState === 1) {
      const dbStart = performance.now();
      try { await mongoose.connection.db.admin().ping(); database = Math.round(performance.now() - dbStart) + " ms"; }
      catch { database = T.dbFail; }
    }
    const memory = Math.round(process.memoryUsage().rss / 1048576);
    return status.edit("🏓 Gateway: " + (client.ws.ping < 0 ? T.notMeasured : client.ws.ping + " ms") + " | " + T.message + ": " + messageMs + " ms | " + T.database + ": " + database + "\n" + T.role + ": " + client.role + " • " + T.uptime + ": " + Math.floor(process.uptime() / 60) + " " + T.minute + " • " + T.memory + ": " + memory + " MB");
  },
};
