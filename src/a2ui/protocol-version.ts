import type { ProtocolVersion } from "@a2ui/web_core";

/**
 * The A2UI protocol version that `@schemavaults/ui/a2ui` renders. Only v1.0,
 * the current stable spec, is supported: earlier versions use different
 * message envelopes and catalog IDs.
 */
export const A2UI_PROTOCOL_VERSION = "1.0" as const satisfies ProtocolVersion;
