export const commandCatalog = {
  ban: {
    usage: "<@üye|ID> [sebep] [--sil=0..7]", examples: ["@üye reklam --sil=1"], botPerms: ["BanMembers"],
    nameEn: "ban", descriptionEn: "Bans a member or ID and optionally deletes up to 7 days of messages.",
    usageEn: "<@member|ID> [reason] [--sil=0..7]", examplesEn: ["@member advertising --sil=1"],
  },
  kick: {
    usage: "<@üye|ID> [sebep]", examples: ["@üye kural ihlali"], botPerms: ["KickMembers"],
    nameEn: "kick", descriptionEn: "Kicks a member after checking the role hierarchy.",
    usageEn: "<@member|ID> [reason]", examplesEn: ["@member rule violation"],
  },
  timeout: {
    usage: "<@üye|ID> <1h30m|dakika|kaldır|durum> [sebep]", botPerms: ["ModerateMembers"],
    nameEn: "timeout", descriptionEn: "Applies, removes, or shows a member timeout; maximum 28 days.",
    usageEn: "<@member|ID> <1h30m|minutes|remove|status> [reason]",
  },
  unban: {
    usage: "<ID> [sebep]", botPerms: ["BanMembers"],
    nameEn: "unban", descriptionEn: "Verifies an existing ban and removes it with a reason.",
    usageEn: "<ID> [reason]",
  },
  uyar: {
    usage: "<@üye|ID> [sebep] | liste [ID] [sayfa] | sil <kayıt-ID> | temizle <ID>", botPerms: ["ModerateMembers"],
    nameEn: "warn", descriptionEn: "Issues warnings; lists member/server warnings; deletes one record or clears all.",
    usageEn: "<@member|ID> [reason] | list [ID] [page] | delete <record-ID> | clear <ID>",
    examples: ["@üye spam", "liste", "temizle 123456789012345678"],
    examplesEn: ["@member spam", "list", "clear 123456789012345678"],
  },
  lock: {
    usage: "[aç|kapat|durum] [#kanal] [sebep]", botPerms: ["ManageChannels"],
    nameEn: "lock", descriptionEn: "Locks a channel and restores the previous send permission when unlocked.",
    usageEn: "[open|close|status] [#channel] [reason]",
  },
  panik: {
    usage: "<aç [1m..1h]|kapat|durum>", trustedOnly: true,
    nameEn: "panic", descriptionEn: "Enables a timed join lock, disables it, and shows the remaining time.",
    usageEn: "<on [1m..1h]|off|status>",
  },
  kurtar: {
    usage: "<liste [sayfa]|uygula ONAY [en-fazla-100]>", botPerms: ["BanMembers"],
    nameEn: "recovery", descriptionEn: "Lists bans and removes a limited number with explicit confirmation.",
    usageEn: "<list [page]|apply CONFIRM [max-100]>",
  },
  snapshot: {
    usage: "<al|liste|incele <sıra>|yükle <sıra> ONAY>", botPerms: ["ManageRoles", "ManageChannels"], trustedOnly: true,
    nameEn: "snapshot", descriptionEn: "Backs up and restores the server structure.",
    usageEn: "<take|list|inspect <index>|load <index> CONFIRM>",
  },
  guard: {
    usage: "<durum|bilgi <sistem>|aç <sistem|tümü>|kapat <sistem|tümü>|ceza <sistem> <karantina|kick|ban>|limit <ban|kick|katılım|susturma> <1..100>|profil <dengeli|sıkı>>", trustedOnly: true,
    nameEn: "guard", descriptionEn: "Manages guard systems, punishment modes, limits, and profiles.",
    usageEn: "<status|info <system>|on <system|all>|off <system|all>|punish <system> <quarantine|kick|ban>|limit <ban|kick|joins|timeout> <1..100>|profile <balanced|strict>>",
  },
  settings: {
    usage: "[log <sistem> <#kanal>|mesaj <ayar> <değer>|raid <ayar> <değer>|uyarı <eşik> <süre>|politikalar]", trustedOnly: true,
    nameEn: "settings", descriptionEn: "Shows system status and updates log, message, raid, and warning settings.",
    usageEn: "[log <system> <#channel>|message <setting> <value>|raid <setting> <value>|warning <threshold> <duration>|policies]",
  },
  setup: {
    usage: "[kontrol|onar|kur]", botPerms: ["ManageChannels"], trustedOnly: true,
    nameEn: "setup", descriptionEn: "Creates log channels and enables guards with default settings.",
    usageEn: "[check|repair|install]",
  },
  "komut-kanal": {
    usage: "<liste [sayfa]|sadece|aç|kapat|çıkar|her-yer> [#kanal]", trustedOnly: true,
    nameEn: "command-channel", descriptionEn: "Lists, adds, removes, and disables command channels.",
    usageEn: "<list [page]|only|open|close|remove|everywhere> [#channel]",
  },
  "güvenli-liste": {
    usage: "[ekle <ID>|kaldır <ID>|liste [sayfa]|kontrol <ID>]",
    nameEn: "safelist", descriptionEn: "Manages the safelist with a button panel (owners only).",
    usageEn: "[add <ID>|remove <ID>|list [page]|check <ID>]",
    examplesEn: ["add 123456789012345678", "list"],
  },
  karantina: {
    usage: "<@rol|durum|kapat|listele [sayfa]|bırak <@üye|ID>>", botPerms: ["ManageRoles"], trustedOnly: true,
    nameEn: "quarantine", descriptionEn: "Configures the quarantine role, lists members, and releases them safely.",
    usageEn: "<@role|status|close|list [page]|release <@member|ID>>",
  },
  "tag-rol": {
    usage: "<aç @rol|kapat|durum|eşitle>", botPerms: ["ManageRoles"], trustedOnly: true,
    nameEn: "tag-role", descriptionEn: "Configures the safe tag role and syncs existing members.",
    usageEn: "<open @role|close|status|sync>",
  },
  say: {
    usage: "[detay]",
    nameEn: "say", descriptionEn: "Shows server statistics.",
    usageEn: "[detail]",
  },
  ping: {
    usage: "",
    nameEn: "ping", descriptionEn: "Measures gateway, message, and database latency plus system status.",
    usageEn: "",
  },
  kontrol: {
    usage: "",
    nameEn: "check", descriptionEn: "Checks permissions, logs, quarantine, and database status.",
    usageEn: "",
  },
  yardım: {
    usage: "[komut|kategori]",
    nameEn: "help", descriptionEn: "Shows commands, usage, and access requirements.",
    usageEn: "[command|category]",
  },
  kapat: {
    usage: "[durum|ONAY]",
    nameEn: "shutdown", descriptionEn: "Shows bot status; shuts down this process with explicit confirmation.",
    usageEn: "[status|CONFIRM]",
  },
  sicil: {
    usage: "<ID> [sayfa]",
    nameEn: "history", descriptionEn: "Shows a member's recorded moderation history with pagination.",
    usageEn: "<ID> [page]",
  },
};
