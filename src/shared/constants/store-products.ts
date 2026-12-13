import type {
  DifficultyLevel,
  Product,
  ProductCategory,
  ProductVariant,
} from "@/core/domain/store";

/**
 * 3D kalem görselleri. Dosyayı aynı isimle değiştirmek yeterlidir.
 * public/images/products/
 */
export const PEN_PRODUCT_IMAGES = {
  pen: "/images/products/3d-kalem.jpg",
  penStudio: "/images/products/3d-kalem-3.jpg",
  penAlt: "/images/products/3d-kalem-2.jpg",
  bundle: "/images/products/3d-kalem-set.jpg",
  filamentPack: "/images/products/filament-10-renk.jpg",
  filamentPack5: "/images/products/filament-5-renk.jpg",
  filamentPack3: "/images/products/filament-3-renk.jpg",
} as const;

export const PEN_SLUG = "3d-kalem";
export const PEN_BUNDLE_SLUG = "3d-kalem-8-renk-filament-seti";
export const FILAMENT_PACK_SLUG = "3d-kalem-filament-paketi";
export const FILAMENT_PACK_5_SLUG = "3d-kalem-5-renk-filament";
export const FILAMENT_PACK_3_SLUG = "3d-kalem-3-renk-filament";

const PEN_WORKSHOP_SUBTITLE =
  "D2P Academy derslerinde ve atölyelerinde aktif olarak kullandığımız, eğitmen onaylı 3D çizim kalemi.";

const PEN_WORKSHOP_DESCRIPTION =
  "Hayal gücünü kağıttan çıkarıp üç boyutlu gerçekliğe dönüştürün! D2P Academy atölyelerinde öğrencilerimizle birebir kullandığımız ve dayanıklılığını test ettiğimiz bu 3D kalem, hem ilk kez deneyecek çocuklar hem de detaylı projeler üretmek isteyen gençler için idealdir.";

const PEN_WORKSHOP_HIGHLIGHTS = [
  "Atölye ve eğitim onaylı: Derslerimizde aktif olarak kullandığımız, çocukların el yapısına ve uzun süreli kullanıma uygun modeldir.",
  "Hafif ve ergonomik: Sadece 60 gram ağırlığındaki dengeli gövdesi sayesinde küçük elleri yormaz, rahat bir tutuş sağlar.",
  "Ayarlanabilir çizim hızı: Yavaş ve kontrollü başlangıçtan hızlı doldurmaya kadar her seviyeye uygun hız ayarı sunar.",
  "Hızlı ısınma ve stabil akış: Kısa sürede kullanıma hazır hale gelir, kesintisiz ve pürüzsüz çizim deneyimi verir.",
  "Geniş filament uyumu: Standart 1.75 mm PLA ve ABS filamentlerle sorunsuz çalışır. Çocuklar için kokusuz ve bitkisel bazlı PLA filament önerilir.",
] as const;

const PEN_WORKSHOP_SPEC_ROWS = [
  { label: "Ağırlık", value: "60 gram (Ultra hafif)" },
  { label: "Uç (Nozzle) çapı", value: "0.7 mm (detaylı ve pürüzsüz çizimler için)" },
  { label: "Uyumlu filament", value: "1.75 mm PLA ve ABS" },
  { label: "Hız kontrolü", value: "Ayarlanabilir besleme hızı" },
  { label: "Güç girişi", value: "USB (DC 5V / 2A, powerbank veya standart adaptör ile kolay kullanım)" },
  { label: "Gövde", value: "Dayanıklı ABS, beyaz tasarım" },
] as const;

const PEN_BOX_BASE = [
  "1 adet D2P Atölye Serisi 3D Kalem (Beyaz)",
  "1 adet USB güç kablosu",
  "3 adet deneme filamenti",
  "Başlangıç için örnek çizim şablonu",
  "Kullanım kılavuzu",
] as const;

const FILAMENT_SERIES: readonly ProductVariant[] = [
  { id: "rengarenk", label: "Rengarenk Seri" },
  { id: "pastel", label: "Pastel Seri" },
];

