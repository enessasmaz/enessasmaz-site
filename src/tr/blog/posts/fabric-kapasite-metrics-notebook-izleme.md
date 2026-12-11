---
title: "Fabric Kapasitesini Notebook'tan İzlemek: Capacity Metrics Modeli Neden Boş Dönüyor, Hangi Eşik Gerçekten Önemli?"
date: 2026-12-11
category: "Fabric · Kapasite"
excerpt: "Capacity Metrics semantic model'ini DAX ile sorguladığınızda hata almadan boş tablo dönebilir. Sebebi M parametreleri. Bu yazıda kapasite darboğazını notebook'tan nasıl yakaladığımı, hangi ölçüye ve hangi eşiğe baktığımı anlatıyorum."
trUrl: /tr/blog/fabric-kapasite-metrics-notebook-izleme/
enUrl: /en/blog/fabric-capacity-metrics-notebook-monitoring/
---

Çok ülkeli bir müşteride birkaç Fabric kapasitesi ve yüzlerce workspace var. Kullanıcılar zaman zaman raporların yavaşladığını, bazen de "capacity limits" hatası aldığını söylüyordu. Elimizdeki tek alarm, kapasite kullanımı %90'ı geçince her 5 dakikada bir gelen bir maildi. Kimse okumuyordu, çünkü çoğu zaman bir şey olmuyordu.

Hedef basitti: kapasite gerçekten sıkıştığında haberim olsun, ve o anda kapasiteyi kimin doldurduğunu göreyim. Bunu bir notebook ile Capacity Metrics semantic model'ini sorgulayarak kurdum. Yolda iki şey öğrendim: model sizi sessizce boş sonuçla bırakabiliyor, ve "kullanım %" yanlış metrik.

## Belirti

İlk deneme olarak notebook'tan Metrics modeline basit bir DAX sorgusu attım:

```python
import sempy.fabric as fabric

q = """
EVALUATE
SUMMARIZECOLUMNS(
    'TimePoints'[TimePoint],
    "delay_pct", 'All Measures'[Dynamic interactive delay %]
)
"""
df = fabric.evaluate_dax(dataset="<metrics_model>", workspace="<metrics_workspace>", dax_string=q)
```

Sonuç: hata yok, uyarı yok, sıfır satır. Aynı ölçü Metrics raporunda gayet dolu görünüyordu. Kapasite filtresi ekledim, yine boş. Timepoint detay tablosunu denedim, o da boş.

İkinci belirti daha sinsi: mevcut %90 alarmı çaldığında kullanıcılar hiçbir şey hissetmiyordu, kullanıcıların şikâyet ettiği saatlerde ise bazen hiç alarm yoktu.

## Kök neden 1: M parametreleri

Metrics app'in modelindeki tabloların bir kısmı DirectQuery ve Power Query (M) parametrelerine bağlı. Rapor bu parametreleri slicer üzerinden doldurur. Siz DAX'ı dışarıdan, XMLA ya da semantic link ile atarken parametreyi vermezseniz kaynak sorgu boş çalışır. Model bunu hata olarak görmez.

Benim gördüğüm iki parametre:

- `CapacitiesList`: hangi kapasitenin verisi okunacak.
- `TimePoint`: timepoint detay tabloları (hangi item o 30 saniyede ne kadar CU yaktı) için tek bir an.

Parametreyi DAX sorgusunun başında `DEFINE MPARAMETER` ile verebiliyorsunuz:

```dax
DEFINE
    MPARAMETER 'CapacitiesList' = {"<capacity_id>"}
EVALUATE
SUMMARIZECOLUMNS(
    'TimePoints'[TimePoint],
    TREATAS({"<capacity_id>"}, 'Capacities'[Capacity Id]),
    "delay_pct",     'All Measures'[Dynamic interactive delay %],
    "rejection_pct", 'All Measures'[Dynamic interactive rejection %],
    "bg_rej_pct",    'All Measures'[Dynamic background rejection %]
)
```

Dikkat edilecek üç nokta:

1. Parametre adı büyük/küçük harfe duyarlı. Yanlış yazarsanız yine hata almazsınız, yine boş döner.
2. `Dynamic ...` ölçüleri tek bir kapasite filtresi bekliyor. Filtresiz ya da birden çok kapasiteyle boş döner. Kapasiteleri döngüde tek tek sorgulayın.
3. Timepoint detay tablosu tek değerli parametre istiyor. Bir sorguda yalnızca bir timepoint okuyabilirsiniz; birden çok değer verirseniz parametre hatası alırsınız.

```dax
DEFINE
    MPARAMETER 'CapacitiesList' = {"<capacity_id>"}
    MPARAMETER 'TimePoint' = (DATE(2026,1,15) + TIME(9,30,0))
EVALUATE
SUMMARIZECOLUMNS(
    'Timepoint Interactive Detail'[Item],
    'Timepoint Interactive Detail'[Workspace Id],
    "tp_cu", SUM('Timepoint Interactive Detail'[Timepoint CU (s)])
)
```

Model tanımını açıp parametre adlarına bakmak her ortamda mümkün olmayabilir; benim durumumda model servis tarafından yönetildiği için TMDL'yi okuyamadım. Adları, sorgu deneyerek ve Microsoft'un açık kaynak izleme notebook'larındaki örneklere bakarak doğruladım.

## Kök neden 2: yanlış metrik

Fabric kapasitesi kullanımı smoothing ile dağıtır. Interactive işlemler en az 5 dakikaya, background işlemler 24 saate yayılır. Kapasite kısa süre %100'ü aşabilir; asıl mesele geleceğe ne kadar borç yazıldığı. Throttling aşamaları da buna göre tanımlı:

