# Akvaryum Paneli · Home Assistant V2.1.0

## Ek uygulama yaması — V2.2.0 (24 Aralık 2026)

Akvaryum ayarları artık Home Assistant sunucusunda saklanır; arka planlar, araçlar ve ek varlık seçimleri korunur.

- [**Yama dosyası (ZIP)**](yamalar/v2.2.0/Akvaryum-Paneli-V2-2-0-Yama.zip) — mevcut V2.1.0 kurulumunuza ek olarak uygulayın.
- [**Adım adım yama kurulumu ve değişiklikler**](yamalar/v2.2.0/README.md) — örnek görseller, çalışma grafikleri, önceki/yeni sürüm farkı, test ve sorun giderme.
- [Ortak ayar mimarisi](yamalar/v2.2.0/gorseller/kalici-ayar-mimarisi.svg) · [Panel profili grafiği](yamalar/v2.2.0/gorseller/profil-akisi.svg).

![Kalıcı ayar güncellemesi](yamalar/v2.2.0/gorseller/kalici-ayar-mimarisi.svg)

> Yama, mevcut V2.1.0 kaynaklarını değiştirmez. Aşağıdaki ana sürüm belgeleri önceki çalışma biçimini açıklar. Yeni yama için yukarıdaki kendi kurulum kılavuzunu kullanın. Fiziksel HA kurulumu canlı olarak doğrulanmamıştır.


Gerçekçi, dinamik akvaryum paneli. Sağ alt köşedeki **⚙ Geliştirici menüsü** ile görünümü ve araçları kişiselleştir.

## V2.1.0 — Yeni geliştirici menüsü

- İki hazır arka plan: önceki tropikal bitkili akvaryum ve yeni kayalık Iwagumi akvaryum.
- JPG, PNG ve WebP yükleme (maks. 12 MB), seçim kutusu, özel görsel kaldırma (en fazla 6 özel arka plan).
- LED, arıtma, havalandırma, parlaklık, renk ve LED ayrıntıları için bağımsız göster/gizle kutuları.
- Sıcaklık ve su kalitesi sensörü ile yemleme makinesi seçicileri. Varlıkların gerçek durumu görüntülenir; yemleme başlatmak için onay alınır.
- Kaydet ve Vazgeç. Görseller ve ayarlar tarayıcının yerel depolamasında saklanır; farklı cihazlarda ayrı ayarlamak gerekir.
- V2.0 animasyonları korunur. Gizlenen araçların cihazları çalışmaya ve animasyonları etkilemeye devam eder.

<p align="center"><img src="www/akvaryum-iwagumi.jpg" width="760" alt="Yeni kayalık tropikal akvaryum arka planı"></p>

**[Etkileşimli V2.1 demosu](demo-v21.html)** — depoyu ZIP olarak indirip tarayıcıda aç. Dişli menüsü ve örnek sıcaklık, pH ve yemleme verileriyle çalışır. Gerçek cihazlara komut göndermez.

### V2.1.0 kurulum / güncelleme

1. `www/akvaryum-panel-v21.js`, `www/akvaryum-v2.jpg`, `www/akvaryum-iwagumi.jpg` dosyalarını Home Assistant yapılandırma dizinindeki `www` klasörüne kopyala.
2. Ayarlar → Panolar → ⋮ → Kaynaklar → Kaynak ekle: `/local/akvaryum-panel-v21.js?v=2.1.0`, **JavaScript Modülü**. Ctrl+F5 ile yenile.
3. Kart düzenleyicisinde [examples/v21/kart-v21.yaml](examples/v21/kart-v21.yaml) kodunu kullan. Gerçek varlık kimliklerini yerleştir. Yeni boş, tek kartlı pano için [examples/v21/pano-v21.yaml](examples/v21/pano-v21.yaml) dosyasını ham pano düzenleyicisinde kullan.
4. Akvaryumun sağ alt köşesindeki dişliyi aç ve araçları, varlıkları, arka planı seç. Kaydet.

