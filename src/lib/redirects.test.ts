import { describe, expect, it } from "vitest";
import { getSafeAuthRedirectPath } from "./redirects";

describe("getSafeAuthRedirectPath", () => {
  it("allows known internal app paths", () => {
    expect(getSafeAuthRedirectPath("/ranking?tab=geral")).toBe(
      "/ranking?tab=geral"
    );
  });

  it("rejects absolute external urls", () => {
    expect(getSafeAuthRedirectPath("https://example.com/phish")).toBe(
      "/palpites"
    );
  });

  it("rejects protocol-relative urls", () => {
    expect(getSafeAuthRedirectPath("//example.com/phish")).toBe("/palpites");
  });

  it("rejects internal paths outside the auth allowlist", () => {
    expect(getSafeAuthRedirectPath("/auth/callback")).toBe("/palpites");
  });
});