| Gelecek kapasite tüketimi | Ne olur |
|---|---|
| 🟢 10 dakikaya kadar | Overage protection, kullanıcı fark etmez |
| 🟡 10–60 dakika | Interactive delay: yeni interactive istekler ~20 sn gecikir |
| 🔴 60 dakika – 24 saat | Interactive rejection: rapor açılmaz, "capacity limits" hatası |
| ⛔ 24 saatten fazla | Background rejection: refresh'ler de reddedilir |

Yani %90 kullanım alarmı ne yavaşlığı ne de hatayı doğrudan söylüyor. Metrics modelinde bu aşamalar için hazır ölçüler var: `Dynamic interactive delay %` ve `Dynamic interactive rejection %`. Her ikisi de %100'e geldiğinde ilgili aşama başlamış demek.

## Çözüm

Kurduğum yapı üç parçadan oluşuyor:

1. **Kapasite durumu (saatte bir).** Pure Python notebook (Spark değil; maliyet için önemli). Her kapasite için son iki saatin timepoint'lerini okuyor. İki seviye:
   - Uyarı: `Dynamic interactive delay %` > 100. Kullanıcı yavaşlığı hissediyor.
   - Kritik: `Dynamic interactive rejection %` ≥ 75. %100'e çok az kalmış. Bu seviyede saatlik kontrol geç kalabilir; 10–15 dakikalık sıklık ya da Activator gerekir.
2. **Kim dolduruyor (örneklem).** Interactive işlemler en az 5 dakikaya yayıldığı için 5 dakikada bir timepoint okumak her işlemi en az bir kez yakalıyor. Kapasite başına saatte 12 sorgu, her biri birkaç saniye. Item payını şöyle hesaplıyorum: `Timepoint CU (s) / (SKU CU × 30)`. Örnek: F64'te bir timepoint 64 × 30 = 1.920 CU(s); bir item o timepoint'te 192 CU(s) yakıyorsa kapasitenin %10'unu tek başına tutuyor.
3. **Sonuçlar tabloya, mail kontrollü.** Bulgular bir Lakehouse tablosuna yazılıyor. Aynı bulgu için günde bir defadan fazla mail gitmiyor. İlk haftalarda mail yalnızca bana geliyor; eşikler oturduktan sonra item sahiplerine açılacak.

Item eşiği olarak örnek değerler: interactive tarafta bir item tek timepoint'te kapasitenin ≥%5'ini kullanıyorsa sahibine bilgi, ≥%10 ise platform ekibine. Background için günlük ≥%2. Bu değerleri kendi verinizle bir hafta kalibre edin; mutlak CU/s eşiği yerine yüzde kullanmak farklı SKU'larda aynı kuralı çalıştırmayı sağlıyor.

İki küçük tuzak daha:

- Timepoints tablosunda gelecekteki timepoint'ler de değer taşıyor (smoothing projeksiyonu). Pencereyi "şimdi eksi 20 dakika"da bitirdim.
- İzleme notebook'unun kendisi de CU yakıyor. Daha önce 15 dakikada bir çalışan Spark tabanlı bir kontrolün iki haftada ciddi CU tükettiğini görmüştük. Bu yüzden pure Python seçtim ve ilk haftanın sonunda kendi tüketimini Metrics'ten ölçtüm.

Bu yapı tespit için. Önleme tarafında kapasite ve workspace seviyesindeki surge protection ayarlarına da bakmaya değer: tek bir workspace'in tüm kapasiteye borç yazmasını baştan sınırlıyor.

## Nasıl doğrularsınız

- Sorgunuz boş dönüyorsa önce `MPARAMETER` satırlarını ve adların yazımını kontrol edin. Sonra tek kapasite filtresi verdiğinizden emin olun.
- Aynı timepoint için notebook sonucunu Metrics raporunun timepoint sayfasıyla yan yana koyun. Değerler birebir tutmalı.
- Ölçüler kesir olarak dönüyor (0,75 gibi). Yüzdeye çevirirken 100 ile çarpmayı unutmayın.
- Kullanıcı şikâyeti gelen bir saati geriye dönük sorgulayın. Benim ilk testimde en yüksek tepe, tek bir başarısız sorgunun birkaç dakika boyunca kapasitenin yaklaşık %15'ini tutmasıydı. Yani yüksek item payı çoğu zaman kötü bir rapordan değil, hatalı bir sorgudan geliyor.

## Kontrol listesi

- DAX sorgusunun başında `CapacitiesList` parametresi var
- Timepoint detayı için tek değerli `TimePoint` parametresi var
- Kapasiteler döngüde tek tek sorgulanıyor
- Alarm delay ve rejection ölçülerine bağlı, kullanım yüzdesine değil
- Pencere gelecekteki timepoint'leri dışarıda bırakıyor
- İzleme notebook'u pure Python ve kendi CU tüketimi ölçüldü
- Mailler önce kuru çalıştırmada test edildi, tekrar eden bulgular susturuluyor

## Kaynaklar

- [Understand the Microsoft Fabric capacity throttling](https://learn.microsoft.com/fabric/enterprise/throttling)
- [What is the Microsoft Fabric Capacity Metrics app?](https://learn.microsoft.com/fabric/enterprise/metrics-app)
- [Fabric Capacity Metrics app: Timepoint page](https://learn.microsoft.com/fabric/enterprise/metrics-app-timepoint-page)
- [Semantic link: sempy.fabric.evaluate_dax](https://learn.microsoft.com/python/api/semantic-link-sempy/sempy.fabric#sempy-fabric-evaluate-dax)
- [Surge protection](https://learn.microsoft.com/fabric/enterprise/surge-protection)