```yaml
type: custom:akvaryum-panel-v21
name: Akvaryum
image: /local/akvaryum-v2.jpg
alternate_image: /local/akvaryum-iwagumi.jpg
light: light.akvaryum_led
filter: switch.akvaryum_aritma
aeration: switch.akvaryum_havalandirma
storage_key: akvaryum-ornek
# İsteğe bağlı YAML başlangıç değerleri; dişli menüsünden de seçilebilir:
# temperature: sensor.akvaryum_sicaklik
# water_quality: sensor.akvaryum_ph
# feeder: button.akvaryum_yemle
# show:
#   temperature: true
#   water_quality: true
#   feeder: true
# backgrounds:
#   - name: Kendi akvaryumum
#     image: /local/benim-akvaryumum.jpg
```

Bu varlıklar örnektir. Sıcaklık için `sensor`, su kalitesi için `sensor`/`binary_sensor`, yemleme için `button`, `input_button`, `switch` veya `script` seçilebilir. Su kalitesi kartı sensörün ham değerini gösterir; grafik pus ve dalgalar ölçüm değildir. Yemleme düğmesi/komut dosyası çalıştırılır, anahtar açılır veya kapatılır; miktar veya otomatik zamanlama eklenmez.

**Saklama:** Yüklemeler sunucuya gönderilmez. Tarayıcıda tutulan küçük JPEG görselleri ve ayarlar Kaydet ile kalıcı olur. Tarayıcı verisi silinirse sıfırlanır. Çoklu cihazda ortak görsel için dosyayı `www` dizinine kopyala ve YAML `backgrounds` listesini kullan. Her kart için farklı `storage_key` seçebilirsin. Hazır ve YAML görselleri menüden silinmez; yalnızca yüklenenler kaldırılır. Efektler hazır fotoğrafların sabit konumlarına göre hizalanır; kişisel fotoğrafını 3:2 ve kabarcıksız seçmek en iyi sonucu verir.

**Test:** `node --check www/akvaryum-panel-v21.js` ve `node tests/panel-v21.test.cjs` — durum, komut, menü seçimleri, kayıt/iptal, kaldırma ve hata testleri. Gerçek Home Assistant cihazları ve tarayıcıda uçtan uca test edilmemiştir.

---

## V2.0.0 sürümü (önceki sürüm)


Home Assistant için gerçekçi, dinamik akvaryum paneli. LED aydınlatmayı, arıtmayı ve havalandırmayı tek bir karttan yönet.

<p align="center">
  <img src="docs/v2-aktif.jpg" width="760" alt="Örnek V2 panel: mavi LED, aktif arıtma ve havalandırma kabarcıkları">
</p>

<p align="center">
  <img src="docs/v2-los.jpg" width="570" alt="Örnek V2 panel: LED kapalı, loş su ve kapalı cihazlar">
</p>

*V2 için temsili tasarım örnekleri. Gerçek Home Assistant ekran görüntüsü veya su kalitesi ölçümü değildir.*

## V2.0.0 sürümündeki yenilikler

| Varlık | Açık | Kapalı |
| --- | --- | --- |
| Havalandırma | Hava taşından yukarı çıkan animasyonlu kabarcıklar | Kabarcıklar gizlenir |
| Arıtma | Yumuşak yüzey dalgaları, filtre çıkışında hafif akış çizgileri | Hareket durur, suya hafif temsili pus eklenir |
| LED | Parlaklık şiddeti ile aydınlanma; LED rengi suya ve ışık şeridine yansır | Loş tank ve sönük ışık şeridi |

- RGB, parlaklık, renk sıcaklığı veya HS durumları desteklendiğinde görsele yansır.
- LED renk ve parlaklık ayarı panelden yönetilebilir; kaydırırken görsel önizleme yapılır, ayar bırakılınca Home Assistant'a komut gönderilir.
- LED, arıtma ve hava pompası birbirinden bağımsız kontrol edilir. Erişilemeyen varlıklara komut gönderilmez.
- LED ayrıntıları standart Home Assistant ışık penceresini açar.
- Tarayıcının hareketi azalt tercihi desteklenir.
- Mevcut Home Assistant varlıkları kullanılır. HACS veya yeni bir Bluetooth bağlantısı gerekmez.

ELK-BLEDOM/BLEDOB gibi bir LED kontrolcüsü Home Assistant'ta `light` olarak tanımlanmışsa kullanılabilir. Panelin kendi Bluetooth entegrasyonu yoktur.

