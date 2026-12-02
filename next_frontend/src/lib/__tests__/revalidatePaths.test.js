import { describe, expect, it } from "vitest";
import { validatePublicRevalidatePath } from "../revalidatePaths";

describe("validatePublicRevalidatePath", () => {
  it("allows verified Django static & single-segment dynamic public paths", () => {
    expect(validatePublicRevalidatePath("/")).toBe("/");
    expect(validatePublicRevalidatePath("/colleges")).toBe("/colleges");
    expect(validatePublicRevalidatePath("/colleges/rv-college-of-engineering/")).toBe("/colleges/rv-college-of-engineering");
    expect(validatePublicRevalidatePath("/courses")).toBe("/courses");
    expect(validatePublicRevalidatePath("/courses/101")).toBe("/courses/101");
    expect(validatePublicRevalidatePath("/courses/b-tech-computer-science")).toBe("/courses/b-tech-computer-science");
    expect(validatePublicRevalidatePath("/guides")).toBe("/guides");
    expect(validatePublicRevalidatePath("/guides/top-scholarships")).toBe("/guides/top-scholarships");
    expect(validatePublicRevalidatePath("/explore/top-cs-colleges/")).toBe("/explore/top-cs-colleges");
    expect(validatePublicRevalidatePath("/compare")).toBe("/compare");
    expect(validatePublicRevalidatePath("/fee-atlas")).toBe("/fee-atlas");
    expect(validatePublicRevalidatePath("/predictor")).toBe("/predictor");
    expect(validatePublicRevalidatePath("/sitemap.xml")).toBe("/sitemap.xml");
  });

  it("rejects private paths, preview routes, segment spoofing, query strings, and traversal", () => {
    expect(validatePublicRevalidatePath("/studio")).toBeNull();
    expect(validatePublicRevalidatePath("/studio/seo")).toBeNull();
    expect(validatePublicRevalidatePath("/api/cms/outbox")).toBeNull();
    expect(validatePublicRevalidatePath("/guides/preview")).toBeNull();
    expect(validatePublicRevalidatePath("/guides/preview/token123")).toBeNull();
    expect(validatePublicRevalidatePath("/preview/abc")).toBeNull();
    expect(validatePublicRevalidatePath("/colleges-evil")).toBeNull();
    expect(validatePublicRevalidatePath("/compare/extra")).toBeNull();
    expect(validatePublicRevalidatePath("/explore/foo/bar")).toBeNull();
    expect(validatePublicRevalidatePath("/explore/../studio")).toBeNull();
    expect(validatePublicRevalidatePath("/explore/foo?x=1")).toBeNull();
    expect(validatePublicRevalidatePath("explore/foo")).toBeNull();
  });
});
