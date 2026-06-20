# Royale Strateji Masası

Clash Royale hesap analizi ve AI destekli deste önerisi yapan gerçek bir
web uygulaması. Hesap tag'ini girersin, gerçek kart/trophy/maç verini
çeker, Claude AI bu verilere bakıp sana en güçlü deste önerisini ve
oynama tarzı tavsiyelerini sunar. Sonrasında takip soruları sorabileceğin
bir sohbet alanı da var.

## Kurulum

Detaylı, adım adım kurulum (API key alma dahil) için **[SETUP.md](./SETUP.md)**
dosyasına bak. Kısa özet:

```
npm install
cp .env.example .env
# .env içine iki API key'ini yapıştır
npm start
```

Sonra tarayıcıdan `http://localhost:3000`.

## Proje yapısı

```
cr-coach/
├── server/
│   └── index.js        # Express sunucusu: CR API proxy + Claude analiz endpoint'leri
├── public/
│   └── index.html       # Frontend arayüz (tek dosya, vanilla JS)
├── .env.example          # Key şablonu ve nereden alınacağı notları
├── SETUP.md              # Adım adım kurulum rehberi
└── package.json
```

## Nasıl çalışır

1. Frontend, girilen tag'i `/api/player/:tag` ve `/api/player/:tag/battles`
   endpoint'lerine yollar.
2. Sunucu bu istekleri, kendi sakladığı Clash Royale API key'i ile resmi
   `api.clashroyale.com`'a proxy'ler (key tarayıcıya hiç gönderilmez).
3. Gelen veri frontend'e dönüp ekranda gösterilir.
4. "AI ile En İyi Desteyi Bul" butonuna basınca, oyuncu verisi
   `/api/analyze` endpoint'ine gider, sunucu bunu bir prompt'a gömüp
   Claude API'sine yollar, gelen analiz frontend'e döner.
5. Takip soruları `/api/chat` endpoint'i üzerinden, önceki analiz bağlamı
   ile birlikte Claude'a gönderilir.

## Güvenlik notu

İki API key'in de sadece sunucu tarafında (`.env` dosyasında) tutulur,
tarayıcıya hiçbir zaman gönderilmez. `.env` dosyasını asla bir
repo'ya (git, GitHub vb.) yüklemeyesin diye `.gitignore` dosyası da
eklendi.
