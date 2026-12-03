/// <reference types="bun-types" />
import { describe, expect, test } from "bun:test";

import { cn } from "@/lib/utils";
import { statCardVariantIds, statCardVariants } from "./stat-card";

// `StatCard` passes its variant classes through `cn()`, and tailwind-merge
// keeps only the last class of each group it recognises. Every variant has to
// come out of that merge still painting the opaque card surface: a card left
// with nothing but a translucent tint lets the page behind it show through
// (e.g. a `ThemedPageContainer` in a deployment's brand colours).
describe("statCardVariants", () => {
  test.each([...statCardVariantIds])(
    "the %s variant keeps the opaque card surface through cn()",
    (variant) => {
      const classes: string[] = cn(statCardVariants({ variant })).split(" ");
      expect(classes).toContain("bg-card");
    },
  );
});
