import { describe, expect, it } from "vitest";

import { DEFAULT_MAINTENANCE_MESSAGE } from "@/shared/constants/maintenance";
import {
  normalizeMaintenanceMessage,
  parseMaintenanceSettings,
} from "@/infrastructure/settings/parse-maintenance-settings";

describe("parseMaintenanceSettings", () => {
  it("defaults to disabled with the standard message", () => {
    expect(parseMaintenanceSettings(null)).toEqual({
      enabled: false,
      message: DEFAULT_MAINTENANCE_MESSAGE,
    });
  });

  it("reads enabled flag and custom message", () => {
    expect(
      parseMaintenanceSettings({
        enabled: true,
        message: "  Kısa bakım  ",
      }),
    ).toEqual({
      enabled: true,
      message: "Kısa bakım",
    });
  });
});

describe("normalizeMaintenanceMessage", () => {
  it("falls back to the default copy when empty", () => {
    expect(normalizeMaintenanceMessage("   ")).toBe(DEFAULT_MAINTENANCE_MESSAGE);
  });
});
