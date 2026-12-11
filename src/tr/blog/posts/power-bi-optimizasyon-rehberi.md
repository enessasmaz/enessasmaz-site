---
title: "Paylaşılan Fabric Kapasitesinde Power BI Optimizasyon Rehberi"
date: 2026-12-11
category: "Fabric · Kapasite"
excerpt: "Kapasite kırmızıya döndüğünde neye bakmalı, nereden başlamalı? Capacity Metrics ile tüketimi okumaktan semantic model, veri yükleme ve rapor tasarımına kadar adım adım bir optimizasyon akışı."
trUrl: /tr/blog/power-bi-optimizasyon-rehberi/
enUrl: /en/blog/power-bi-optimization-guide/
---

Birçok ekibin aynı Fabric (ya da Premium) kapasitesini paylaştığı bir ortamda, tek bir ağır semantic model herkesin raporunu yavaşlatabilir. Kapasite yönetirken en sık gördüğüm durum şu: kimse kötü niyetli değil, ama kimse de kendi modelinin kapasiteye ne kadar yük bindirdiğini bilmiyor.

Bu yazı, rapor ve model sahipleri için hazırladığım bir iç rehberin genelleştirilmiş hali. Amaç basit: "Benim modelim sorun mu?" sorusuna sayıyla cevap vermek ve sorun varsa en az eforla en çok kazancı getiren adımlardan başlamak.

## Önce kısa bir kapasite özeti

Fabric'te her işlem Capacity Unit (CU) tüketir ve tüketim **CU(s)**, yani CU-saniye olarak raporlanır. İki tür işlem var:

- **Background:** Dataset refresh, dataflow, pipeline gibi zamanlanmış işler. Fabric bunları **24 saate yayarak** (smoothing) kapasiteye yazar.
- **Interactive:** Kullanıcının rapor açması, filtre değiştirmesi, DAX sorguları. Bunlar en az 5 dakikaya, tüketime göre 64 dakikaya kadar yayılır.

Kapasite 30 saniyelik **timepoint**'lerle değerlendirilir. Bir F64 kapasite her saniye 64 CU sunar. Yani:

| Ölçü | F64 için |
|---|---|
| Bir timepoint (30 sn) | 1.920 CU(s) |
| Bir gün | 5.529.600 CU(s) |
| 14 gün | ~77,4 milyon CU(s) |

Bu sayıları bilmek önemli, çünkü "bu model 3 milyon CU(s) harcıyor" cümlesi tek başına bir şey ifade etmez. Kapasitenin yüzde kaçı olduğunu bilince anlam kazanır.

## Ne zaman optimize etmeli?

Her ortam farklı, ama işe yarayan bir yaklaşım, her item'ın **son 14 günlük background tüketimini** kapasitenin 14 günlük toplamına oranlamak. Aşağıdaki bantlar benim kullandığım örnek eşikler. Kendi kapasite boyutunuza ve item sayınıza göre ayarlayın.

| Durum | 14 günlük kapasitenin payı | F64'te yaklaşık | Ne yapmalı |
|---|---|---|---|
| 🟢 Yeşil | < %1 | < 0,8 M CU(s) | Bir şey yapmaya gerek yok |
| 🟡 Sarı | %1 – %2,5 | 0,8 – 1,9 M | Hızlı kazanımlara bakın |
| 🔴 Kırmızı | %2,5 – %5 | 1,9 – 3,9 M | Model ve veri yüklemeyi gözden geçirin |
| ⛔ Kritik | > %5 | > 3,9 M | Öncelikli iş olarak ele alın |

Interactive tarafta ise tek bir timepoint'e bakmak daha anlamlı: **bir rapor tek başına bir timepoint'in yaklaşık %10'undan fazlasını** (F64'te ~200 CU(s)) düzenli olarak tüketiyorsa, rapor tasarımında veya DAX'ta bir sorun var demektir.

## Adım 1: Tüketimi okuyun

Her şey **Microsoft Fabric Capacity Metrics** uygulamasıyla başlıyor.

