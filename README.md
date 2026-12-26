# kpss-radar

**kpss-radar**, ÖSYM, Kariyer Kapısı ve SBB Kamu İlan duyurularını tek panelde toplayan, kişisel KPSS profiline göre otomatik uygunluk değerlendiren ve ilana özel evrak takibi sunan mobil uyumlu Next.js web uygulamasıdır.

## Özellikler

- **Otomatik Resmi Veri Çekme (`scripts/fetch_kpss.mjs`):**
  - ÖSYM Resmi Duyurular (`https://www.osym.gov.tr/Duyurular/Index`)
  - Kariyer Kapısı Resmi RSS (`https://kariyerkapisi.gov.tr/RSS`)
  - T.C. SBB Kamu İlan Portalı (`https://kamuilan.sbb.gov.tr/`)
  - URL + başlık bazlı SHA-256 tekilleştirme, `newCount`, `sourceCounts` ve 0 sonuç veren kaynaklar için `warnings` kaydı.
  - `src/data/listings.json` boş veya hatalı olduğunda otomatik `src/data/mockListings.ts` fallback desteği.
- **Kompakt Dashboard & Filtreleme:** Bugün Yeni / Başvurusu Devam Edenler / Kaydedilenler özet kartları, tek satır düzey + arama çubuğu ve açılır `Filtreler` paneli.
- **Kişisel KPSS Profili:** KPSS düzeyi (varsayılan Ortaöğretim), öncelikli şehirler ve çalışma tipi tercihine göre canlı uygunluk rozeti hesaplama (`localStorage`).
- **Evrak Kontrol Listesi:** Her ilan detayında tik atılabilir, özel evrak eklenebilir yerel evrak takip listesi.

## Yerel Kurulum ve Çalıştırma

```bash
npm install
npm run fetch   # Resmi kaynaklardan src/data/listings.json dosyasını günceller
npm run dev     # http://localhost:3000 adresinde geliştirme sunucusunu başlatır
```

Diğer komutlar:

```bash
npm run build   # Production derlemesi
npm run lint    # ESLint kontrolü
```

## Otomatik Günlük Tarama (GitHub Actions)

[`.github/workflows/fetch-kpss.yml`](.github/workflows/fetch-kpss.yml) iş akışı:

- Her gün **Türkiye saatiyle 09:00**'da (`cron: "0 6 * * *"`) otomatik çalışır.
- GitHub **Actions** sekmesinden `Run workflow` (`workflow_dispatch`) ile istenen anda manuel tetiklenebilir.
- `npm run fetch` sonrası `src/data/listings.json` değiştiyse `github-actions[bot]` ile commit + push yapar.
- Her çalışmada toplam ilan, `newCount`, kaynak bazlı sayılar ve varsa uyarıları GitHub Actions **Job Summary** ekranına yazar.

## GitHub + Vercel Yayın Adımları

### 1. Projeyi GitHub'a Yükleyin

```bash
git add .
git commit -m "feat: initial kpss-radar app and daily fetch workflow"
git branch -M main
git remote add origin https://github.com/<kullanici-adin>/kpss-radar.git
git push -u origin main
```

### 2. GitHub Actions Yazma İznini Doğrulayın

1. GitHub deponuzda **Settings → Actions → General** bölümüne gidin.
2. **Workflow permissions** altında **Read and write permissions** seçeneğini işaretleyip kaydedin.
3. **Actions → KPSS İlanlarını Güncelle → Run workflow** ile ilk manuel testi yapın.

### 3. Vercel'de Yayınlayın

1. [vercel.com/new](https://vercel.com/new) üzerinden GitHub hesabınızla giriş yapıp `kpss-radar` deposunu seçin.
2. Framework otomatik olarak **Next.js** algılanır (ek ortam değişkeni gerekmez; `vercel.json` Avrupa/Frankfurt `fra1` bölgesini kullanır).
3. **Deploy** butonuna tıklayın.

> **Otomatik Güncelleme Akışı:** GitHub Actions her sabah 09:00'da (TR) yeni ilan bulup `src/data/listings.json` dosyasını `main` dalına push ettiğinde, Vercel değişikliği otomatik algılayarak siteyi yeni ilanlar ve güncel **Son Güncelleme** zamanıyla yeniden yayınlar.

## Geliştirici

- **Muhammet Emin Yakut** — GitHub: [memin04](https://github.com/memin04)
