import { describe, expect, it } from "vitest";

import { isDukoStudioEnrollment } from "@/shared/utils/duko-studio-access";

describe("isDukoStudioEnrollment", () => {
  it("opens the studio for an active DeskBot enrollment", () => {
    expect(
      isDukoStudioEnrollment({
        status: "registered",
        title: "3D Yazıcı ile Sıfırdan DeskBot Yapım Atölyesi",
        slug: "3d-yazici-ile-sifirdan-deskbot",
      }),
    ).toBe(true);
  });

  it("keeps the studio closed for other courses and cancelled seats", () => {
    expect(
      isDukoStudioEnrollment({
        status: "registered",
        title: "3D Yazıcı Teknolojileri Eğitimi",
        slug: "3d-yazici-teknolojileri",
      }),
    ).toBe(false);
    expect(
      isDukoStudioEnrollment({
        status: "cancelled",
        title: "DeskBot Yapım Atölyesi",
        slug: "deskbot",
      }),
    ).toBe(false);
  });
});
