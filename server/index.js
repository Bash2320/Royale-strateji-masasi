import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

const CR_API_BASE = "https://api.clashroyale.com/v1";
const CR_KEY = process.env.CLASH_ROYALE_API_KEY;
const CLAUDE_KEY = process.env.ANTHROPIC_API_KEY;

function checkKeys(res) {
  const missing = [];
  if (!CR_KEY || CR_KEY === "buraya_yapistir") missing.push("CLASH_ROYALE_API_KEY");
  if (!CLAUDE_KEY || CLAUDE_KEY === "buraya_yapistir") missing.push("ANTHROPIC_API_KEY");
  if (missing.length) {
    res.status(500).json({
      error: `.env dosyasında eksik anahtar(lar): ${missing.join(", ")}. SETUP.md dosyasına bak.`,
    });
    return false;
  }
  return true;
}
app.get("/api/myip", async (req, res) => {
  try {
    const r = await fetch("https://api.ipify.org?format=json");
    const data = await r.json();
    res.json({ serverIp: data.ip, note: "Bu IP'yi developer.clashroyale.com'daki key ayarına ekle." });
  } catch (err) {
    res.status(500).json({ error: "Sunucu IP'si öğrenilemedi." });
  }
});
// Hesap tag'i URL-encode + # düzeltmesi
function normalizeTag(tag) {
  let t = tag.trim();
  if (!t.startsWith("#")) t = "#" + t;
  return encodeURIComponent(t);
}

// --- Hesap bilgisi + güncel deste çekme ---
app.get("/api/player/:tag", async (req, res) => {
  if (!checkKeys(res)) return;
  try {
    const tag = normalizeTag(req.params.tag);
    const r = await fetch(`${CR_API_BASE}/players/${tag}`, {
      headers: { Authorization: `Bearer ${CR_KEY}` },
    });

    if (r.status === 403) {
      return res.status(403).json({
        error:
          "Clash Royale API isteği reddetti (403). En sık sebep: API key'in kayıtlı IP adresi şu anki IP'n ile eşleşmiyor. developer.clashroyale.com'a gidip key'inin IP'sini güncelle. Güncel IP'ni öğrenmek için: https://api.ipify.org",
      });
    }
    if (r.status === 404) {
      return res.status(404).json({ error: "Bu tag ile bir oyuncu bulunamadı. Tag'i kontrol et (örn: #ABCD1234)." });
    }
    if (!r.ok) {
      const body = await r.text();
      return res.status(r.status).json({ error: `Clash Royale API hatası (${r.status}): ${body}` });
    }

    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası: oyuncu verisi çekilemedi." });
  }
});

// --- Son maçlar (battle log) ---
app.get("/api/player/:tag/battles", async (req, res) => {
  if (!checkKeys(res)) return;
  try {
    const tag = normalizeTag(req.params.tag);
    const r = await fetch(`${CR_API_BASE}/players/${tag}/battlelog`, {
      headers: { Authorization: `Bearer ${CR_KEY}` },
    });
    if (!r.ok) {
      const body = await r.text();
      return res.status(r.status).json({ error: `Maç geçmişi alınamadı (${r.status}): ${body}` });
    }
    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası: maç geçmişi çekilemedi." });
  }
});

