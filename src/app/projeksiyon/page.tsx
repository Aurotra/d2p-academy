import type { Metadata } from "next";

import { ProjectionBackdrop } from "@/presentation/components/brand/projection-backdrop";
import { NO_INDEX_METADATA } from "@/shared/seo/metadata";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Projeksiyon",
  description: "D2P Academy logo projeksiyon arka planı — tam ekran yansıtma.",
};

/** Public brand backdrop for classroom projection / whiteboard photos. No login. */
export default function ProjeksiyonPage() {
  return <ProjectionBackdrop />;
}
