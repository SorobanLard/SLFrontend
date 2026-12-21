import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { CourseCardSkeleton } from "./CourseCardSkeleton";

describe("CourseCardSkeleton", () => {
  it("renders an accessible loading status", () => {
    render(<CourseCardSkeleton />);
    expect(
      screen.getByRole("status", { name: "Loading course" }),
    ).toBeInTheDocument();
  });

  it("renders pulsing placeholders and no text content", () => {
    const { container } = render(<CourseCardSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
    expect(container.textContent).toBe("");
  });
});
