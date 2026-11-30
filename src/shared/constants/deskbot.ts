import { CONTACT } from "@/shared/constants/contact";

export const DESKBOT_PATH = "/deskbot";

export const DESKBOT = {
  name: "DeskBot",
  nickname: "Duko",
  brandLine: "Fennec Duko Eğitimi · Birinci Seviye",
  tagline: "8 saatte kendi kodlama botunu yap",
  nameMeaning: "Adı Latincede “yol gösteririm” demek.",
  ageRange: "10–14 yaş",
  workshopAgeNote: "8–14 yaş atölye uygunluğu",
  scheduleLabel: "4 Hafta · Toplam 8 Saat",
  locationsLabel: "Birden fazla yer ve tarihte",
  formatLabel: "Atölye + 100 derslik yolculuk",
  priceLabel: "4.500₺",
  priceNote:
    "Yaz döneminde 3D Yazıcı Teknolojileri eğitimini tamamlayanlara özel",
  paymentNote: "Nakit veya web sitesi üzerinden kredi kartına 12 taksite varan ödeme",
  capacityNote: "Her grupta sınırlı kontenjan",
  videoSrc: "/videos/deskbot-duko-intro.mp4",
  videoPoster: "/images/deskbot/video-poster.jpg",
  heroImage: "/images/deskbot/hero-wake.jpg",
  deviceImage: "/images/deskbot/duko-device.png",
  wordmarkImage: "/images/deskbot/duko-wordmark.png",
  sceneBlocksImage: "/images/deskbot/scene-blocks.jpg",
  sceneEmotionsImage: "/images/deskbot/scene-emotions.jpg",
  phoneDisplay: CONTACT.phoneDisplay,
  phoneTel: CONTACT.phoneTel,
  instagramHandle: CONTACT.instagramHandle,
  instagramUrl: CONTACT.instagramUrl,
} as const;

export const DESKBOT_WHATSAPP_MESSAGE =
  "Merhaba, DeskBot (Duko) Birinci Seviye eğitimi hakkında yakındaki gruplar, tarihler ve kayıt bilgisi almak istiyorum.";

export function getDeskbotWhatsAppUrl(): string {
  const phone = CONTACT.phoneTel.replace(/\D/g, "");
  const text = encodeURIComponent(DESKBOT_WHATSAPP_MESSAGE);
  return `https://wa.me/${phone}?text=${text}`;
}

/** Official emotion set from Birinci Seviye tanıtım sunumu. */
export type DeskbotEmotionId =
  | "mutlu"
  | "saskin"
  | "uykulu"
  | "kizgin"
  | "uzgun"
  | "agliyor"
  | "yorgun"
  | "kafasi_karisik"
  | "merakli"
  | "dusunen"
  | "emin_misin";

export const DESKBOT_EMOTIONS: readonly {
  id: DeskbotEmotionId;
  label: string;
}[] = [
  { id: "mutlu", label: "Mutlu" },
  { id: "saskin", label: "Şaşkın" },
  { id: "uykulu", label: "Uykulu" },
  { id: "kizgin", label: "Kızgın" },
  { id: "uzgun", label: "Üzgün" },
  { id: "agliyor", label: "Ağlıyor" },
  { id: "yorgun", label: "Yorgun" },
  { id: "kafasi_karisik", label: "Kafası karışık" },
  { id: "merakli", label: "Meraklı" },
  { id: "dusunen", label: "Düşünüyor" },
  { id: "emin_misin", label: "Emin misin" },
] as const;

export const DESKBOT_BUILD_STEPS = [
  {
    n: "01",
    title: "Tasarla",
    body: "Duko’nun üçgen kutusunu 3D olarak tasarla.",
  },
  {
    n: "02",
    title: "Bas",
    body: "Kutun 3D yazıcıda üretilir.",
  },
  {
    n: "03",
    title: "Yerleştir",
    body: "Ekranı, dokunmatiği ve kartı kutuna yerleştir.",
  },
  {
    n: "04",
    title: "Canlandır",
    body: "Yazılım yüklenir, Duko uyanır.",
  },
  {
    n: "05",
    title: "Kodla",
    body: "İlk derslerle ona öğretmeye başla.",
  },
] as const;

