import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";
import { logDbError } from "@/lib/db-error";
import type { PublicCard } from "@/lib/profile";

type AnalyticsEvent = {
  userId: string;
  cardId?: string | null;
  type: "view" | "save" | "tap";
  target?: string | null;
  visitor?: string | null;
};

/** The tap to count, or null when the card shows no such link. Anyone can post to the tracking route. */
export function tapTarget(card: Pick<PublicCard, "email" | "phones">, kind: unknown): string | null {
  if (kind === "email") return card.email ? kind : null;
  if (typeof kind !== "string" || !kind.startsWith("phone:")) return null;
  return card.phones.some((phone) => `phone:${phone.number}` === kind) ? kind : null;
}

/** Counting is best effort. A failed write must not take down the card someone is trying to open. */
export async function recordEvent(input: AnalyticsEvent): Promise<void> {
  try {
    await writeEvent(input);
  } catch (error) {
    logDbError("analytics", error);
  }
}

async function writeEvent(input: AnalyticsEvent): Promise<void> {
  const pool = (await getPool());
  if (input.type === "view" && input.visitor) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM analytics_events
       WHERE user_id = ? AND event_type = 'view' AND visitor_hash = ?
         AND ((card_id = ?) OR (card_id IS NULL AND ? IS NULL))
         AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 DAY
       LIMIT 1`,
      [input.userId, input.visitor, input.cardId ?? null, input.cardId ?? null],
    );
    if (rows.length) return;
  }
  await pool.query(
    `INSERT INTO analytics_events (user_id, card_id, event_type, target, visitor_hash, created_at)
     VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
    [input.userId, input.cardId ?? null, input.type, input.target ?? null, input.visitor ?? null],
  );
}

export async function statsFor(userId: string, cardId?: string): Promise<{
  views: number;
  saves: number;
  taps: number;
  week: { views: number; saves: number; taps: number };
  recent: { type: string; target: string | null; createdAt: string; cardId: string | null }[];
}> {
  const pool = (await getPool());
  const cardClause = cardId ? " AND card_id = ?" : "";
  const params = cardId ? [userId, cardId] : [userId];
  const [all] = await pool.query<RowDataPacket[]>(
    `SELECT event_type, COUNT(*) AS n FROM analytics_events WHERE user_id = ?${cardClause} GROUP BY event_type`,
    params,
  );
  const [week] = await pool.query<RowDataPacket[]>(
    `SELECT event_type, COUNT(*) AS n FROM analytics_events
     WHERE user_id = ?${cardClause} AND created_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY
     GROUP BY event_type`,
    params,
  );
  const [recent] = await pool.query<RowDataPacket[]>(
    `SELECT event_type, target, created_at, card_id FROM analytics_events
     WHERE user_id = ?${cardClause} ORDER BY created_at DESC LIMIT 8`,
    params,
  );
  const pick = (rows: RowDataPacket[], type: string) => Number(rows.find((row) => row.event_type === type)?.n ?? 0);
  return {
    views: pick(all, "view"),
    saves: pick(all, "save"),
    taps: pick(all, "tap"),
    week: { views: pick(week, "view"), saves: pick(week, "save"), taps: pick(week, "tap") },
    recent: recent.map((row) => ({
      type: String(row.event_type),
      target: row.target ? String(row.target) : null,
      createdAt: String(row.created_at),
      cardId: row.card_id ? String(row.card_id) : null,
    })),
  };
}
