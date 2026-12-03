import { describe, expect, it } from "vitest";

import {
  isValidTurkishNationalId,
  normalizeTurkishNationalId,
} from "@/shared/utils/turkish-national-id";

describe("turkish national id", () => {
  it("accepts a checksum-valid number and strips spaces", () => {
    expect(isValidTurkishNationalId("10000000146")).toBe(true);
    expect(normalizeTurkishNationalId("100 000 001 46")).toBe("10000000146");
  });

  it("rejects the placeholder and short values", () => {
    expect(isValidTurkishNationalId("11111111111")).toBe(false);
    expect(isValidTurkishNationalId("123")).toBe(false);
    expect(normalizeTurkishNationalId("01234567890")).toBe(null);
  });
});
