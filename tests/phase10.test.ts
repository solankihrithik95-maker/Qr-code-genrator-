import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

describe("Phase 10: Security & Google Review Policy Compliance Audit", () => {
  const srcFiles = collectSourceFiles(path.join(ROOT, "src"));

  it("never exposes server-only secrets or admin helpers in client components", () => {
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      const isClient =
        content.startsWith('"use client"') || content.startsWith("'use client'");

      if (isClient) {
        expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
        expect(content).not.toContain("GEMINI_API_KEY");
        expect(content).not.toContain("@/lib/supabase/admin");
        expect(content).not.toContain("@/lib/ai/gemini");
      }

      // Never prefix secret environment variables with NEXT_PUBLIC_
      expect(content).not.toContain("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE");
      expect(content).not.toContain("NEXT_PUBLIC_GEMINI_API_KEY");
    }
  });

  it("contains zero hardcoded secret tokens or API keys in tracked source files", () => {
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/AQ\.[A-Za-z0-9_-]{20,}/);
      expect(content).not.toMatch(/sb_secret_[A-Za-z0-9_-]{10,}/);
      expect(content).not.toMatch(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/);
    }
  });

  it("enforces anti-gating and anti-fabrication compliance in customer components", () => {
    const customerFiles = collectSourceFiles(
      path.join(ROOT, "src/components/customer"),
    );

    for (const file of customerFiles) {
      const content = fs.readFileSync(file, "utf8").toLowerCase();
      expect(content).not.toContain("give 5 stars");
      expect(content).not.toContain("leave a 5-star");
      expect(content).not.toContain("review has been published");
      expect(content).not.toContain("free dessert");
      expect(content).not.toContain("discount for reviewing");
    }
  });
});
