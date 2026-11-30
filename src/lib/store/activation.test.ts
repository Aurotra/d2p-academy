import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/core/domain/store";
import {
  ACTIVATION_CODE_REGEX,
  activateCode,
  curriculumProgressPercent,
  normalizeActivationCode,
  validateActivationCodeFormat,
} from "@/lib/store/activation";

describe("store activation", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
      dispatchEvent: vi.fn(),
    });
  });

  it("normalizes and validates code format", () => {
    expect(normalizeActivationCode("  d2p-demo-stem ")).toBe("D2P-DEMO-STEM");
    expect(ACTIVATION_CODE_REGEX.test("D2P-DEMO-STEM")).toBe(true);
    expect(ACTIVATION_CODE_REGEX.test("ABC-123")).toBe(false);
  });

  it("returns clear errors for invalid format without calling API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const badFormat = validateActivationCodeFormat("NOT-A-CODE");
    expect(badFormat?.ok).toBe(false);
    if (!badFormat || badFormat.ok) return;
    expect(badFormat.error).toMatch(/Geçersiz kod formatı/);

    const viaActivate = await activateCode("NOT-A-CODE");
    expect(viaActivate.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps API success into local cache", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            code: "D2P-DEMO-STEM",
            primarySlug: "d2p-stem-kesif-kiti",
            unlockedSlugs: ["d2p-stem-kesif-kiti"],
            alreadyActivated: false,
            unlockedBundleChildren: false,
            kits: {
              "d2p-stem-kesif-kiti": {
                activatedAt: "2026-01-01T00:00:00.000Z",
                completedSteps: [],
              },
            },
          },
        }),
      }),
    );

    const result = await activateCode("D2P-DEMO-STEM");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.primarySlug).toBe("d2p-stem-kesif-kiti");
  });

  it("computes curriculum progress", () => {
    const product = {
      educationIntegration: {
        curriculumPreview: [{}, {}, {}, {}],
      },
    } as Product;
    expect(curriculumProgressPercent(product, [1, 2])).toBe(50);
  });
});
