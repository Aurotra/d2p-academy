import type { AcademyProgram } from "@/shared/content/programs";
import { programPath } from "@/shared/content/programs";
import { SITE_NAME, SITE_URL } from "@/shared/constants/site";
import { absoluteUrl } from "@/shared/seo/metadata";

export function ProgramJsonLd({ program }: { program: AcademyProgram }) {
  const url = absoluteUrl(programPath(program.slug));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        name: program.title,
        description: program.description,
        url,
        provider: {
          "@type": "EducationalOrganization",
          name: SITE_NAME,
          url: SITE_URL,
        },
        inLanguage: "tr-TR",
        educationalLevel: program.eventMatch === "mechanics" ? "Intermediate" : "Beginner",
      },
      {
        "@type": "FAQPage",
        mainEntity: program.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Programlar",
            item: absoluteUrl("/programlar"),
          },
          { "@type": "ListItem", position: 3, name: program.title, item: url },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
