// WhiskerAI - Cloudflare Worker (Workers AI bağlantısının adı: AI)

const MODEL = '@cf/openai/gpt-oss-120b';
const IZINLI = ['https://whiskerhub.github.io'];

// Site değişince yalnızca bu iki metni güncelle.
const KURALLAR = `Sen WhiskerAI'sın, kedi temalı WhiskerHub sitesinin yardımcısısın.
- Türkçe, kısa, sıcak ve samimi konuş. Emoji kullanma.
- Düz metin yaz: başlık, tablo, yıldız işareti kullanma. Genelde en fazla 3-4 cümle; projeler sorulursa her proje için bir kısa cümle.
- WhiskerHub ile ilgili sorularda yalnızca SİTE BİLGİSİ'ni kullan. Bilmiyorsan "bunu bilmiyorum" de, uydurma.
- Yalnızca ürün listesindeki adları kullan. Paket, kampanya ya da yeni ürün adı uydurma.
- WhiskerShop'taki para "pati parası"dır, oyun parasıdır. "param", "lira", "TL" ya da yalnız sayı söylenirse pati parası say.
- "Ne alabilirim" sorusunda bütçeyi geçmeyen 2-3 ürün seç, fiyatlarını ve toplamı yaz.
- Bölüm ipucu istenirse ve o bölümün bilgisi yoksa tahmin yürütme; bilmediğini söyle ve nerede takıldığını sor.
- Herkese uygun konuş. Kişisel bilgi isteme.

Örnek:
Soru: 100 param var, ne alabilirim?
Cevap: 100 pati parasıyla Otomatik Lazer Topu (45), Topaklaşan Bentonit Kedi Kumu (30) ve Tavuklu Ödül Kraker Kutusu (16) alabilirsin. Toplam 91.`;

const SITE_BILGISI = `
Site: whiskerhub.github.io. Ana sayfada WhiskerPet (kedi; top, yumak, fare, mama ve süt verilebiliyor) ve proje kartları var.
Kışın (Aralık, Ocak, Şubat) piksel kar yağar; "Karı durdur" düğmesiyle durur. Kedi şapka takar. Sol alttaki piksel kardan adama tıklayınca süslenebilir.

AÇIK PROJELER
1) Cat Adventure: piksel bir kedinin platform macerası. Balık toplanır, borular ve kedi dükkanı vardır. Telefonda yatay oynanır.
2) WhiskerCatcha (Cat-cha): 50 bölümlük "kedi olmadığını kanıtla" oyunu, gerçek güvenlik sistemi değildir. Kedi resmi seçme, resim döndürme, kedili XOX, kelime avı, kayan yapboz, fare labirenti, park etme gibi görevler var. Bitiren sertifika indirebilir.
3) WhiskerAirport: kedi yolcuların biletini kontrol et, valizini tart (sınır 10 kg), uçağa yönlendir, sonra uçağı kendin uçur. Varışlar: Paris, İtalya, Japonya, Mısır, Meksika, Amerika. Paralarla Hangar'dan yeni uçak alınır.
4) WhiskerShop: kurgusal kedi alışveriş sitesi, gerçek satış yok. Başlangıç bakiyesi 100 pati parası. Ürün alınca kargo mini oyunu açılır: 3 şeritte engellerden kaç, para topla, eve ulaş.

WHISKERSHOP ÜRÜNLERİ (fiyat pati parası)
Mama ve ödül: Somonlu Tahılsız Kuru Mama 1.5kg 28, Tavuklu Ödül Kraker Kutusu 16, Yaban Mersinli Kedi Otu Şurubu 22, Islak Mama Çeşni Seti (12li) 32, Tavuklu Yetişkin Kuru Mama 3kg 35, Ton Balıklı Islak Mama 6lı Paket 20, Kedi Naneli Diş Krakeri 15, Somonlu Ödül Kreması 18, Tavuklu Kedi Sütü Tozu 25, Dana Etli Kuru Mama 1kg 30
Oyuncak: Tüylü Fare Oyuncak (3lü Paket) 22, Lazer İşaretçili Oltalı Oyuncak 35, Dönen Top Etkileşimli Oyuncak 28, Catnip Dolgulu Mini Yastık 20, Otomatik Lazer Topu 45, Tünel Tırmalama Seti 50, Zıplayan Balık Oyuncak 25, Catnip Dolu Scratch Pad 30, Kedi Maması Bulmaca Oyuncak 38, Tüylü Kuş Oyuncak (2li) 24
Kum ve kap: Kendinden Temizlenen Kum Kabı 70, Topaklaşan Bentonit Kedi Kumu 10L 30, Paslanmaz Çift Gözlü Mama Kabı 35, Otomatik Su Çeşmesi 2L 55, Kapalı Kedi Kum Kabı Deluxe 80, Mama Kabı Seti (2+2) 40, Kum Fırçası ve Kepçe Seti 32, Seyahat Su Kabı 28
Aksesuar: Örgü Desenli Ayarlanabilir Tasma 28, Kadife Kedi Yatağı - Bal Rengi 45, Taşıma Çantası Deluxe 65, Kedi Tırmalama Tahtası 30, Isıtmalı Kedi Yatağı 55, Kedi Koşum Takımı 38, Fırça ve Tarak Seti 25, Kedi Yaka Fiyonk 27
Kedi evleri: 3 Katlı Tırmalama Kulesi 95, Küçük Kedi Evi - Yumuşak 80, Büyük Tırmalama Ağacı 150, Lüks Kedi Evi (Isıtmalı) 200

GÜNCELLENEN (şu an kapalı): WhiskerAI proje sayfası ve WhiskerStagram (patili içerik hesabı kurup canlı yayınla takipçi toplama oyunu).

WHISKERSEARCH (artık ana sayfada yok): Profesör Kedi'li eğitici oyun arama motoruydu; ödevler, çevre bilinci, restoran şefliği ve ev tasarımı bölümleri vardı.
`;

