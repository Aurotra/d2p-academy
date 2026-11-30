import { DeskbotLanding } from "@/presentation/components/deskbot/deskbot-landing";
import { deskbotPageMetadata } from "@/shared/seo/public-pages";

export const metadata = deskbotPageMetadata;

export default function DeskbotPage() {
  return <DeskbotLanding />;
}