## Kurulumsuz etkileşimli demo

**[demo-v2.html](demo-v2.html)** dosyasını depoyu ZIP olarak indirdikten sonra tarayıcında aç. Havalandırmayı kapatıp kabarcıkları, arıtmayı kapatıp dalgayı, LED'i kapatıp loş görünümü dene. LED açıkken renk ve parlaklığı değiştir. Demo gerçek cihazlara bağlanmaz.

## 1. Varlıkları belirle

Home Assistant → **Geliştirici Araçları → Durumlar** sayfasında kendi varlık kimliklerini bul. Aşağıdaki kimlikler örnektir.

| YAML alanı | Örnek kimlik | İşlev |
| --- | --- | --- |
| `light` | `light.akvaryum_led` | LED aydınlatma |
| `filter` | `switch.akvaryum_aritma` | Su arıtma |
| `aeration` | `switch.akvaryum_havalandirma` | Havalandırma |
| `image` | `/local/akvaryum-v2.jpg` | Yeni kabarcıksız arka plan |
| `name` | `Akvaryum` | Kart başlığı |

## 2. Yeni kurulum veya V1'den V2'ye güncelleme

1. GitHub'da **Code → Download ZIP** seçeneğiyle güncel depoyu indir ve aç.
2. [www/akvaryum-panel-v2.js](www/akvaryum-panel-v2.js) ve [www/akvaryum-v2.jpg](www/akvaryum-v2.jpg) dosyalarını Home Assistant'ın yapılandırma klasörü içindeki `www` dizinine kopyala. Genellikle yollar `/config/www/akvaryum-panel-v2.js` ve `/config/www/akvaryum-v2.jpg` olur. `www` ilk defa oluşturuluyorsa Home Assistant'ı yeniden başlat.
3. **Ayarlar → Panolar → ⋮ → Kaynaklar → Kaynak ekle** bölümünde URL olarak `/local/akvaryum-panel-v2.js?v=2.0.0`, tür olarak **JavaScript Modülü** seç. Kaynaklar görünmüyorsa profil ayarlarından Gelişmiş Mod'u etkinleştir. Ctrl + F5 ile yenile.
4. Mevcut akvaryum kartını düzenle veya **Kart ekle → Manuel** yolundan aşağıdaki kodu yapıştır ve varlık kimliklerini değiştir.

```yaml
type: custom:akvaryum-panel-v2
name: Akvaryum
image: /local/akvaryum-v2.jpg
light: light.akvaryum_led
filter: switch.akvaryum_aritma
aeration: switch.akvaryum_havalandirma
```

Hazır kart — [examples/v2/kart-v2.yaml](examples/v2/kart-v2.yaml)

V1 dosyaları korunmuştur. V2'nin kart türü, JavaScript dosyası ve görsel adı farklıdır. Eski kartını V2 ile değiştirince yeni görsele geçersin; eski kaynağı silmen gerekmez.

### Ayrı bir akvaryum panosu

Home Assistant'ta yeni, boş bir pano oluştur. Menüden **Ham yapılandırma düzenleyicisi / Yapılandırmayı düzenle** ekranını aç. Tam pano kodunu kullan ve kendi varlık kimliklerini gir. Mevcut panoda başka kartlar varsa bunları korumak için sadece manuel kartı düzenle.

```yaml
views:
  - title: Akvaryum V2
    path: akvaryum
    type: panel
    cards:
      - type: custom:akvaryum-panel-v2
        name: Akvaryum
        image: /local/akvaryum-v2.jpg
        light: light.akvaryum_led
        filter: switch.akvaryum_aritma
        aeration: switch.akvaryum_havalandirma
```

Hazır pano — [examples/v2/pano-v2.yaml](examples/v2/pano-v2.yaml)

## 3. Yerleşik kart alternatifi

Özel JavaScript kaynağı kullanamıyorsan, [www/akvaryum-v2.jpg](www/akvaryum-v2.jpg) görselini `www` klasörüne kopyala. Var olan panoya [examples/v2/yerlesik-kart.yaml](examples/v2/yerlesik-kart.yaml) dosyasını manuel kart olarak ekle. Yeni boş pano için [examples/v2/yerlesik-pano.yaml](examples/v2/yerlesik-pano.yaml) dosyasını kullan.

