import { CONTACT } from "@/shared/constants/contact";

export const DESKBOT_PATH = "/deskbot";

export const DESKBOT = {
  name: "DeskBot",
  nickname: "Duko",
  brandLine: "D2P Academy · Birinci Seviye",
  /** Parent-facing hero promise */
  tagline: "8 saatte kendi kodlama botunu yap",
  heroSupport:
    "Başta hiçbir şey bilmeyen bir robotu ona sen öğretirsin. Eve ‘Bunu ben yaptım!’ diyeceği ilk mühendislik eseriyle döner.",
  nameMeaning: "Duko, Latincede “yol gösteririm” demek.",
  ageRange: "10–14 yaş",
  scheduleLabel: "4 hafta · toplam 8 saat",
  locationsLabel: "Yakında birkaç lokasyonda yeni gruplar",
  capacityNote: "Her grupta sınırlı kontenjan",
  pricingNote: "Güncel ücret Etkinlikler’de",
  paymentNote: "Web sitesi üzerinden kredi kartına 12 taksite varan ödeme",
  videoSrc: "/videos/deskbot-duko-intro.mp4",
  videoPoster: "/images/deskbot/video-poster.jpg",
  heroImage: "/images/deskbot/hero-wake.jpg",
  sceneBlocksImage: "/images/deskbot/scene-blocks.jpg",
  sceneEmotionsImage: "/images/deskbot/scene-emotions.jpg",
  homePromoImage: "/images/deskbot/home-promo.jpg",
  homePromoProductImage: "/images/deskbot/home-promo-product.jpg",
  phoneDisplay: CONTACT.phoneDisplay,
  phoneTel: CONTACT.phoneTel,
  instagramHandle: CONTACT.instagramHandle,
  instagramUrl: CONTACT.instagramUrl,
} as const;

export const DESKBOT_WHATSAPP_MESSAGE =
  "Merhaba, Duko (DeskBot) Birinci Seviye eğitimi için yakındaki gruplar, tarihler ve kontenjan hakkında bilgi almak istiyorum.";

export function getDeskbotWhatsAppUrl(): string {
  const phone = CONTACT.phoneTel.replace(/\D/g, "");
  const text = encodeURIComponent(DESKBOT_WHATSAPP_MESSAGE);
  return `https://wa.me/${phone}?text=${text}`;
}

/** Why a parent should enroll — conversion pillars */
export const DESKBOT_PARENT_REASONS = [
  {
    title: "Oyuncak değil, kendi eseri",
    body: "Duko dışarıda satılmaz. Çocuk gövdeyi 3D tasarlar, basar, donanımı yerleştirir ve canlandırır — masasında kendi botu kalır.",
  },
  {
    title: "8 saatte başlar, 100 dersle büyür",
    body: "Atölyede uyanır; evde telefon/tablet üzerinden 100 derslik yolculukla kodlama, tasarım ve problem çözme sürer.",
  },
  {
    title: "Güvenli masaüstü arkadaşı",
    body: "İnternete bağlanmaz, veri cihazda kalır. Mola önerir, günlük süre ve ebeveyn kontrolü vardır — ekran süresini siz yönetirsiniz.",
  },
] as const;

export const DESKBOT_BUILD_STEPS = [
  {
    n: "01",
    title: "Tasarla",
    body: "Üçgen gövdeyi 3D olarak çizer.",
  },
  {
    n: "02",
    title: "Bas",
    body: "Kutu 3D yazıcıda üretilir.",
  },
  {
    n: "03",
    title: "Yerleştir",
    body: "Ekran, dokunmatik ve kart kutuya yerleşir.",
  },
  {
    n: "04",
    title: "Canlandır",
    body: "Yazılım yüklenir, Duko uyanır.",
  },
  {
    n: "05",
    title: "Kodla",
    body: "İlk derslerle ona öğretmeye başlar.",
  },
] as const;

export const DESKBOT_TAKE_HOME = [
  {
    title: "Kendi Duko’su",
    body: "Tasarladığı kutuyla eve giden kodlama botu.",
  },
  {
    title: "Şarj kablosu",
    body: "Evde telefon adaptörüyle şarj edilir.",
  },
  {
    title: "Aktivasyon",
    body: "Cihaza özel kodla yolculuk başlar.",
  },
  {
    title: "Aile kılavuzu",
    body: "Kurulum ve kullanım için kısa rehber.",
  },
] as const;

