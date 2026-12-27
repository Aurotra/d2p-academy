import { CertificateVerificationBar } from "@/presentation/components/home/certificate-verification-bar";
import { DeskbotHomeTeaser } from "@/presentation/components/home/deskbot-home-teaser";
import { EventCalendarPreview } from "@/presentation/components/home/event-calendar-preview";
import { GalleryHomePreview } from "@/presentation/components/home/gallery-home-preview";
import { HeroSection } from "@/presentation/components/home/hero-section";
import { LogoMarquee } from "@/presentation/components/home/logo-marquee";
import { LearningValuesSection } from "@/presentation/components/home/learning-values-section";
import { ProgramsHomeLinks } from "@/presentation/components/home/programs-home-links";
import { UpcomingEventsPopupHost } from "@/presentation/components/home/upcoming-events-popup-host";
import { homePageMetadata } from "@/shared/seo/public-pages";

export const dynamic = "force-dynamic";

export const metadata = homePageMetadata;

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <DeskbotHomeTeaser />
      <ProgramsHomeLinks />
      <EventCalendarPreview />
      <LearningValuesSection />
      <CertificateVerificationBar />
      <GalleryHomePreview />
      <LogoMarquee />
      <UpcomingEventsPopupHost />
    </>
  );
}
