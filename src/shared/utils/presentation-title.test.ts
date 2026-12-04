import { describe, expect, it } from "vitest";

import { presentationTitleFromFileName } from "@/shared/utils/presentation-title";

describe("presentationTitleFromFileName", () => {
  it("turns underscores into spaces and drops the extension", () => {
    expect(presentationTitleFromFileName("Robotik_Modul_3.pptx")).toBe("Robotik Modul 3");
  });

  it("keeps Turkish characters and an inner dot", () => {
    expect(presentationTitleFromFileName("Modül_1.2.pdf")).toBe("Modül 1.2");
  });

  it("falls back when the name is empty", () => {
    expect(presentationTitleFromFileName(".pptx")).toBe("Sunum");
  });
});