/** Official OLED eye sprites under /images/deskbot/eyes/*.png */
export type DeskbotEmotionId =
  | "on"
  | "saga"
  | "sola"
  | "yukari"
  | "asagi"
  | "sag_ust"
  | "sasi"
  | "merakli"
  | "mutlu"
  | "kizgin"
  | "uzgun"
  | "agliyor"
  | "saskin"
  | "kafasi_karisik"
  | "uykulu"
  | "yorgun"
  | "goz_kirpma"
  | "gozluklu"
  | "ters_bakis"
  | "kapali";

export const DESKBOT_EMOTIONS: readonly {
  id: DeskbotEmotionId;
  label: string;
}[] = [
  { id: "on", label: "Ön" },
  { id: "mutlu", label: "Mutlu" },
  { id: "saskin", label: "Şaşkın" },
  { id: "merakli", label: "Meraklı" },
  { id: "kizgin", label: "Kızgın" },
  { id: "uzgun", label: "Üzgün" },
  { id: "agliyor", label: "Ağlıyor" },
  { id: "kafasi_karisik", label: "Kafası karışık" },
  { id: "uykulu", label: "Uykulu" },
  { id: "yorgun", label: "Yorgun" },
  { id: "goz_kirpma", label: "Göz kırpma" },
  { id: "gozluklu", label: "Gözlüklü" },
  { id: "saga", label: "Sağa bakış" },
  { id: "sola", label: "Sola bakış" },
  { id: "yukari", label: "Yukarı" },
  { id: "asagi", label: "Aşağı" },
  { id: "sag_ust", label: "Sağ üst" },
  { id: "sasi", label: "Şaşı" },
  { id: "ters_bakis", label: "Ters bakış" },
  { id: "kapali", label: "Kapalı" },
] as const;

export function deskbotEyeSrc(id: DeskbotEmotionId): string {
  return `/images/deskbot/eyes/${id}.png`;
}

export const DESKBOT_FEATURES = [
  {
    title: "14 tek tuşlu oyun",
    body: "Derslerle açılır; masaüstünde, telefonsuz oynanır.",
  },
  {
    title: "Odak araçları",
    body: "Saat, Pomodoro ve yardımcı araçlar — ders masasında yanındadır.",
  },
  {
    title: "20 gerçek meydan okuma",
    body: "Gündelik sorunlara kodla çözüm üretir; isteğe bağlı, yıldız kazandırır.",
  },
] as const;

export const DESKBOT_JOURNEY = [
  {
    range: "Ders 1–40",
    title: "Kaşif",
    body: "Uyanış, dokunuş, zaman, tasarım ve ilk oyunlar.",
    cert: "40. derste numaralı sertifika",
  },
  {
    range: "Ders 41–70",
    title: "Kodcu",
    body: "Kararlar, değişkenler, oyun mantığı ve kendi blokları.",
    cert: "70. derste numaralı sertifika",
  },
  {
    range: "Ders 71–100",
    title: "Usta",
    body: "Projeler, hata avcılığı ve bitirme eseri.",
    cert: "100. derste numaralı sertifika",
  },
] as const;

/** Parent-facing trust — no deep product internals */
export const DESKBOT_PARENT_GUARANTEES = [
  "İnternete bağlanmaz; ilerleme ve çizimler cihazda kalır",
  "Düzenli mola önerir; yaşa göre günlük kullanım süresi ayarlanır",
  "Ebeveyn PIN’i ve süre kontrolleri vardır",
  "Telefonsuz da saat, odak ve oyunlarla çalışır",
] as const;

export const DESKBOT_PANEL_TABS = [
  {
    title: "Bloklar",
    body: "Görevi oku, blokları sürükle, Duko’ya yükle.",
  },
  {
    title: "Tasarım",
    body: "Gözlerini ve animasyonunu kendisi çizer.",
  },
  {
    title: "Ayarlar",
    body: "Profil ve ebeveyn kontrolleri tek panelde.",
  },
] as const;

export const DESKBOT_GAMES_SAMPLE = [
  "Refleks avı",
  "Çöl koşusu",
  "Uçan Duko",
  "Tek tuş yılan",
  "Yerçekimi topu",
] as const;

export const DESKBOT_POMODORO_PRESETS = [
  { label: "25 / 5", work: 25 * 60 },
  { label: "15 / 3", work: 15 * 60 },
  { label: "10 / 2", work: 10 * 60 },
] as const;

export const DESKBOT_STAR_HINTS = [
  { stars: "★★★", label: "İpucusuz", detail: "3 yıldız" },
  { stars: "★★", label: "Bir ipucuyla", detail: "2 yıldız" },
  { stars: "★", label: "2+ ipucuyla", detail: "1 yıldız" },
] as const;