1. **Compute** sayfasını açın, alttaki **Items (14 days)** tablosuna gidin.
2. Kendi workspace'inize filtreleyin.
3. Item'ları CU(s)'e göre sıralayın ve **background** ile **interactive** tüketimi ayrı ayrı okuyun.

Background yüksekse sorun büyük ihtimalle refresh ve modelde. Interactive yüksekse rapor tasarımında veya ölçülerde. Bu ayrım hangi adıma odaklanacağınızı belirler.

## Adım 2: Hızlı kazanımlar

Bunlar genelde bir öğleden sonrayı alır ve şaşırtıcı derecede çok kazandırır:

- **Test kopyalarını silin.** "Rapor_v2_final_test" gibi unutulmuş kopyalar da refresh olmaya devam ediyor.
- **Refresh planını sorgulayın.** Kaynak veri günde bir güncelleniyorsa, modeli saatte bir yenilemenin anlamı yok.
- **Gündüz manuel refresh yapmayın.** Mesai saatlerinde tetiklenen büyük refresh'ler, interactive kullanımla çakışıp herkesi yavaşlatır.
- **Kullanılmayan modelleri kapatın.** Son 90 günde açılmamış bir raporun modelini refresh etmeye gerek yok.

## Adım 3: Semantic model

Background tüketimin büyük kısmı genelde modelin kendisinden gelir.

- **Measure Killer** ile kullanılmayan kolon ve ölçüleri bulun, silin.
- **DAX Studio'daki VertiPaq Analyzer** ile hangi kolonun ne kadar yer kapladığına bakın. Çoğu zaman sorun birkaç kolondadır.
- **Yüksek kardinaliteli kolonlara** dikkat edin: GUID'ler, transaction ID'leri, saniye hassasiyetinde timestamp'ler. Raporda gerçekten kullanılmıyorsa çıkarın. Kullanılıyorsa tarih ve saati ayırmak çoğu zaman yeterli.
- **Sadece gereken yılları yükleyin.** Rapor son 3 yılı gösteriyorsa, 10 yıllık geçmişi modele çekmeyin.
- **Aynı veriyi taşıyan modelleri birleştirin.** Aynı tabloları farklı ekipler için ayrı ayrı yükleyen 3-4 model varsa, tek bir paylaşılan model hem kapasiteyi hem bakımı rahatlatır.
- **Tabular Editor'ün Best Practice Analyzer**'ı hızlı bir genel kontrol için iyi bir başlangıç.

## Adım 4: Veri yükleme

- **Dönüşüm mantığını kaynağa itin.** Power Query'deki ağır join ve gruplamaları veri ambarındaki bir view'a taşımak, işi kapasiteden alır ve kaynağa verir.
- **Sadece kopyalama yapan dataflow'ları kaldırın.** Hiç dönüşüm yapmadan veriyi bir yerden alıp başka bir yere koyan dataflow, ekstra bir refresh katmanından ibarettir.
- **SharePoint bağlantılarını klasöre değil, dosyaya yönlendirin.** Site kökünden klasör listeleyen bağlantılar, her refresh'te tüm site içeriğini tarar.
- **Incremental refresh kullanın.** Her gün sadece son birkaç günü yenilemek, tüm geçmişi yeniden yüklemekten çok daha ucuzdur.
- **Model üzerine DirectQuery zincirlerinden kaçının.** Başka bir semantic model'e DirectQuery ile bağlanan composite modeller, her etkileşimde iki modeli birden sorgular. Mümkünse import'a geçin.

## Adım 5: Rapor tasarımı

Interactive tüketim yüksekse buraya odaklanın.

