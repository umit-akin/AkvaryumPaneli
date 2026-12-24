# Akvaryum Paneli · Home Assistant

Akvaryum LED aydınlatmasını, arıtma sistemini ve havalandırmayı tek bir görsel Home Assistant panosunda yönetmek için geliştirilmiş bir Lovelace kartı. Gerçekçi bir bitkili tropikal akvaryum arka planında cihazların açık, kapalı ve erişilemez durumları gösterilir.

<p align="center"><img src="docs/ornek-panel.jpg" width="850" alt="Örnek akvaryum kontrol paneli; LED açık, arıtma açık, havalandırma kapalı; LED parlaklık ve renk kontrolleri"></p>

*Örnek tasarım görselidir. Gösterilen durumlar örnek verilerdir.*

## Özellikler

- RGB LED aydınlatmayı açma ve kapatma, desteklendiğinde renk ve parlaklık ayarı.
- Arıtma ve havalandırma anahtarlarının ayrı durum göstergeleri ve açma-kapama düğmeleri.
- LED durumuna göre kararan veya yaklaşık renk ve parlaklık gösteren akvaryum görseli.
- Home Assistant'ın kendi LED ayrıntıları penceresine erişim; entegrasyonun sunduğu ek renk sıcaklığı ve efekt seçenekleri burada yönetilebilir.
- Mobil ve masaüstü ekranlara uyumlu kart.
- JavaScript kaynağı gerektirmeyen yerleşik `picture-elements` alternatifi.
- Kurulumsuz HTML demo.

Panel mevcut Home Assistant cihaz varlıklarını kullanır. ELK-BLEDOM/BLEDOB gibi LED denetleyiciler Home Assistant'ta bir `light` varlığı sunuyorsa kullanılabilir. Panel Bluetooth cihazlarını doğrudan eşleştirmez veya yeni bir entegrasyon kurmaz. HACS gerekmez.

## 1. Ön koşullar

**Geliştirici Araçları → Durumlar** bölümünde LED, arıtma ve hava pompasına ait varlıkları bul. Aşağıdaki kimlikler örnektir. Kurulumda kendi kimliklerini kullan.

| YAML alanı | Örnek varlık | İşlev |
| --- | --- | --- |
| `light` | `light.akvaryum_led` | LED aydınlatma |
| `filter` | `switch.akvaryum_aritma` | Arıtma |
| `aeration` | `switch.akvaryum_havalandirma` | Hava pompası |
| `image` | `/local/akvaryum.jpg` | Arka plan |
| `name` | `Akvaryum` | Kart başlığı |

Renk ve parlaklık kontrolleri yalnızca LED varlığı bu özellikleri desteklediğinde gösterilir. Arıtma ve havalandırma anahtarlarının gerçekten hangi cihaza bağlı olduğunu kontrol et.

## 2. Kurulum — Özel kart

1. GitHub'da **Code → Download ZIP** seçeneğiyle depoyu indir ve aç.
2. [www/akvaryum-panel.js](www/akvaryum-panel.js) ve [www/akvaryum.jpg](www/akvaryum.jpg) dosyalarını Home Assistant'ın yapılandırma dizinindeki `www` klasörüne kopyala. Genellikle tam yollar `/config/www/akvaryum-panel.js` ve `/config/www/akvaryum.jpg` olur. `www` klasörünü ilk defa oluşturduysan Home Assistant'ı bir kez yeniden başlat.
3. **Ayarlar → Panolar → ⋮ → Kaynaklar → Kaynak ekle** yolunu aç. Kaynaklar görünmüyorsa profil ayarlarından Gelişmiş Mod'u etkinleştir.
4. URL alanına `/local/akvaryum-panel.js` yaz. Tür olarak **JavaScript Modülü** seç. Kaydet ve Ctrl + F5 ile sayfayı yenile.
5. Mevcut bir panoyu düzenle → **Kart ekle → Manuel** seçeneğine aşağıdaki YAML'ı yapıştır. Örnek varlık kimliklerini kendi varlıklarınla değiştir.

```yaml
type: custom:akvaryum-panel
name: Akvaryum
image: /local/akvaryum.jpg
light: light.akvaryum_led
filter: switch.akvaryum_aritma
aeration: switch.akvaryum_havalandirma
```

Hazır kart dosyası — [examples/kart.yaml](examples/kart.yaml)

### Ayrı bir akvaryum panosu oluşturmak

Home Assistant'ta yeni, boş bir pano oluştur. Pano menüsünden **Yapılandırmayı düzenle / Ham yapılandırma düzenleyicisi** ekranını aç. Tam pano yapılandırması için aşağıdaki YAML'ı kullan. Mevcut panonun kartlarını korumak istiyorsan yukarıdaki manuel kart yöntemini kullan.

```yaml
views:
  - title: Akvaryum
    path: akvaryum
    type: panel
    cards:
      - type: custom:akvaryum-panel
        name: Akvaryum
        image: /local/akvaryum.jpg
        light: light.akvaryum_led
        filter: switch.akvaryum_aritma
        aeration: switch.akvaryum_havalandirma
```

Hazır pano dosyası — [examples/pano.yaml](examples/pano.yaml)

