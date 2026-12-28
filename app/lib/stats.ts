export const STAT_EVENTS = ["impression", "play", "add_to_cart"] as const;
export type StatEvent = (typeof STAT_EVENTS)[number];

export function isStatEvent(value: string | null | undefined): value is StatEvent {
  return STAT_EVENTS.includes(value as StatEvent);
}

export function utcDateStamp(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function incrementForEvent(event: StatEvent): {
  impressions?: { increment: number };
  plays?: { increment: number };
  addToCartClicks?: { increment: number };
} {
  if (event === "impression") {
    return { impressions: { increment: 1 } };
  }
  if (event === "play") {
    return { plays: { increment: 1 } };
  }
  return { addToCartClicks: { increment: 1 } };
}

export function sanitiseWidgetId(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return /^[a-zA-Z0-9_-]{8,64}$/.test(value) ? value : null;
}
