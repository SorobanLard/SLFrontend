import { describe, it, expect } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { createQueryClient, queryClient } from "./query-client";

describe("createQueryClient", () => {
  it("returns a QueryClient with the expected query defaults", () => {
    const { queries } = createQueryClient().getDefaultOptions();
    expect(queries?.staleTime).toBe(5 * 60 * 1000);
    expect(queries?.gcTime).toBe(10 * 60 * 1000);
    expect(queries?.retry).toBe(1);
  });

  it("retries mutations once", () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(1);
  });

  it("uses exponential backoff capped at 30s", () => {
    const retryDelay = createQueryClient().getDefaultOptions().queries
      ?.retryDelay as (n: number) => number;
    expect(retryDelay(0)).toBe(1000);
    expect(retryDelay(3)).toBe(8000);
    expect(retryDelay(10)).toBe(30000);
  });

  it("creates a new instance on each call, separate from the shared one", () => {
    expect(createQueryClient()).not.toBe(createQueryClient());
    expect(queryClient).toBeInstanceOf(QueryClient);
  });
});
