"use client";

// Entry point for `@schemavaults/ui/a2ui`: rendering agent-generated UI sent
// over Google's A2UI protocol with SchemaVaults components.
//
// The `@a2ui/*` packages are optional peer dependencies, so only code in this
// folder may import them. Imports go one way: src/a2ui/ may import the rest of
// the package, but nothing outside it may import src/a2ui/ (the main
// `src/index.ts` barrel included). The "A2UI import boundary" block in
// eslint.config.cjs enforces both rules.

export * from "./protocol-version";
export type * from "./protocol-version";