- **Performance Analyzer** ile hangi görselin ne kadar sürdüğünü ölçün. Genelde bir veya iki görsel sürenin çoğunu alır.
- **Sayfadaki görsel sayısını azaltın.** Her görsel ayrı bir sorgu demek. 20 kartlık bir sayfa yerine tek bir tablo veya birkaç sayfaya bölmek çoğu zaman daha iyi.
- **DAX'ı sadeleştirin.** Satır satır dönen iterator'lar, iç içe CALCULATE'ler ve FILTER(ALL(...)) kalıpları sık rastlanan suçlular.
- **RLS'i basit tutun.** Karmaşık RLS ifadeleri her sorguya eklenir. Mümkünse yetki eşlemesini kaynakta bir tabloya çevirip basit bir filtre ile uygulayın. Bununla ilgili [dynamic RLS yazıma](/tr/blog/powerbi-dynamic-rls-userprincipalname/) da göz atabilirsiniz.
- **Raporu sorgulayan otomasyonları kontrol edin.** Subscription'lar, export'lar ve raporu periyodik açan scriptler de interactive tüketim yazar.

## Adım 6: Sonucu ölçün

Değişikliklerden sonra 14 günlük pencereyi bekleyin ve Capacity Metrics'te aynı item'a tekrar bakın. Ölçmeden yapılan optimizasyon, sadece bir tahmindir.

## Sık görülen belirtiler

| Belirti | Muhtemel neden | Bakılacak adım |
|---|---|---|
| Refresh çok uzun sürüyor | Gereksiz kolonlar, çok fazla geçmiş veri | 3, 4 |
| Background CU(s) yüksek ama rapor az kullanılıyor | Sık refresh, kullanılmayan model | 2 |
| Rapor açılışı yavaş | Çok görsel, ağır DAX | 5 |
| Interactive tüketim mesai saatlerinde zirve yapıyor | Gündüz manuel refresh, karmaşık RLS | 2, 5 |
| Aynı veri birden çok modelde | Paylaşılan model eksikliği | 3 |

## Tipik bir örnek

Bölgesel bir satış raporu, 14 günde kapasitenin yaklaşık %4'ünü tüketiyordu, yani kırmızı banttaydı. İnceleyince iki şey çıktı:

1. Model günde 8 kez yenileniyordu ama kaynak veri günde bir kez güncelleniyordu. Refresh'i güne bire indirmek background tüketimi büyük ölçüde düşürdü.
2. RLS, modelde birkaç tabloyu dolaşan karmaşık bir DAX ifadesiyle uygulanıyordu. Yetki eşlemesi kaynak view'a taşındı, modelde sadece basit bir kullanıcı filtresi kaldı. Interactive tüketim ve rapor açılış süresi belirgin şekilde azaldı.

Toplamda ne yeni bir araç gerekti ne de raporun kendisi değişti. Sadece doğru yere bakmak yetti.

## Kontrol listesi

- Capacity Metrics'te kendi item'larımın 14 günlük tüketimine baktım
- Background ve interactive tüketimi ayrı ayrı değerlendirdim
- Test kopyalarını ve kullanılmayan modelleri temizledim
- Refresh sıklığını kaynak verinin güncellenme sıklığına eşitledim
- Kullanılmayan kolon ve ölçüleri sildim
- Yüksek kardinaliteli kolonları gözden geçirdim
- Gerekiyorsa incremental refresh kurdum
- Performance Analyzer ile en yavaş görselleri buldum
- Değişikliklerden 14 gün sonra sonucu tekrar ölçtüm

## Kaynaklar

- [Fabric throttling ve smoothing](https://learn.microsoft.com/fabric/enterprise/throttling)
- [Microsoft Fabric Capacity Metrics uygulaması](https://learn.microsoft.com/fabric/enterprise/metrics-app)
- [Capacity Metrics: Compute sayfası](https://learn.microsoft.com/fabric/enterprise/metrics-app-compute-page)
- [Kapasiteyi optimize etme](https://learn.microsoft.com/fabric/enterprise/optimize-capacity)
- [Incremental refresh genel bakış](https://learn.microsoft.com/power-bi/connect-data/incremental-refresh-overview)
- [Performance Analyzer](https://learn.microsoft.com/power-bi/create-reports/performance-analyzer)
