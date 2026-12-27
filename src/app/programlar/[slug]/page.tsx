import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { createSupabasePublicClient } from "@/infrastructure/supabase/create-public-client";
import { ProgramDetail } from "@/presentation/components/programs/program-detail";
import {
  ACADEMY_PROGRAMS,
  eventMatchesProgram,
  getProgramBySlug,
  programPath,
} from "@/shared/content/programs";
import { publicPageMetadata } from "@/shared/seo/metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return ACADEMY_PROGRAMS.map((program) => ({ slug: program.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) {
    return { title: "Program bulunamadı" };
  }

  return publicPageMetadata({
    title: program.seoTitle,
    description: program.description,
    path: programPath(program.slug),
    keywords: [program.seoTitle, "Denizli", "D2P Academy", "3D yazıcı eğitimi"],
  });
}

export default async function ProgramPage({ params }: PageProps) {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) {
    notFound();
  }

  let events: Awaited<ReturnType<SupabaseEventRepository["listPublishedUpcoming"]>> = [];
  try {
    const client = createSupabasePublicClient();
    if (client) {
      const upcoming = await new SupabaseEventRepository(client).listPublishedUpcoming(50);
      events = upcoming.filter((event) => eventMatchesProgram(event.title, program.eventMatch));
    }
  } catch {
    events = [];
  }

  return <ProgramDetail program={program} events={events} />;
}
