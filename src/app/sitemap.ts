import type { MetadataRoute } from "next";

import { GUIDE_ARTICLES } from "@/shared/content/guides";
import { SupabaseGalleryRepository } from "@/infrastructure/repositories/supabase-gallery-repository";
import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { tryCreateServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { STORE_PRODUCTS } from "@/shared/constants/store-products";
import { ACADEMY_PROGRAMS, programPath } from "@/shared/content/programs";
import { FENNEC_PRODUCT_PATH } from "@/shared/constants/fennec-academy";
import { absoluteUrl } from "@/shared/seo/metadata";
import { SITE_URL } from "@/shared/constants/site";

const PUBLIC_PATHS = [
  "/",
  "/etkinlikler",
  "/programlar",
  "/deskbot",
  FENNEC_PRODUCT_PATH,
  "/magaza",
  "/hakkimizda",
  "/galeri",
  "/iletisim",
  "/veli-rehberi",
  "/rehber",
  "/kurumsal-talep",
  "/kvkk",
  "/gizlilik-sozlesmesi",
  "/teslimat-ve-iade-sartlari",
  "/mesafeli-satis-sozlesmesi",
] as const;

export const revalidate = 3600;

function buildStaticEntries(now: Date): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: path === "/" ? SITE_URL : absoluteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries = buildStaticEntries(now);
  const programEntries: MetadataRoute.Sitemap = ACADEMY_PROGRAMS.map((program) => ({
    url: absoluteUrl(programPath(program.slug)),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const guideEntries: MetadataRoute.Sitemap = GUIDE_ARTICLES.map((article) => ({
    url: absoluteUrl(`/rehber/${article.slug}`),
    lastModified: new Date(`${article.publishedAt}T12:00:00`),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const storeEntries: MetadataRoute.Sitemap = STORE_PRODUCTS.map((product) => ({
    url: absoluteUrl(`/magaza/${product.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const client = tryCreateServiceRoleClient();
  if (!client) {
    return [...staticEntries, ...programEntries, ...guideEntries, ...storeEntries];
  }

  try {
    const galleryRepository = new SupabaseGalleryRepository(client);
    const eventRepository = new SupabaseEventRepository(client);

    const [albums, events] = await Promise.all([
      galleryRepository.listPublishedAlbums(),
      eventRepository.listPublishedSlugs(),
    ]);

    const albumEntries: MetadataRoute.Sitemap = albums.map((album) => ({
      url: absoluteUrl(`/galeri/${album.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    }));

    const eventEntries: MetadataRoute.Sitemap = events.map((event) => ({
      url: absoluteUrl(`/etkinlikler/${event.slug}`),
      lastModified: event.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [
      ...staticEntries,
      ...programEntries,
      ...guideEntries,
      ...storeEntries,
      ...albumEntries,
      ...eventEntries,
    ];
  } catch {
    return [...staticEntries, ...programEntries, ...guideEntries, ...storeEntries];
  }
}
