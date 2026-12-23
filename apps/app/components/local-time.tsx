"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

function format(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone,
  }).format(date);
}

/** A database time ("2026-12-23 16:24:47.259", always UTC) in the reader's own time zone. */
export function LocalTime({ value }: { value: string }) {
  const iso = `${value.replace(" ", "T")}Z`;
  const text = useSyncExternalStore(never, () => format(iso), () => format(iso, "UTC"));
  return <time dateTime={iso}>{text}</time>;
}