// --- AI analiz: oyuncu verisini Claude'a gönder, deste önerisi al ---
app.post("/api/analyze", async (req, res) => {
  if (!checkKeys(res)) return;
  try {
    const { player, battles, userQuestion } = req.body;
    if (!player) {
      return res.status(400).json({ error: "Analiz için oyuncu verisi gerekli." });
    }

    const cards = (player.cards || [])
      .map((c) => `${c.name} (Seviye: ${c.level}/${c.maxLevel}, Elixir: ${c.elixirCost ?? "?"})`)
      .join("\n");

    const recentResults = (battles || [])
      .slice(0, 10)
      .map((b) => {
        const me = b.team?.[0];
        const opp = b.opponent?.[0];
        const result = (me?.crowns ?? 0) > (opp?.crowns ?? 0) ? "Galibiyet" : (me?.crowns ?? 0) < (opp?.crowns ?? 0) ? "Mağlubiyet" : "Berabere";
        return `${result} (${me?.crowns ?? "?"}-${opp?.crowns ?? "?"}) vs ${opp?.deck?.map((c) => c.name).join(", ") || "bilinmiyor"}`;
      })
      .join("\n");

    const prompt = `Sen deneyimli bir Clash Royale koçusun. Aşağıda gerçek bir oyuncunun hesap verileri var.

Oyuncu adı: ${player.name}
Trophy: ${player.trophies} (En yüksek: ${player.bestTrophies})
Arena: ${player.arena?.name || "bilinmiyor"}
Klan: ${player.clan?.name || "yok"}
Deneyim seviyesi (Experience Level): ${player.expLevel}

Sahip olduğu kartlar (seviyeleri ile):
${cards}

Son maçlar:
${recentResults || "Maç geçmişi yok veya alınamadı."}

Görevin:
1. Oyuncunun en güçlü 8 kartlık bir deste öner (SADECE sahip olduğu kartlardan, kart seviyelerini dikkate alarak — düşük seviyeli kartları öncelik vermek yerine güçlü/yüksek seviyeli kartları tercih et).
2. Ortalama elixir maliyetini belirt.
3. Oyun tarzını açıkla (hızlı baskı, savunma-karşı hücum, hava, kontrol vb).
4. Son maçlardaki örüntülere bakarak (kaybedilen maçlarda rakip ne kullanmış, tekrarlayan bir zayıflık var mı) 1-2 somut gözlem paylaş.
5. 2-3 pratik oynama ipucu ver.
${userQuestion ? `\nOyuncunun özel sorusu: "${userQuestion}" - bu soruyu da yanıtına dahil et.` : ""}

Türkçe, net ve öz cevap ver. Markdown başlık ve madde işaretleri kullanabilirsin ama gereksiz uzatma.`;

    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CLAUDE_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!claudeRes.ok) {
      const body = await claudeRes.text();
      return res.status(claudeRes.status).json({ error: `Claude API hatası (${claudeRes.status}): ${body}` });
    }

    const claudeData = await claudeRes.json();
    const text = (claudeData.content || [])
      .map((b) => (b.type === "text" ? b.text : ""))
      .filter(Boolean)
      .join("\n");

    res.json({ analysis: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası: AI analizi tamamlanamadı." });
  }
});

// --- Takip sorusu (sohbet) ---
app.post("/api/chat", async (req, res) => {
  if (!checkKeys(res)) return;
  try {
    const { context, history, message } = req.body;
    if (!message) return res.status(400).json({ error: "Mesaj boş olamaz." });

    const historyText = (history || [])
      .map((m) => `${m.role === "user" ? "Oyuncu" : "Koç"}: ${m.text}`)
      .join("\n");

    const prompt = `Sen bir Clash Royale koçusun. Önceki analiz/bağlam:
${context || "(yok)"}

Sohbet geçmişi:
${historyText}

Oyuncunun yeni mesajı: "${message}"

Kısa, net, pratik bir şekilde Türkçe cevap ver.`;

    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CLAUDE_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 800,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!claudeRes.ok) {
      const body = await claudeRes.text();
      return res.status(claudeRes.status).json({ error: `Claude API hatası (${claudeRes.status}): ${body}` });
    }

    const claudeData = await claudeRes.json();
    const text = (claudeData.content || [])
      .map((b) => (b.type === "text" ? b.text : ""))
      .filter(Boolean)
      .join("\n");

    res.json({ reply: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası: sohbet yanıtı alınamadı." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✓ Sunucu çalışıyor: http://localhost:${PORT}\n`);
  if (!CR_KEY || CR_KEY === "buraya_yapistir" || !CLAUDE_KEY || CLAUDE_KEY === "buraya_yapistir") {
    console.log("⚠ UYARI: .env dosyasında eksik API key(ler) var. SETUP.md dosyasına bak.\n");
  }
});
