# Royale Strateji Masası — Kurulum Rehberi

Bu proje gerçek bir Node.js sunucusudur. Hesap tag'i girince Clash Royale'in
resmi API'sinden verini çeker, sonra Claude AI ile analiz ettirip sana
deste önerisi gösterir. İki API key'e ihtiyacın var. Aşağıda ikisini de
adım adım anlatıyoruz.

---

## 1. Node.js kurulu mu kontrol et

Terminalde:
```
node --version
```
v18 veya üstü olmalı. Yoksa https://nodejs.org adresinden indir (LTS sürüm yeterli).

---

## 2. Bağımlılıkları yükle

Proje klasörüne gir ve:
```
npm install
```

---

## 3. Clash Royale API Key alma

1. https://developer.clashroyale.com adresine git.
2. Sağ üstten giriş yap / hesap oluştur (Supercell ID kullanabilirsin).
3. Giriş yaptıktan sonra **"My Account"** sekmesine, ardından
   **"Create New Key"** butonuna bas.
4. Bir isim ver (örnek: `deste-kocu-local`).
5. **"Allowed IP Address(es)"** kutusuna kendi güncel IP adresini yazman
   gerekiyor. IP'ni öğrenmek için:
   - Tarayıcıdan: https://api.ipify.org adresine gir, ekrana yazılan
     numarayı kopyala.
   - Terminalden (Mac/Linux): `curl https://api.ipify.org`
   - Windows PowerShell: `(Invoke-WebRequest -uri "https://api.ipify.org").Content`
6. Key'i oluştur, açılan uzun metni kopyala.

### ⚠️ En önemli kısım: IP kilidi

Bu API, key'i **sadece kayıtlı IP adresinden** gelen isteklere izin verir.
Yani:
- Ev wifi'den mobil veriye geçersen → eski key çalışmaz.
- Modemini resetlersen (IP değişebilir) → eski key çalışmaz.
- VPN açıp kapatırsan → eski key çalışmaz.

Bu durumlarda yapman gereken: developer.clashroyale.com'a geri dön,
key'ini düzenle (veya yeni bir key oluştur), yeni IP'ni gir, kaydet.
Bu birkaç saniye sürer ama her IP değişiminde tekrar yapman gerekiyor —
bu API'nin kendi kısıtlaması, projenin değil.

---

## 4. Anthropic (Claude) API Key alma

1. https://console.anthropic.com adresine git, hesap oluştur / giriş yap.
2. Sol menüden **"API Keys"** sekmesine gir.
3. **"Create Key"** butonuna bas, bir isim ver, oluştur.
4. `sk-ant-...` ile başlayan key'i kopyala.

Not: Bu API kullanım bazlı ücretlendirilir (ücretsiz değildir). İlk
kullanımda küçük bir bakiye yüklemen istenebilir. Bu proje küçük ölçekli
kullanımda (birkaç analiz) çok düşük maliyetli olur. Fiyatlandırma:
https://www.anthropic.com/pricing

---

## 5. .env dosyasını oluştur

Proje klasöründe `.env.example` dosyasını kopyalayıp `.env` adıyla kaydet:
```
cp .env.example .env
```
Sonra `.env` dosyasını bir metin editörüyle aç, iki `buraya_yapistir`
yerine kendi key'lerini yapıştır.

---

## 6. Sunucuyu çalıştır

```
npm start
```

Terminalde `✓ Sunucu çalışıyor: http://localhost:3000` yazısını görmelisin.
Tarayıcıdan `http://localhost:3000` adresine git.

---

## 7. Kullanım

1. Oyun içinde profilinin altındaki tag'i kopyala (örnek: `#2Y8L9G9P`).
2. Uygulamaya yapıştır (# işareti olmasa da çalışır), **"Hesabı Getir"** de bas.
3. Hesabın, kartların ve trophy'lerin gelecek.
4. İstersen özel bir not yaz (örnek: "hava destesi istiyorum"), sonra
   **"AI ile En İyi Desteyi Bul"** butonuna bas.
5. Çıkan öneri altındaki kutudan takip soruları sorabilirsin.

---

## Sorun Giderme

**"403" hatası alıyorum** → Clash Royale key'inin kayıtlı IP'si güncel
IP'n ile eşleşmiyor. Adım 3'teki IP güncelleme sürecini tekrar yap.

**"Bu tag ile bir oyuncu bulunamadı" (404)** → Tag'i yanlış yazmışsındır,
oyun içinden tekrar kontrol et. Harfler büyük/küçük fark etmez ama
karakterler (0 ile O, vs.) karışabilir.

**".env dosyasında eksik anahtar" hatası** → `.env` dosyasını
oluşturmadın veya içindeki `buraya_yapistir` yazılarını silmedin.

**Sunucu hiç açılmıyor / npm install hata veriyor** → Node.js sürümünü
kontrol et (`node --version`, v18+ olmalı). İnternet bağlantını kontrol et.
