/** Fixed IDs from migration 097 — Fennec hybrid kit academy. */
export const FENNEC_SHADOW_EVENT_ID = "f01ec001-d00a-4f00-a001-000000000001";
export const FENNEC_COURSE_ID = "f01ec001-c0a0-4f00-a001-000000000001";
export const FENNEC_COURSE_SLUG = "fennec-duko-atolyesi";
export const FENNEC_PROGRAM_CODE = "FNK";
export const FENNEC_PRODUCT_SLUG = "fennec-duko-kiti";
export const FENNEC_PRODUCT_PATH = `/urunler/${FENNEC_PRODUCT_SLUG}`;

export const FENNEC_KIT_VARIANTS = {
  standard: {
    id: "standard",
    label: "Standart Kit",
    amountTryCents: 800_000,
  },
  pro_3d_pen: {
    id: "pro_3d_pen",
    label: "3D Kalemli Pro Kit",
    amountTryCents: 1_000_000,
  },
} as const;

export type FennecKitVariantId = keyof typeof FENNEC_KIT_VARIANTS;

export function fennecKitAmountTryCents(variant: FennecKitVariantId): number {
  return FENNEC_KIT_VARIANTS[variant].amountTryCents;
}

export const FENNEC_PRODUCT = {
  slug: FENNEC_PRODUCT_SLUG,
  title: "Fennec Duko Kiti",
  subtitle: "Hibrit STEM Atölyesi",
  description:
    "Evde kurulan Fennec Duko kiti ve 4 haftalık online STEM atölyesi. Ön test, haftalık videolar, kontrol listeleri ve bitirme değerlendirmesiyle tamamlanır; başarıda D2P-FNK sertifikası üretilir.",
  highlights: [
    "Fennec Duko fiziksel kit + kargo",
    "4 haftalık sıralı online atölye",
    "Ön Test ve Son Test zorunlu",
    "Tamamlayınca D2P-FNK sertifikası",
  ],
} as const;

/** Display titles for FNK surveys (reuse existing survey_responses dimensions). */
export const FENNEC_PRE_TEST_TITLE = "Fennec Duko Başlangıç Değerlendirmesi";
export const FENNEC_POST_TEST_TITLE = "Fennec Duko Bitirme Değerlendirmesi";
