# Akvaryum Paneli — V2.2.0 ek uygulama yaması

**24 Aralık 2026 · V2.1.0 üzerine isteğe bağlı güncelleme**

Bu yama önceki panelin görünümünü ve cihaz kontrolünü korur. Ana sürüm dosyaları değiştirilmedi; mevcut kurulum üzerine seçerek uygulayın.

> **[Yama ZIP dosyası](../../yamalar/v2.2.0/Akvaryum-Paneli-V2-2-0-Yama.zip)** — GitHub dosya sayfasında Download raw file ile indirin. ZIP içinde aynı kılavuz, kurulum dosyaları ve testler bulunur.

## 1. Eski ve yeni sürüm farkı

| Özellik | V2.1.0 | V2.2.0 yaması |
|---|---|---|
| Geliştirici menüsü | Tarayıcıya bağlı kayıt | Home Assistant sunucusunda kalıcı kayıt |
| Farklı cihazlar | Ayrı ayar kopyaları | Aynı kart kimliğiyle ortak profil |
| Yeniden açılış | Yerel veriye bağlı | Sunucudan geri yükleme |
| Eşzamanlı kayıt | Yerel depolama | Revizyon kontrolü; eski kayıt yeni ayarın üzerine yazılmaz |
| Özel arka planlar | Tarayıcıda saklanır | Sunucudaki panel profilinde saklanır |
| Araç ve varlık seçimi | Tarayıcıda saklanır | Sunucuda kalıcı |
| Dinamik efektler | Var | Korundu |

![Eski ve yeni kayıt mimarisi](gorseller/kalici-ayar-mimarisi.svg)

## 2. Örnek görünüm ve çalışma mantığı

![Önceki sürüm örnek panel görünümü](../../docs/v2-aktif.jpg)

*Önceki sürüme ait, mevcut depodaki örnek görsel. Yeni yamanın gerçek cihaz ekran görüntüsü değildir; panel tasarımı korunmuştur.*

![Yamaya özel açıklama grafiği](gorseller/profil-akisi.svg)

## 3. Kurulum — ortak eklenti (sadece bir defa)

1. Home Assistant yapılandırmanızın ve eski kart dosyalarının yedeğini alın.
2. Bu yamadaki `custom_components/umit_panel_ayarlar` klasörünü `/config/custom_components/` altına kopyalayın.
3. Mevcut `/config/configuration.yaml` dosyasının en üst seviyesine, daha önce yoksa, aşağıdaki satırı ekleyin. Tüm dosyayı değiştirmeyin.

```yaml
umit_panel_ayarlar:
```

4. Geliştirici Araçları → YAML → Yapılandırmayı kontrol et. Hata yoksa Home Assistant Core’u yeniden başlatın.
5. Diğer Ümit panellerine de yama uyguluyorsanız bu aynı ortak bileşeni tekrar yüklemeye gerek yoktur. Eklenti verilerini `/config/.storage/umit_panel_ayarlar` altında Home Assistant Storage API ile saklar; dosyayı elle düzenlemeyin.

## 4. Kurulum — kart dosyasını güncelleme

1. Bu yamadaki `www/akvaryum-panel-v21.js` dosyasını aynı göreli yol korunacak şekilde `/config/www/` içine kopyalayın. Önceki arka plan görselleri ve diğer kaynaklar yerinde kalmalı.
2. Ayarlar → Panolar → Kaynaklar bölümünde mevcut JavaScript modül URL’sini değiştirin; eski ve yeni kaynak URL’lerini birlikte eklemeyin.

```text
/local/akvaryum-panel-v21.js?v=2.2.0
```

3. Mevcut pano YAML ve `storage_key` kimliğini koruyun. Aynı kart türü ve dosya adı kalır; pano yeniden oluşturulmaz.
4. Önceden ayarların bulunduğu tarayıcıda, aynı Home Assistant adresinde yönetici hesabıyla Ctrl+F5 yapın. Sunucuda bu profil hiç oluşturulmamışsa mevcut yerel kayıt ilk açılışta taşınır.
5. Geliştirici menüsünden seçimleri denetleyip Kaydet’e basın. Yazma tamamlandığında pencere kapanır; hata durumunda eski ayarlar korunur ve kullanıcıya bildirilir. Eski tarayıcı verisi silinmişse geri getirilemez. Aynı profil için birden fazla cihazda farklı yerel kayıt varsa sunucuya ilk aktarılan kayıt önceliklidir.

