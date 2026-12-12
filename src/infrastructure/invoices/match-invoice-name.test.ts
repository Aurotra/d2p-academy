import { describe, expect, it } from "vitest";

import { matchInvoiceToProfile } from "@/infrastructure/invoices/match-invoice-name";

const parent = {
  id: "parent-1",
  fullName: "Ayşe Yılmaz",
  email: "ayse@example.com",
  role: "parent" as const,
  parentId: null,
};

const child = {
  id: "child-1",
  fullName: "Ege Yılmaz",
  email: null,
  role: "student" as const,
  parentId: "parent-1",
};

describe("matchInvoiceToProfile", () => {
  it("matches a parent name inside the invoice text", () => {
    const result = matchInvoiceToProfile({
      pdfText: "SAYIN AYŞE YILMAZ\nEğitim bedeli",
      fileName: "fatura.pdf",
      candidates: [parent, child],
    });

    expect(result.status).toBe("matched");
    expect(result.parentId).toBe("parent-1");
    expect(result.recipientEmail).toBe("ayse@example.com");
    expect(result.detectedName).toBe("Ayşe Yılmaz");
  });

  it("routes a child name on the invoice to the parent email", () => {
    const result = matchInvoiceToProfile({
      pdfText: "Alıcı: Ege Yılmaz",
      fileName: "ege.pdf",
      candidates: [parent, child],
    });

    expect(result.status).toBe("matched");
    expect(result.parentId).toBe("parent-1");
    expect(result.matchedProfileId).toBe("child-1");
    expect(result.recipientEmail).toBe("ayse@example.com");
  });

  it("uses the file name when the PDF has no text", () => {
    const result = matchInvoiceToProfile({
      pdfText: "",
      fileName: "Ege_Yilmaz_fatura.pdf",
      candidates: [parent, child],
    });

    expect(result.status).toBe("matched");
    expect(result.matchedProfileId).toBe("child-1");
  });

  it("stays unmatched when nobody fits", () => {
    const result = matchInvoiceToProfile({
      pdfText: "SAYIN MEHMET DEMİR",
      fileName: "fatura.pdf",
      candidates: [parent, child],
    });

    expect(result.status).toBe("unmatched");
    expect(result.parentId).toBeNull();
  });

  it("marks two different households as ambiguous", () => {
    const result = matchInvoiceToProfile({
      pdfText: "Ayşe Yılmaz ve Kerem Demir",
      fileName: "toplu.pdf",
      candidates: [
        parent,
        child,
        {
          id: "parent-2",
          fullName: "Kerem Demir",
          email: "kerem@example.com",
          role: "parent",
          parentId: null,
        },
      ],
    });

    expect(result.status).toBe("ambiguous");
    expect(result.parentId).toBeNull();
  });
});
