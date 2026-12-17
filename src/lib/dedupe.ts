import type { DreamEntry } from "@/types/dream";

export function normalizeDreamContent(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fnv1aHex(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function hashNormalizedText(text: string): string {
  const normalized = normalizeDreamContent(text);
  if (!normalized) return "";
  return `${fnv1aHex(normalized, 0x811c9dc5)}${fnv1aHex(
    normalized.split("").reverse().join(""),
    0x9e3779b9
  )}`;
}

export function buildTextIdempotencyKey(text: string): string {
  const hash = hashNormalizedText(text);
  return hash ? `text:${hash}` : `text:${Date.now()}`;
}

export function buildContentFingerprint(text: string): string {
  const normalized = normalizeDreamContent(text);
  if (normalized.length < 4) return "";
  return `fp:${hashNormalizedText(normalized)}`;
}

export function upsertDreamEntry(
  existing: DreamEntry[],
  incoming: DreamEntry
): { entries: DreamEntry[]; saved: DreamEntry; wasDuplicate: boolean } {
  const incomingKey = incoming.idempotencyKey?.trim() || "";
  const incomingFp =
    incoming.contentFingerprint ||
    buildContentFingerprint(incoming.transcript || "");

  const matchIndex = existing.findIndex((item) => {
    if (incomingKey && item.idempotencyKey && item.idempotencyKey === incomingKey) {
      return true;
    }
    if (incomingFp) {
      const itemFp =
        item.contentFingerprint ||
        buildContentFingerprint(item.transcript || "");
      if (itemFp && itemFp === incomingFp) {
        return true;
      }
    }
    return false;
  });

  if (matchIndex !== -1) {
    const matched = existing[matchIndex];
    const merged: DreamEntry = {
      ...matched,
      idempotencyKey: matched.idempotencyKey || incomingKey || undefined,
      contentFingerprint: matched.contentFingerprint || incomingFp || undefined,
    };
    const next = existing.map((item, idx) =>
      idx === matchIndex ? merged : item
    );
    return { entries: next, saved: merged, wasDuplicate: true };
  }

  const normalizedIncoming: DreamEntry = {
    ...incoming,
    idempotencyKey: incomingKey || undefined,
    contentFingerprint: incomingFp || undefined,
  };

  return {
    entries: [normalizedIncoming, ...existing],
    saved: normalizedIncoming,
    wasDuplicate: false,
  };
}