export const DESKBOT_TAKE_HOME = [
  {
    title: "Senin Duko’n",
    body: "Kendi tasarladığın kutuyla kodlama botu.",
  },
  {
    title: "USB-C kablo",
    body: "Evde telefon şarj adaptörüyle şarj edilir.",
  },
  {
    title: "Aktivasyon kartı",
    body: "Cihaza özel 16 karakterlik kod.",
  },
  {
    title: "Kılavuz",
    body: "Çocuklar ve aileleri için başlangıç rehberi.",
  },
] as const;

export const DESKBOT_FEATURES = [
  {
    title: "14 tek tuşlu oyun",
    body: "Derslerle açılır; rekorlar Duko’da saklanır. Refleks avı’ndan Yerçekimi topu’na.",
  },
  {
    title: "Saat, Pomodoro ve araçlar",
    body: "25/5 · 15/3 · 10/2 odak; zamanlayıcı, kronometre, alarm, zar, yazı-tura.",
  },
  {
    title: "20 meydan okuma",
    body: "Gerçek sorunlar: fırçalama koçu, resimli ilaç saati, nöbetçi seçici…",
  },
] as const;

export const DESKBOT_STAR_HINTS = [
  { stars: "★★★", label: "İpucusuz", detail: "3 yıldız" },
  { stars: "★★", label: "Bir ipucuyla", detail: "2 yıldız" },
  { stars: "★", label: "2+ ipucuyla", detail: "1 yıldız" },
] as const;

export const DESKBOT_JOURNEY = [
  {
    range: "Ders 1–40",
    title: "Kaşif",
    body: "Uyanış · Dokunuş · Sayılar · Zaman · Tasarım · Mantık · Oyunlar · Ustalık",
    cert: "40. derste numaralı, yazdırılabilir sertifika",
  },
  {
    range: "Ders 41–70",
    title: "Kodcu",
    body: "Tekrar · Akıllı kararlar · Değişkenler · Şans ve oyun mantığı · Kendi bloklarım",
    cert: "70. derste numaralı, yazdırılabilir sertifika",
  },
  {
    range: "Ders 71–100",
    title: "Usta",
    body: "Ekran ressamı · Listeler · Zaman ustası · Oyun tasarımcısı · Bitirme projesi",
    cert: "100. derste numaralı, yazdırılabilir sertifika",
  },
] as const;

export const DESKBOT_HARDWARE = [
  { label: "İşlemci", value: "ESP32-C3 (WiFi 2,4 GHz)" },
  { label: "Ekran", value: '1,3" OLED, 128×64' },
  { label: "Giriş", value: "Kapasitif tek dokunmatik" },
  { label: "Pil", value: "LiPo ≈ 250 mAh" },
  { label: "Şarj", value: "USB-C, 5 V" },
  { label: "Boyut", value: "50 mm eşkenar üçgen prizma" },
] as const;

export const DESKBOT_PARENT_GUARANTEES = [
  "İnternete bağlanmaz — rumuz, ilerleme ve çizimler yalnızca cihazda kalır",
  "30 dk’da esner / mola önerir; 45 dk’da 15 dk’lık uykuya geçer",
  "10–11 yaş 60 dk, 12–14 yaş 90 dk günlük süre (ebeveyn ayarıyla değişir)",
  "İsteğe bağlı 4 haneli ebeveyn PIN’i, süre ve oyun ayarları",
  "10 dakika dokunulmazsa pil için kendiliğinden uyur",
] as const;

export const DESKBOT_PANEL_TABS = [
  {
    title: "Bloklar",
    body: "Görev kartını oku, blokları sürükle, “Duko’ya yükle”ye bas.",
  },
  {
    title: "Tasarım",
    body: "Göz atölyesi ve 16×16 piksel atölyesi — kendi gözlerini çiz.",
  },
  {
    title: "Ayarlar",
    body: "Cihaz bilgisi, isteğe bağlı ev WiFi’si, profil ve ebeveyn ayarları.",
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