Yerleşik kartta üç cihazın durumu ve LED'e bağlı loşlaşma bulunur. Dinamik kabarcık, dalga ve RGB su renkleri özel V2 kartına aittir.

## 4. Görsel ve kontrol davranışı

| Kontrol | İşlev |
| --- | --- |
| LED düğmesi | Aç / kapat |
| Parlaklık kaydırıcısı | LED açıksa parlaklık ayarı |
| Renk seçici | LED açık ve RGB renk destekliyorsa renk ayarı |
| LED ayrıntıları | Standart Home Assistant ışık kontrol penceresi |
| Arıtma düğmesi | Anahtar kontrolü ve görsel su akışı |
| Havalandırma düğmesi | Anahtar kontrolü ve görsel kabarcıklar |

**Önemli:** Efektler Home Assistant'taki varlıkların açık/kapalı ve ışık değerlerine göre çalışan temsili görselleştirmelerdir. Gerçek su kalitesi, akış hızı veya oksijen seviyesi ölçülmez; balıklar arka plan görselinde sabittir. Panel otomatik zamanlama yapmaz. Akvaryum canlılarının ihtiyaçlarına uygun şekilde arıtma ve hava pompasını yönet.

## 5. Sorun giderme

| Sorun | Çözüm |
| --- | --- |
| `views -- Expected an array value` | Ham pano düzenleyicisine [tam pano YAML'ını](examples/v2/pano-v2.yaml) yapıştır. |
| `Custom element doesn't exist: akvaryum-panel-v2` | Yeni JS dosyasını ve JavaScript Modülü kaynağını kontrol et; Ctrl + F5 yap. |
| Eski sabit kabarcıklar hâlâ görünüyor | Kartın `image` alanında yeni `/local/akvaryum-v2.jpg` dosyasını kullandığından emin ol. |
| Görsel 404 | Dosyanın yapılandırma dizini altındaki `www` klasöründe olduğunu kontrol et. |
| Renk ve parlaklık yok | LED'in açık olduğunu ve `light` varlığının ilgili renk modlarını desteklediğini kontrol et. |
| Kabarcık/dalga hareket etmiyor | İlgili varlığın açık olup olmadığına ve sistemdeki azaltılmış hareket ayarına bak. |
| Varlık bulunamadı | Geliştirici Araçları → Durumlar sayfasından kimliği ve bağlantıyı doğrula. |

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| [www/akvaryum-panel-v2.js](www/akvaryum-panel-v2.js) | Dinamik V2 özel kartı |
| [www/akvaryum-v2.jpg](www/akvaryum-v2.jpg) | Kabarcıksız arka plan |
| [examples/v2/](examples/v2/) | Manuel kart ve tam pano YAML örnekleri |
| [demo-v2.html](demo-v2.html) | Etkileşimli çevrimdışı demo |
| [tests/panel-v2.test.cjs](tests/panel-v2.test.cjs) | V2 durum ve kontrol testleri |
| [CHANGELOG.md](CHANGELOG.md) | Sürüm değişiklikleri |
| [Önceki V1 sürümü](https://github.com/umit-akin/AkvaryumPaneli/tree/e2cf9a3257758039517250ebe4b249607bfa2ec1) | Eski kaynaklar ve ilk kurulum |

## Test durumu

JavaScript sözdizimi, örnek varlık durumları, doğru cihaz komutları, kabarcık/akış katmanlarının açma-kapama durumları ve LED renk/parlaklık değişimleri test edilmiştir.

```bash
node --check www/akvaryum-panel-v2.js
node tests/panel-v2.test.cjs
```

Canlı Home Assistant cihazlarında veya gerçek tarayıcıda uçtan uca test henüz doğrulanmadı. Örnek görseller tasarım temsilleridir.

## İlgili belgeler

- [Home Assistant özel kartlar](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/)
- [Picture elements kartı](https://www.home-assistant.io/dashboards/picture-elements/)
- [Panel görünümü](https://www.home-assistant.io/dashboards/panel/)
