import { CONTACT } from "@/shared/constants/contact";

export const DESKBOT_PATH = "/deskbot";

export const DESKBOT = {
  name: "DeskBot",
  nickname: "Duko",
  tagline: "8 saatte kendi botunu yap",
  ageRange: "10–14 yaş",
  workshopAgeNote: "8–14 yaş atölye uygunluğu",
  startDateLabel: "6 Aralık 2026 Pazar",
  scheduleLabel: "4 Hafta · Toplam 8 Saat",
  venue: "T.C. Honaz Belediyesi Kitap Kafe",
  priceLabel: "4.500₺",
  priceNote:
    "Yaz döneminde 3D Yazıcı Teknolojileri eğitimini tamamlayanlara özel",
  paymentNote: "Nakit veya web sitesi üzerinden kredi kartına 12 taksite varan ödeme",
  capacityNote: "Sınırlı kontenjan",
  videoSrc: "/videos/deskbot-duko-intro.mp4",
  phoneDisplay: CONTACT.phoneDisplay,
  phoneTel: CONTACT.phoneTel,
  instagramHandle: CONTACT.instagramHandle,
  instagramUrl: CONTACT.instagramUrl,
} as const;

export const DESKBOT_WHATSAPP_MESSAGE =
  "Merhaba, DeskBot (Duko) atölyesi (6 Aralık 2026 · Honaz Kitap Kafe) hakkında kayıt ve kontenjan bilgisi almak istiyorum.";

export function getDeskbotWhatsAppUrl(): string {
  const phone = CONTACT.phoneTel.replace(/\D/g, "");
  const text = encodeURIComponent(DESKBOT_WHATSAPP_MESSAGE);
  return `https://wa.me/${phone}?text=${text}`;
}

export type DeskbotEmotionId =
  | "mutlu"
  | "saskin"
  | "uykulu"
  | "merakli"
  | "uzgun"
  | "ofkeli"
  | "gururlu"
  | "sakin"
  | "heyecanli"
  | "utanmis"
  | "dusunen";

export const DESKBOT_EMOTIONS: readonly {
  id: DeskbotEmotionId;
  label: string;
}[] = [
  { id: "mutlu", label: "Mutlu" },
  { id: "saskin", label: "Şaşkın" },
  { id: "uykulu", label: "Uykulu" },
  { id: "merakli", label: "Meraklı" },
  { id: "uzgun", label: "Üzgün" },
  { id: "ofkeli", label: "Öfkeli" },
  { id: "gururlu", label: "Gururlu" },
  { id: "sakin", label: "Sakin" },
  { id: "heyecanli", label: "Heyecanlı" },
  { id: "utanmis", label: "Utanmış" },
  { id: "dusunen", label: "Düşünen" },
] as const;

export const DESKBOT_BUILD_STEPS = [
  {
    n: "01",
    title: "Tasarla",
    body: "DeskBot’un üçgen kutusunu 3D olarak tasarla ve 3D yazıcıda üret.",
  },
  {
    n: "02",
    title: "Yerleştir",
    body: "Ekranı, dokunmatiği, devre bağlantılarını ve kartı kutuna yerleştir.",
  },
  {
    n: "03",
    title: "Canlandır",
    body: "Yazılım yüklenir, Duko uyanır, tepki verir ve senin botun olur.",
  },
] as const;

export const DESKBOT_FEATURES = [
  {
    title: "14 tek tuşlu oyun",
    body: "Tek dokunuşla açılan mini oyunlar; beklerken, molada, masada.",
  },
  {
    title: "Saat, Pomodoro ve araçlar",
    body: "Odak sayacı ve masaüstü araçları — telefonsuz da çalışır.",
  },
  {
    title: "20 meydan okuma",
    body: "Gerçek sorunlar için 20 görev; ipucusuz çözenlere 3 yıldız.",
  },
] as const;

export const DESKBOT_JOURNEY = [
  {
    range: "Ders 1–40",
    title: "Kaşif",
    body: "Temeller, ilk tepkiler, ilk küçük projeler.",
    cert: "40. derste numaralı sertifika",
  },
  {
    range: "Ders 41–70",
    title: "Kodcu",
    body: "Bloklarla düşünme, duygular, oyun mantığı.",
    cert: "70. derste numaralı sertifika",
  },
  {
    range: "Ders 71–100",
    title: "Usta",
    body: "Projeler, meydan okumalar, kendi Duko stilin.",
    cert: "100. derste numaralı sertifika",
  },
] as const;

export const DESKBOT_HARDWARE = [
  "ESP32-C3",
  '1,3" OLED ekran',
  "Tek dokunmatik düğme",
  "USB-C şarj",
  "50 mm üçgen prizma gövde",
] as const;

export const DESKBOT_PARENT_GUARANTEES = [
  "İnternete bağlanmaz — veri cihazda kalır",
  "30 dakikada mola önerir",
  "Yaşa göre günlük 60 veya 90 dakika kullanım",
  "Ebeveyn PIN’i ve süre ayarları",
] as const;
