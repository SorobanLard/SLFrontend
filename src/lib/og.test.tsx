import { describe, it, expect, vi, beforeEach } from "vitest";

const { imageResponse, getCourseForMetadata } = vi.hoisted(() => ({
  imageResponse: vi.fn(),
  getCourseForMetadata: vi.fn(),
}));

vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(element: unknown, options: unknown) {
      imageResponse(element, options);
    }
  },
}));
vi.mock("./api/server", () => ({ getCourseForMetadata }));

import {
  OG_SIZE,
  renderCourseOgImage,
  renderOgImage,
  renderSiteOgImage,
} from "./og";

const lastText = () => JSON.stringify(imageResponse.mock.calls.at(-1)?.[0]);

describe("og", () => {
  beforeEach(() => {
    imageResponse.mockClear();
    getCourseForMetadata.mockReset();
  });

  it("renderOgImage renders title/subtitle at OG size", () => {
    renderOgImage({ eyebrow: "Course", title: "Baking", subtitle: "Sweet" });
    expect(imageResponse.mock.calls[0][1]).toEqual(OG_SIZE);
    expect(lastText()).toContain("Baking");
    expect(lastText()).toContain("Sweet");
  });

  it("renderOgImage omits optional eyebrow and subtitle", () => {
    renderOgImage({ title: "Only title" });
    expect(lastText()).not.toContain("Course");
  });

  it("renderSiteOgImage renders the site card", () => {
    renderSiteOgImage();
    expect(lastText()).toContain("Learn practical skills that pay");
  });

  it("renderCourseOgImage falls back when the course is missing", async () => {
    getCourseForMetadata.mockResolvedValue(null);
    await renderCourseOgImage("x");
    expect(lastText()).toContain("Learn practical skills that pay");
  });

  it("renderCourseOgImage builds subtitle and truncates long titles", async () => {
    getCourseForMetadata.mockResolvedValue({
      title: "word ".repeat(30).trim(),
      category: "Tailoring",
      instructor: { name: " Ada " },
      totalLessons: 1,
      level: "beginner",
    });
    await renderCourseOgImage("1");
    expect(lastText()).toContain("By Ada · 1 lesson · Beginner");
    expect(lastText()).toContain("Tailoring");
    expect(lastText()).toContain("…");
  });
});
