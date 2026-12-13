# Changelog

## 2026-12-13

### Added
- **Emojili log kanalları:** `setup` artık `📋・loglar` kategorisinde `🎉・giriş-çıkış-log`, `💬・mesaj-log`, `✨・isim-log`, `⛔・ban-log`, `👢・kick-log`, `🔒・jail-log`, `🚫・ceza-log`, `🌐・koruma-log`, `🔒・mod-log`, `📺・kanal-log`, `🎭・rol-log`, `😊・emoji-log`, `🏷️・sticker-log`, `🪝・webhook-log`, `🌐・sunucu-log`, `🏷️・tag-log`, `🚨・raid-log`, `⏳・timeout-log`, `🤖・bot-log`, `🔗・davet-log`, `📢・ses-log` kanallarını oluşturur ve mevcut kanalları yeniden adlandırır.
- **Genel olay logları:** Üye katılma/ayrılma, takma ad/kullanıcı adı, rol değişimi, susturma, ses kanalı hareketleri, davet oluşturma/silme/kullanımı, mesaj silme/düzenleme/toplu silme, kanal/thread, rol, emoji/sticker, sunucu, webhook/entegrasyon, AutoMod, planlı etkinlik ve sahne olayları için ayrıntılı Türkçe embed kayıtları eklendi.
- **Guard ceza ve karantina logları:** Otomatik ban/kick/karantina cezaları `ceza-log` ve `jail-log` kanallarına; guard açma/kapatma, profil, limit, ceza modu ve panik değişiklikleri `koruma-log` kanalına yazılır.
- **Log komutları:** `ayarlar log` yeni `member`, `name`, `voice`, `invite`, `jail`, `punish`, `guard` anahtarlarını kabul eder; slash seçenekleri güncellendi.

### Changed
- **Presence:** Tüm botların aktivitesi `Playing PİST ❤️` olarak güncellendi.
- **Log başlıkları:** Mevcut guard loglarına kategori emojileri ve yetkili/hedef ID'leri eklendi; moderasyon kayıtları işlem türüne göre emoji ve ayrıntı alanı gösterir.
- **Lokalizasyon:** `setup` log kategori/kanal adları, kurulum logu ve `ayarlar` görünümü sunucu diline göre Türkçe/İngilizce üretilir. `snapshot` ve `komut-kanal` yanıtları da iki dilli hale getirildi; `komut-kanal` alt komut eşlemesi düzeltildi.
- **Tam iki dilli komutlar:** `yardım`, `ping`, `kontrol`, `sicil`, `say`, `guard`, `safelist`, `uyar`, `kurtar`, `lock`, `panik`, `kapat` ve ortak moderasyon yardımcılarındaki tüm yanıt, hata, sayfalama, gerekçe ve işlem kaydı metinleri sunucu diline göre Türkçe/İngilizce üretilir. Slash komut ve seçenek açıklamaları `Türkçe / English` biçiminden otomatik ayrılır; `commandCatalog` üzerinden İngilizce komut adı, açıklama, kullanım ve örnekler eklendi. Güvenli liste paneli ve yedek/kilit işlem hataları da iki dillidir.
- **Intentler:** `GuildVoiceStates`, `GuildScheduledEvents`, `AutoModerationConfiguration`, `AutoModerationExecution` eklendi.

## 2026-11-27

### Added
- **Slash komut desteği:** Tüm mevcut prefix komutları için slash komutları eklendi (`src/Utils/slash.js`).
- **Discord lokalizasyonu:** Slash komutları, alt komutlar, seçenekler ve choice değerleri için `nameLocalizations` / `descriptionLocalizations` eklendi. Desteklenen tüm Discord locale’leri doldurulur; `tr` için Türkçe, diğer locale’ler için İngilizce fallback kullanılır.
- **Mesaj i18n altyapısı:** `src/Utils/i18n.js` eklendi (`t()`, `resolveLocale()`, `localeFromContext()`). Prefix için `guild.preferredLocale`, slash için `interaction.locale/guildLocale` kullanılır; ortak hata mesajları ve `ban` komutu locale-aware hale getirildi.
- **Bilingual prefix alt komutlar:** Guard/setup/mod/yönetim komutlarında Türkçe ve İngilizce alt komut eşanlamlıları kabul edilir (örn. `aç/open`, `kapat/close`, `liste/list`, `bilgi/info`, `ceza/punish`, `politikalar/policies`, `uyarı/warning`).
- **Guard komutu sadeleştirme:** `guard` için daha kısa/anlaşılır kullanım, `durum` takma adı ve Türkçe sistem adları (örn. `rol`, `kanal`, `mesaj`) desteği eklendi.
- **Başlatma betikleri:** `baslat.bat`, `baslat-guard1.bat`, `baslat-guard2.bat`, `baslat-guard3.bat`, `baslat-snapshot.bat`, `baslat-ayri.bat` eklendi.
- **Owner ID’leri:** `.env` içindeki `OWNER_IDS` listesine ek ID’ler dahil edildi.

### Changed
- **README:** Detaylı komut kullanımı eklendi; README Türkçe + İngilizce bilingual yapıya çevrildi.
- **Presence:** Bot durumu `idle`, aktivite `Playing PİST ❤️` olarak güncellendi.
- **Ayarlar politikaları çıktısı:** `ayarlar politikalar` ham JSON yerine okunabilir etiketli çıktı gösterir.
- **Safelist listeleme:** Listele butonu ve `safelist liste` çıktısı `<@id> (\`id\`)` biçiminde gösterilir.
- **Slash kayıt:** `ready` olayında global slash komutları `PUT Routes.applicationCommands` ile kaydedilir; eski duplicate komutlar değiştirilir.

### Fixed
- **Snapshot overwrite şeması:** `Snapshot` şemasında overwrite `type` alanı Mongoose `type` anahtar çakışması nedeniyle yanlış yorumlanıyordu; `type: { type: Number }` olarak düzeltildi ve snapshot doğrulama hatası giderildi.
- **Ban ID desteği:** `.ban` artık sunucuda olmayan kullanıcıları da ID ile yasaklayabilir; mevcut yasak kontrolü ve korumalı ID kontrolleri eklendi.
