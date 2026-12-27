import { describe, expect, it } from "vitest";

import { isCompletedPrinterTraining } from "@/shared/utils/printer-workshop-access";

describe("isCompletedPrinterTraining", () => {
  it("opens the workshop after the 3D printer course is completed", () => {
    expect(
      isCompletedPrinterTraining({
        status: "completed",
        title: "3D Yazıcı Teknolojileri Eğitimi",
        slug: "3d-yazc-teknolojileri-egitimi-mwalz1br",
        programCode: "3DMO",
      }),
    ).toBe(true);
  });

  it("keeps the workshop closed before completion and for DeskBot courses", () => {
    expect(
      isCompletedPrinterTraining({
        status: "registered",
        title: "3D Yazıcı Teknolojileri Eğitimi",
        slug: "3d-yazc-teknolojileri-egitimi",
        programCode: "3DMO",
      }),
    ).toBe(false);
    expect(
      isCompletedPrinterTraining({
        status: "completed",
        title: "3D Yazıcı ile Sıfırdan DeskBot Yapım Atölyesi",
        slug: "3d-yazc-ile-sfrdan-deskbot-yapm-atolyesi",
        programCode: "3DYD",
      }),
    ).toBe(false);
  });
});