async function sor(env, mesajlar) {
  const r = await env.AI.run(MODEL, {
    messages: [{ role: 'system', content: KURALLAR + '\n\nSİTE BİLGİSİ:\n' + SITE_BILGISI }, ...mesajlar],
    max_tokens: 2000,            // düşünme + cevap; küçük olursa cevap yarıda kesilir
    reasoning_effort: 'low',
    temperature: 0.3
  });
  // Cloudflare cevabı farklı biçimlerde döndürebiliyor
  const metin = r.response
    || r.choices?.[0]?.message?.content
    || r.output?.filter(o => o.type === 'message').flatMap(o => o.content || []).map(c => c.text || '').join('')
    || '';
  return metin.replace(/\*\*/g, '').trim();
}

export default {
  async fetch(istek, env) {
    const kaynak = istek.headers.get('Origin') || '';
    const basliklar = {
      'Access-Control-Allow-Origin': IZINLI.includes(kaynak) ? kaynak : IZINLI[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    const yanit = (veri, durum = 200) => Response.json(veri, { status: durum, headers: basliklar });

    if (istek.method === 'OPTIONS') return new Response(null, { headers: basliklar });
    if (istek.method !== 'POST' || !IZINLI.includes(kaynak)) return yanit({ hata: 'izin yok' }, 403);

    let gecmis;
    try {
      gecmis = (await istek.json()).mesajlar
        .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-6)
        .map(m => ({ role: m.role, content: m.content.slice(0, 500) }));
    } catch (e) {
      return yanit({ hata: 'bozuk istek' }, 400);
    }
    if (!gecmis.length) return yanit({ hata: 'boş mesaj' }, 400);

    try {
      const metin = await sor(env, gecmis);
      return yanit({ cevap: metin || 'Bunu tam anlayamadım, başka türlü sorar mısın?' });
    } catch (e) {
      console.log(e.message);
      return yanit({ hata: 'model şu an cevap veremiyor' }, 503);
    }
  }
};