## 3. Alternatif — Yerleşik kart (JavaScript gerekmez)

<p align="center"><img src="docs/ornek-yerlesik.jpg" width="650" alt="Akvaryum görselinde üç yerleşik Home Assistant durum simgesi"></p>

*Yerleşik kart için örnek tasarım görünümü.*

1. [www/akvaryum.jpg](www/akvaryum.jpg) dosyasını Home Assistant'ın `www` klasörüne kopyala.
2. Var olan panoya tek kart ekleyeceksen [examples/yerlesik-kart.yaml](examples/yerlesik-kart.yaml) dosyasının içeriğini **Manuel kart** düzenleyicisine yapıştır. Yeni, boş pano için [examples/yerlesik-pano.yaml](examples/yerlesik-pano.yaml) dosyasını ham yapılandırma düzenleyicisine yapıştır.
3. Üç varlık kimliğini kendi cihazlarına göre değiştir. Görseldeki simgeye dokunmak cihazı açıp kapatır, basılı tutmak Home Assistant'ın ayrıntı penceresini açar.

Yerleşik kart için özel bir JS kaynağı eklenmez. Renk ve parlaklık ayarları cihazın ayrıntılarından yapılır.

## 4. Kullanım

| Gösterge | Düğmeye dokunma | Diğer kontroller |
| --- | --- | --- |
| LED | Aç/kapat | Parlaklık kaydırıcısı, RGB renk seçici, LED ayrıntıları |
| Arıtma | Aç/kapat | Açık / kapalı / erişilemiyor |
| Havalandırma | Aç/kapat | Açık / kapalı / erişilemiyor |

Görsel temsili bir akvaryumdur. Fotoğraftaki balıklar ve hava kabarcıkları gerçek zamanlı kamera görüntüsü ya da pompanın fiziksel olarak çalıştığının kanıtı değildir. Açık/kapalı göstergeleri Home Assistant varlık durumuna dayanır. Panel otomatik zamanlama yapmaz; balıkların ihtiyaçlarına göre arıtma veya havalandırmayı kapatmadan önce dikkat et.

## 5. Kurulumsuz demo

Depoyu ZIP olarak indirdikten sonra [demo.html](demo.html) dosyasını tarayıcıda aç. Örnek LED rengini ve parlaklığını değiştir, arıtma ve hava pompası düğmelerine dokun. Demo gerçek cihazlara bağlanmaz.

## 6. Sorun giderme

| Sorun | Çözüm |
| --- | --- |
| `At path: views -- Expected an array value, but received: undefined` | Tek kart YAML'ı tüm pano düzenleyicisine yapıştırılmış. Tam pano örneğini kullan. |
| `Custom element doesn't exist: akvaryum-panel` | JS dosyasını, kaynak URL'sini ve JavaScript Modülü türünü kontrol et; Ctrl + F5 yap. |
| Görsel yüklenmiyor veya 404 | `/local/akvaryum.jpg` adresini tarayıcıda aç. Dosyanın Home Assistant'ın `www` klasöründe olduğunu kontrol et. |
| Varlık bulunamadı / erişilemiyor | Geliştirici Araçları → Durumlar bölümünden kimlikleri ve cihaz bağlantısını kontrol et. |
| Renk veya parlaklık kontrolü görünmüyor | LED'in `light` varlığına ve desteklenen renk modlarına bak. Açık durumda ayarlamayı dene. |
| JS kartı hâlâ görünmüyor | Yerleşik kart seçeneğini kullan veya tarayıcı konsolundaki hata mesajını incele. |

## Dosya yapısı

| Dosya veya klasör | İçerik |
| --- | --- |
| [www/akvaryum-panel.js](www/akvaryum-panel.js) | Özel Lovelace kartı |
| [www/akvaryum.jpg](www/akvaryum.jpg) | Akvaryum arka planı |
| [examples/](examples/) | Özel kart ve yerleşik kart için kart/pano YAML örnekleri |
| [demo.html](demo.html) | Örnek verilerle etkileşimli demo |
| [docs/](docs/) | Örnek tasarım görselleri |
| [tests/panel.test.cjs](tests/panel.test.cjs) | Durum ve cihaz komutu testleri |

## Test durumu

JavaScript sözdizimi, örnek sensör durumları, RGB ve parlaklık komutları, açma-kapama komutlarının doğru cihaz kimliğine yönlendirilmesi ve erişilemeyen cihazlara komut gönderilmemesi test edilmiştir.

```bash
node --check www/akvaryum-panel.js
node tests/panel.test.cjs
```

Gerçek Home Assistant cihazlarında uçtan uca kontrol henüz doğrulanmadı. Kart görünümü ekran genişliğine ve tarayıcıya göre değişebilir.

## İlgili belgeler

- [Home Assistant özel kart kaynakları](https://developers.home-assistant.io/docs/frontend/custom-ui/registering-resources/)
- [Picture elements kartı](https://www.home-assistant.io/dashboards/picture-elements/)
- [Panel görünümü](https://www.home-assistant.io/dashboards/panel/)
- [Home Assistant light entegrasyonu](https://www.home-assistant.io/integrations/light/)
