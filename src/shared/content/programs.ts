export const PROGRAMS_PATH = "/programlar";

export interface ProgramFaq {
  question: string;
  answer: string;
}

export interface AcademyProgram {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  eyebrow: string;
  summary: string;
  audience: string;
  durationNote: string;
  outcomes: string[];
  includes: string[];
  faq: ProgramFaq[];
  eventMatch: "foundation" | "mechanics";
}

export const ACADEMY_PROGRAMS: AcademyProgram[] = [
  {
    slug: "3d-tasarim-ve-3d-yazici",
    title: "Denizli 3D Tasarım ve 3D Yazıcı Eğitimi",
    seoTitle: "Denizli 3D Yazıcı Kursu ve 3D Tasarım Eğitimi",
    description:
      "Denizli'de çocuklar için 3D tasarım ve 3D yazıcı eğitimi. D2P Academy atölyesinde modelleme, baskı ve üretim süreci uygulamalı işlenir.",
    eyebrow: "Başlangıç programı",
    summary:
      "Çocuklar bir fikri ekranda modele dönüştürür, 3D yazıcıda katman katman üretir ve ortaya çıkan işi birlikte değerlendirir. Program, Denizli'deki yüz yüze atölyelerde uygulanır.",
    audience:
      "3D tasarıma yeni başlayan okul çağındaki çocuklar. Güncel grubun yaş aralığı ve kontenjanı etkinlik sayfasında yer alır.",
    durationNote:
      "Yayındaki başlangıç grubu 6 saatlik yoğunlaştırılmış programdır. Tarih, saat ve ücret her grup için etkinlik sayfasında güncellenir.",
    outcomes: [
      "Kendi 3D tasarımını oluşturur",
      "Dijital modelin 3D yazıcıda nasıl üretildiğini görür",
      "Ölçü, ölçek ve basılabilirlik üzerine düşünür",
      "Takım içinde mini mühendislik görevlerini tamamlar",
      "Program sonunda katılım belgesi alır",
    ],
    includes: [
      "Uygulamalı 3D tasarım çalışması",
      "3D yazıcı ile üretim deneyimi",
      "Atölye malzemeleri ve eğitmen desteği",
      "Program sonunda katılım belgesi",
    ],
    faq: [
      {
        question: "Denizli'de 3D yazıcı kursu için önceden deneyim gerekir mi?",
        answer:
          "Başlangıç programı, 3D tasarıma yeni başlayan öğrenciler içindir. Çocuğun daha önce modelleme yapmış olması gerekmez.",
      },
      {
        question: "Eğitim nerede yapılıyor?",
        answer:
          "Gruplar Denizli'de, o etkinlik için duyurulan salonda yapılır. Güncel konum etkinlik sayfasında yazar. D2P Academy'nin adresi Pamukkale Teknokent'tedir.",
      },
      {
        question: "Ücret ve kayıt nasıl öğrenilir?",
        answer:
          "Güncel ücret, tarih ve kontenjan Etkinlikler sayfasındaki grup kartında yer alır. Kayıt veli hesabı üzerinden tamamlanır.",
      },
      {
        question: "Bu program robotik kodlama kursu mu?",
        answer:
          "Hayır. D2P Academy'nin başlangıç programı 3D tasarım ve 3D baskıya odaklanır. Çocuk hazır bir kiti birleştirmek yerine kendi modelini tasarlayıp üretir.",
      },
    ],
    eventMatch: "foundation",
  },
  {
    slug: "mekanik-sistemler",
    title: "3D Tasarımdan Mekanik Sistemlere Atölye",
    seoTitle: "Denizli Mekanik Sistemler Atölyesi — 3D Tasarımdan Mekanizmaya",
    description:
      "D2P Mekanik Sistemler Atölyesi: 3D tasarım bilgisini dişli, bağlantı ve hareket aktaran mekanizmalarla ileri taşıyan Denizli programı.",
    eyebrow: "İleri program",
    summary:
      "Temel 3D tasarım ve yazıcı deneyiminin ardından öğrenciler, durağan model yerine işleyen mekanizmalar tasarlar. Dişli, bağlantı ve hareket aktarımı 3D baskıyla denenir.",
    audience:
      "Daha önce 3D tasarım ve 3D yazıcı deneyimi olan öğrenciler. Güncel grubun koşulları etkinlik sayfasında yer alır.",
    durationNote:
      "Yayındaki grup birkaç haftaya yayılan uygulamalı bir programdır. Tarih, saat ve ücret etkinlik sayfasında güncellenir.",
    outcomes: [
      "Dişli ve bağlantı mekanizmalarını tasarlar",
      "Hareket aktaran parçaları 3D baskıyla üretir",
      "Parçaların birbirine uyumunu dener ve düzeltir",
      "Tasarımı gerçek bir mekanik probleme bağlar",
    ],
    includes: [
      "Mekanizma odaklı 3D tasarım çalışması",
      "3D yazıcı ile parça üretimi",
      "Atölye malzemeleri ve eğitmen desteği",
    ],
    faq: [
      {
        question: "Mekanik sistemler atölyesine kimler katılabilir?",
        answer:
          "Program, daha önce 3D tasarım ve 3D yazıcı deneyimi olan öğrenciler içindir. Başlangıç için önce temel 3D tasarım ve 3D yazıcı eğitimine bakılmalıdır.",
      },
      {
        question: "Temel eğitimi D2P'de almamış olmak engel mi?",
        answer:
          "Eşdeğer bir 3D tasarım ve baskı deneyimi varsa grup koşulları etkinlik sayfasından kontrol edilmelidir. Emin değilseniz kayıt öncesi bize yazabilirsiniz.",
      },
      {
        question: "Atölyede ne üretilir?",
        answer:
          "Öğrenciler dişli, bağlantı ve hareket aktaran parçalar tasarlar. Amaç, 3D baskıyı süs eşyası dışında işleyen bir mekanizmada kullanmaktır.",
      },
    ],
    eventMatch: "mechanics",
  },
];

export function getProgramBySlug(slug: string): AcademyProgram | undefined {
  return ACADEMY_PROGRAMS.find((program) => program.slug === slug);
}

export function programPath(slug: string): string {
  return `${PROGRAMS_PATH}/${slug}`;
}

export function eventMatchesProgram(
  title: string,
  match: AcademyProgram["eventMatch"],
): boolean {
  const normalized = title.toLocaleLowerCase("tr-TR");
  if (match === "mechanics") {
    return normalized.includes("mekanik");
  }

  const isDeskbot = normalized.includes("deskbot") || normalized.includes("duko");
  const isMechanics = normalized.includes("mekanik");
  return (
    !isDeskbot &&
    !isMechanics &&
    (normalized.includes("3d yazıcı") || normalized.includes("3d tasarım"))
  );
}