export const STORE_PRODUCTS: readonly Product[] = [
  {
    id: "prod-3d-kalem",
    slug: PEN_SLUG,
    brand: "D2P Academy",
    title: "D2P Atölye Serisi 3D Kalem (Beyaz)",
    subtitle: PEN_WORKSHOP_SUBTITLE,
    description: PEN_WORKSHOP_DESCRIPTION,
    highlightsTitle: "Neden bu 3D kalem?",
    highlights: PEN_WORKSHOP_HIGHLIGHTS,
    price: 2000,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "education-kit",
    images: [
      { src: PEN_PRODUCT_IMAGES.penStudio, alt: "D2P Atölye Serisi 3D Kalem, beyaz" },
      { src: PEN_PRODUCT_IMAGES.pen, alt: "D2P Atölye Serisi 3D Kalem, beyaz gövde" },
      { src: PEN_PRODUCT_IMAGES.penAlt, alt: "D2P Atölye Serisi 3D Kalem, beyaz gövde ve uç" },
    ],
    upsell: {
      href: `/magaza/${PEN_BUNDLE_SLUG}`,
      message:
        "Set olarak al, 500 TL kazan! 1.500 TL değerindeki 10 renkli özel filament paketini kalemle birlikte sadece 3.000 TL'ye alabilirsin.",
      cta: "Avantajlı paketi seç",
    },
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Çocuk ve genç",
      assemblyTime: "Kullanıma hazır",
      material: "Dayanıklı ABS, beyaz gövde",
      specRows: PEN_WORKSHOP_SPEC_ROWS,
    },
    boxContents: PEN_BOX_BASE,
    bomList: {
      printedParts: [],
      electronicParts: [],
      digitalAccess: [],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-3d-kalem-set",
    slug: PEN_BUNDLE_SLUG,
    brand: "D2P Academy",
    title: "D2P Atölye Serisi 3D Kalem + 10 Renk Filament Seti",
    subtitle: PEN_WORKSHOP_SUBTITLE,
    description: PEN_WORKSHOP_DESCRIPTION,
    highlightsTitle: "Neden bu 3D kalem?",
    highlights: PEN_WORKSHOP_HIGHLIGHTS,
    price: 3000,
    compareAtPrice: 3500,
    badge: "En Çok Tercih Edilen",
    currency: "TRY",
    stockStatus: "in_stock",
    category: "bundle",
    images: [
      {
        src: PEN_PRODUCT_IMAGES.bundle,
        alt: "D2P Atölye Serisi 3D Kalem ve 10 renk filament seti",
      },
    ],
    variants: FILAMENT_SERIES,
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Çocuk ve genç",
      assemblyTime: "Kullanıma hazır",
      material: "Dayanıklı ABS, beyaz gövde",
      specRows: PEN_WORKSHOP_SPEC_ROWS,
    },
    boxContents: [
      ...PEN_BOX_BASE,
      "10 renk 3D kaleme özel filament paketi (seçilen seri)",
    ],
    bomList: {
      printedParts: [],
      electronicParts: [],
      digitalAccess: [],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-3d-kalem-filament",
    slug: FILAMENT_PACK_SLUG,
    brand: "D2P Academy",
    title: "3D Kaleme Özel Filament Paketi",
    subtitle: "10 renk yedek filament",
    description:
      "3D kalemlerle tam uyumlu, akıcı ve güvenli 10 farklı renkten oluşan yedek filament paketi. Rengarenk veya Pastel seriden birini seçerek sipariş verirsiniz.",
    highlights: [
      "10 farklı renk",
      "3D kalemle uyumlu filament",
      "Rengarenk veya Pastel seri",
      "Yedek sarf malzemesi",
    ],
    price: 1500,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "3d-design-part",
    images: [
      {
        src: PEN_PRODUCT_IMAGES.filamentPack,
        alt: "10 renk 3D kalem filament paketi",
      },
    ],
    variants: FILAMENT_SERIES,
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Çocuk ve genç",
      assemblyTime: "Kullanıma hazır",
      material: "3D kalem filamenti, 10 renk",
    },
    bomList: {
      printedParts: ["10 renk filament paketi"],
      electronicParts: [],
      digitalAccess: [],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-3d-kalem-filament-5",
    slug: FILAMENT_PACK_5_SLUG,
    brand: "D2P Academy",
    title: "3D Kaleme Özel 5 Renk Filament Paketi",
    subtitle: "Siyah, beyaz, mavi, sarı ve kırmızı",
    description:
      "3D kalemlerle tam uyumlu 5 renkten oluşan filament paketi. Siyah, beyaz, mavi, sarı ve kırmızı renkler başlangıç çizimleri ve atölye çalışmaları için hazır bir set sunar.",
    highlights: [
      "5 renk: siyah, beyaz, mavi, sarı, kırmızı",
      "3D kalemle uyumlu 1.75 mm filament",
      "Yedek sarf malzemesi",
    ],
    price: 850,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "3d-design-part",
    images: [
      {
        src: PEN_PRODUCT_IMAGES.filamentPack5,
        alt: "5 renk 3D kalem filament paketi",
      },
    ],
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Çocuk ve genç",
      assemblyTime: "Kullanıma hazır",
      material: "3D kalem filamenti, 5 renk",
      specRows: [
        { label: "Renk sayısı", value: "5" },
        { label: "Renkler", value: "Siyah, beyaz, mavi, sarı, kırmızı" },
        { label: "Uyumlu filament", value: "1.75 mm, 3D kalem" },
        { label: "Kullanım", value: "Yedek sarf malzemesi" },
      ],
    },
    boxContents: [
      "1 adet siyah filament",
      "1 adet beyaz filament",
      "1 adet mavi filament",
      "1 adet sarı filament",
      "1 adet kırmızı filament",
    ],
    bomList: {
      printedParts: [],
      electronicParts: [],
      digitalAccess: [],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-3d-kalem-filament-3",
    slug: FILAMENT_PACK_3_SLUG,
    brand: "D2P Academy",
    title: "3D Kaleme Özel 3 Ana Renk Filament Paketi",
    subtitle: "Mavi, sarı ve kırmızı",
    description:
      "3D kalemlerle tam uyumlu 3 ana renkten oluşan filament paketi. Mavi, sarı ve kırmızı renkler ilk çizimler ve atölye çalışmaları için sade bir başlangıç seti sunar.",
    highlights: [
      "3 ana renk: mavi, sarı, kırmızı",
      "3D kalemle uyumlu 1.75 mm filament",
      "Yedek sarf malzemesi",
    ],
    price: 550,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "3d-design-part",
    images: [
      {
        src: PEN_PRODUCT_IMAGES.filamentPack3,
        alt: "3 ana renk 3D kalem filament paketi",
      },
    ],
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Çocuk ve genç",
      assemblyTime: "Kullanıma hazır",
      material: "3D kalem filamenti, 3 ana renk",
      specRows: [
        { label: "Renk sayısı", value: "3" },
        { label: "Renkler", value: "Mavi, sarı, kırmızı" },
        { label: "Uyumlu filament", value: "1.75 mm, 3D kalem" },
        { label: "Kullanım", value: "Yedek sarf malzemesi" },
      ],
    },
    boxContents: [
      "1 adet mavi filament",
      "1 adet sarı filament",
      "1 adet kırmızı filament",
    ],
    bomList: {
      printedParts: [],
      electronicParts: [],
      digitalAccess: [],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-ath-planespotter",
    slug: "ath-planespotter-masaustu-ucak-izleme-cihazi",
    brand: "ATH",
    title: "ATH PlaneSpotter",
    subtitle: "Canlı Masaüstü Uçak İzleme Radarı",
    description:
      "Gökyüzündeki canlı trafiği masanıza taşıyın. ATH PlaneSpotter, bulunduğunuz bölgenin üstünden geçen ticari uçakları ve hava araçlarını gerçek zamanlı olarak ekranına taşıyan akıllı bir masaüstü izleme cihazıdır. Kurulum veya teknik montaj gerektirmeyen Tak Çalıştır yapısı sayesinde kutudan çıktığı anda çalışma masanızın en dikkat çekici teknoloji objesi olmaya hazırdır.\n\nSesli ve titreşimli akıllı ikaz sistemi: Gözünüz sürekli ekranda olmasa bile gökyüzündeki hareketliliği kaçırmazsınız. PlaneSpotter, belirlediğiniz kapsama alanına yeni bir uçak girdiğinde dahili titreşim motoru ve sesli uyarı sistemi ile sizi anında haberdar eder.\n\nSaniyeler içinde konumunuzu tanımlayın: Cihazı standart bir Type-C kablo ile güce bağladıktan sonra dahili Wi-Fi arayüzü üzerinden kendi konumunuzu veya takip etmek istediğiniz bölge koordinatını kolayca girebilirsiniz. Belirlediğiniz yarıçap içerisindeki hava sahasını tarayarak üzerinizden geçen uçakları anlık olarak ekranına yansıtır.\n\n%100 ATH tasarımı ve mühendisliği: Dış kabuk tasarımından gömülü radar yazılımına ve donanım mimarisine kadar her detay tamamen ATH bünyesinde geliştirilmiş ve üretilmiştir.",
    highlights: [
      "Gerçek zamanlı hava sahası takibi",
      "Sesli ve titreşimli akıllı ikaz",
      "Wi-Fi ile kolay konum / bölge ayarı",
      "Type-C tak-çalıştır güç girişi",
      "Kurulumsuz, kullanıma hazır cihaz",
      "%100 ATH tasarım ve mühendislik",
    ],
    price: 3450,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "ready-device",
    images: [
      {
        src: "/images/store/ath-planespotter-military.jpg",
        alt: "ATH PlaneSpotter askeri yeşil masaüstü uçak izleme radarı",
      },
      {
        src: "/images/store/ath-planespotter-navy.jpg",
        alt: "ATH PlaneSpotter lacivert masaüstü uçak izleme radarı",
      },
      {
        src: "/images/store/ath-planespotter-white.jpg",
        alt: "ATH PlaneSpotter beyaz masaüstü uçak izleme radarı",
      },
    ],
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Genel / Havacılık Meraklıları",
      assemblyTime: "Kurulumsuz (Tak Çalıştır / Plug & Play)",
      material: "ATH endüstriyel dış kabuk (özel üretim)",
      microcontroller: "Dahili Wi-Fi 2.4 GHz + sesli/titreşimli ikaz ünitesi",
    },
    bomList: {
      printedParts: ["1x ATH PlaneSpotter (montajlı hazır cihaz)"],
      electronicParts: [
        "Dahili sesli uyarı ve titreşim (haptik) ikaz sistemi",
        "USB Type-C güç girişi (5V DC sürekli besleme)",
        "1x Type-C güç kablosu",
      ],
      digitalAccess: [
        "Hızlı başlangıç kılavuzu",
        "Wi-Fi web arayüzü ile konum / bölge (koordinat) ayarı",
        "Canlı uçak tespiti ve ekran bildirimi",
      ],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-ath-360-doner-tabla",
    slug: "ath-360-doner-sergileme-tablasi",
    brand: "ATH",
    title: "ATH 360° Döner Sergileme Tablası",
    subtitle: "210 mm Tam Tur Sunum Standı",
    description:
      "Ürünlerinizi ve koleksiyonlarınızı her açıdan kusursuzca sergileyin. ATH 360° Döner Sergileme Tablası; e-ticaret çekimleri, sosyal medya videoları ve vitrin sunumları için tasarlanmış kablosuz, bataryalı bir döner standdır. Şık ve minimal gövdesi sayesinde dikkat ürününüzde kalır.\n\n210 mm geniş sergileme alanı: Takı, kozmetik, figür, model, elektronik, ayakkabı ve dekoratif objeler için idealdir. Akıcı 360° dönüşü titreşimsiz ve takılmasız çalışır; profesyonel fotoğraf ve video çekimlerine uygundur.\n\nKablo karmaşası yok: Kaliteli bir 9V pil ile 10+ saat kesintisiz performans sunar. Prize ihtiyaç duymadan istediğiniz yerde kullanabilirsiniz.\n\nRenk seçenekleri: Standart olarak siyah ve beyaz üretilir. Talep ettiğiniz özel renklerde de üretilebilir — sipariş öncesi iletişime geçmeniz yeterlidir.",
    highlights: [
      "210 mm (21 cm) geniş sergileme alanı",
      "Akıcı ve sessiz 360° dönüş",
      "Kablosuz / 9V batarya ile kullanım",
      "Tek şarjda 10+ saat kesintisiz performans",
      "Siyah ve beyaz standart; özel renk üretilebilir",
      "E-ticaret, vitrin ve koleksiyon sunumuna uygun",
    ],
    price: 2500,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "display-presentation",
    images: [
      {
        src: "/images/store/ath-360-doner-tabla-beyaz.jpg",
        alt: "ATH beyaz 360 derece döner sergileme tablası",
      },
      {
        src: "/images/store/ath-360-doner-tabla-siyah.jpg",
        alt: "ATH siyah 360 derece döner sergileme tablası",
      },
    ],
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Genel / Sunum & İçerik Üreticileri",
      assemblyTime: "Kurulumsuz (batarya tak, çalıştır)",
      material: "ATH endüstriyel dış kabuk (siyah / beyaz / özel renk)",
      microcontroller: "Dahili motor + güç anahtarı (9V batarya)",
    },
    bomList: {
      printedParts: ["1x 210 mm 360° döner sergileme tablası"],
      electronicParts: [
        "Dahili sessiz dönüş motoru",
        "9V batarya yuvası (batarya kutuya dahil değildir)",
        "Ön panel güç anahtarı",
      ],
      digitalAccess: [
        "Kullanım önerileri (e-ticaret / sosyal medya çekimi)",
        "Renk seçimi: siyah, beyaz veya özel talep",
      ],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
  {
    id: "prod-ath-y-karistirici",
    slug: "ath-y-tipi-laboratuvar-karistirici",
    brand: "ATH",
    title: "ATH Y-Tipi Laboratuvar Karıştırıcı",
    subtitle: "Masaüstü Toz ve Granül Homojen Karıştırıcı",
    description:
      "ATH Y-Tipi Laboratuvar Karıştırıcı; toz, granül ve küçük numuneleri homojen biçimde karıştırmak için tasarlanmış kompakt bir masaüstü laboratuvar ekipmanıdır. Y-formundaki kap, dönme hareketiyle numuneyi eşit dağıtır; açık çerçeve gövdesi çalışma tezgâhında az yer kaplar.\n\nDayanıklı ATH gövde ve rulmanlı mil yatağı ile dengeli dönüş sağlar. Ön paneldeki güç kontrolü ile cihazı hızlıca çalıştırıp durdurabilirsiniz.\n\nRenk seçenekleri: Standart üretim gri / siyah tonlarındadır. Özel renk talepleriniz için lütfen bizimle iletişime geçin.",
    highlights: [
      "Y-tipi kap ile homojen toz / granül karıştırma",
      "Kompakt masaüstü laboratuvar form faktörü",
      "Rulmanlı mil ve dengeli dönüş",
      "Ön panel güç kontrolü",
      "ATH markalı endüstriyel gövde",
      "Gri / siyah standart; özel renk için iletişime geçin",
    ],
    price: 4800,
    currency: "TRY",
    stockStatus: "in_stock",
    category: "lab-equipment",
    images: [
      {
        src: "/images/store/ath-y-karistirici-1.png",
        alt: "ATH Y-tipi laboratuvar karıştırıcı yan görünüm",
      },
      {
        src: "/images/store/ath-y-karistirici-2.png",
        alt: "ATH Y-tipi laboratuvar karıştırıcı ve numune kapları",
      },
      {
        src: "/images/store/ath-y-karistirici-3.png",
        alt: "ATH Y-tipi laboratuvar karıştırıcı çift açı görünümü",
      },
    ],
    specs: {
      difficulty: "Başlangıç",
      ageGroup: "Laboratuvar / Atölye / Eğitim",
      assemblyTime: "Kurulumsuz (tak-çalıştır masaüstü cihaz)",
      material: "ATH dayanıklı gövde (gri / siyah; özel renk talep üzerine)",
      microcontroller: "Dahili motor sürücü + ön panel güç kontrolü",
    },
    bomList: {
      printedParts: ["1x ATH Y-tipi laboratuvar karıştırıcı (montajlı)"],
      electronicParts: [
        "Dahili motor ve aktarım grubu",
        "Rulmanlı mil yatakları",
        "Ön panel güç anahtarı / kontrol ünitesi",
      ],
      digitalAccess: [
        "Kısa kullanım kılavuzu",
        "Özel renk talebi için iletişim yönlendirmesi",
      ],
    },
    educationIntegration: {
      hasDigitalCourse: false,
      kitVersionStatus: "none",
      curriculumPreview: [],
    },
  },
] as const;

export const STORE_CATEGORY_LABELS: Record<ProductCategory, string> = {
  "education-kit": "Eğitim Kitleri",
  "ready-device": "Hazır Cihazlar (Tak-Çalıştır)",
  "lab-equipment": "Laboratuvar Ekipmanları",
  "display-presentation": "Sunum / Sergileme",
  "3d-design-part": "3D Tasarım Parçaları",
  electronics: "Elektronik & Modüller",
  bundle: "Avantajlı Setler (Bundle)",
};

/** Compact labels for product card badges. */
export const STORE_CATEGORY_CARD_LABELS: Record<ProductCategory, string> = {
  "education-kit": "Eğitim Kiti",
  "ready-device": "Tak-Çalıştır",
  "lab-equipment": "Laboratuvar",
  "display-presentation": "Sunum",
  "3d-design-part": "3D Parça",
  electronics: "Elektronik",
  bundle: "Set",
};

export const STORE_DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  "Başlangıç",
  "Orta",
  "İleri",
];

export function getStoreProductBySlug(slug: string): Product | undefined {
  return STORE_PRODUCTS.find((product) => product.slug === slug);
}

export function getStoreProductVariant(
  product: Product,
  variantId: string | null | undefined,
): ProductVariant | null {
  if (!product.variants?.length || !variantId) {
    return null;
  }
  return product.variants.find((variant) => variant.id === variantId) ?? null;
}

export function storeProductOrderTitle(product: Product, variant: ProductVariant | null): string {
  if (!variant) {
    return product.title;
  }
  return `${product.title} — ${variant.label}`;
}

export function getAllStoreProductSlugs(): string[] {
  return STORE_PRODUCTS.map((product) => product.slug);
}
