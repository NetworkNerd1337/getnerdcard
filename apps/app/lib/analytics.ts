import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

export async function recordEvent(input: {
  userId: string;
  type: "view" | "save" | "tap";
  target?: string | null;
  visitor?: string | null;
}): Promise<void> {
  const pool = (await getPool());
  if (input.type === "view" && input.visitor) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM analytics_events
       WHERE user_id = ? AND event_type = 'view' AND visitor_hash = ?
         AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 DAY
       LIMIT 1`,
      [input.userId, input.visitor],
    );
    if (rows.length) return;
  }
  await pool.query(
    `INSERT INTO analytics_events (user_id, event_type, target, visitor_hash, created_at)
     VALUES (?, ?, ?, ?, UTC_TIMESTAMP(3))`,
    [input.userId, input.type, input.target ?? null, input.visitor ?? null],
  );
}

export async function statsFor(userId: string): Promise<{
  views: number;
  saves: number;
  taps: number;
  week: { views: number; saves: number; taps: number };
  recent: { type: string; target: string | null; createdAt: string }[];
}> {
  const pool = (await getPool());
  const [all] = await pool.query<RowDataPacket[]>(
    "SELECT event_type, COUNT(*) AS n FROM analytics_events WHERE user_id = ? GROUP BY event_type",
    [userId],
  );
  const [week] = await pool.query<RowDataPacket[]>(
    `SELECT event_type, COUNT(*) AS n FROM analytics_events
     WHERE user_id = ? AND created_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY
     GROUP BY event_type`,
    [userId],
  );
  const [recent] = await pool.query<RowDataPacket[]>(
    `SELECT event_type, target, created_at FROM analytics_events
     WHERE user_id = ? ORDER BY created_at DESC LIMIT 8`,
    [userId],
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
    })),
  };
}