## 5. Akvaryum ayarları

- **Arka plan:** hazır veya özel yüklenen görseli seçin. Özel görseller önceki davranış gibi küçük JPEG olarak tutulur; en fazla altı özel görsel.
- **Araçlar:** görünür/gizli LED, renk, parlaklık, arıtma, havalandırma ve LED ayrıntılarını seçin.
- **Ek varlıklar:** su sıcaklığı, su kalitesi ve yemleme cihazı seçimlerini kontrol edin.
- Her bağımsız akvaryum kartının `storage_key` değerini farklı belirleyin; eski kartın kimliğini değiştirmeyin. Kimlik yoksa önceki ad + üç temel varlık birleşimi kullanılır.
- Görsel kabarcık ve dalgalanma efektleri gerçek su kalitesi ölçümü değildir. Bu ayar eklentisi otomatik yemleme veya arıtma kontrolü eklemez.

## 6. Test ve sorun giderme

1. Zararsız bir görünüm seçimini değiştirin ve Kaydet’e basın.
2. Panoyu kapatıp açın; aynı kimlikle farklı cihazda kontrol edin.
3. Güvenli koşullarda HA’yı yeniden başlatın; ayarlar korunmalı.
4. Eski tarayıcıya geri dönüp yeni sunucu kaydını kontrol edin.
5. İki oturumda aynı anda düzenleme yapıldıysa eski revizyon reddedilebilir: menüyü kapatıp yeniden açın.

| Sorun | Çözüm |
|---|---|
| Sunucu ayar deposuna erişilemiyor | Eklenti klasörü, configuration.yaml, Core yeniden başlatma ve günlükleri kontrol edin. |
| Kart görünmüyor | Kaynak URL ve modül türünü kontrol edin; çift kayıt bırakmayın. |
| Eski seçim görünmüyor | Aynı HA adresi, tarayıcı, kart kimliği ve yönetici hesabıyla deneyin. |
| Ayar kaydedilemiyor | Yönetici yetkisini, disk durumunu ve profil sınırını kontrol edin. |
| Geri dönüş | Eski JS ve kaynak URL’lerini yedekten geri yükleyin. Yeni sunucu ayarlarının eski tarayıcı modeline otomatik geri aktarımı yoktur. |

Depo sınırları: profil başına 3 MiB, tüm profiller için 24 MiB ve 150 kayıt anahtarı. Ayar okuma oturum açmış HA kullanıcılarına açıktır; yalnızca yöneticiler yazabilir veya sıfırlayabilir. HA yapılandırma yedeklerine ayar deposunu dahil edin.

### Yerel doğrulama (simülasyon)

```bash
python tests/test_repository.py
node tests/test-store.cjs
node tests/test-aquarium.cjs
```

Testler disk kaydı/yeniden yükleme, eski tarayıcı göçü, revizyon çakışması, reset, hata durumları ve ilgili kartın davranışlarını simüle eder. **Gerçek Home Assistant sunucusu, kombi ve fiziksel cihazlarla canlı doğrulama yapılmamıştır.** Şemalar açıklama amaçlıdır; saha ölçümü değildir.

## 7. İlgili ek yamalar

- [Ev İklimi • Kalorifer Paneli V1.3.0](https://github.com/umit-akin/EvIklimiPaneli/tree/main/yamalar/v1.3.0)
- [Kapı & Pencere Sensor Paneli V1.2.0](https://github.com/umit-akin/Kapi-Pencere-Sensor-Paneli/tree/main/yamalar/v1.2.0)

MiTartı ve Home Assistant Kullanıcı Menüsü için bu güncellemede kod yaması gerekmiyor; mevcut ayarlar zaten pano/YAML yapılandırmasına bağlıdır.
