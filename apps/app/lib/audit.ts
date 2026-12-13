import { getDb } from "@/lib/db";
import { auditEvents } from "@/lib/schema";
import { sql } from "drizzle-orm";

export async function audit(input: {
  action: string;
  userId?: string | null;
  actorId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  await (await getDb()).insert(auditEvents).values({
    userId: input.userId ?? null,
    actorId: input.actorId ?? null,
    action: input.action,
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
    metadataJson: input.metadata ?? null,
    createdAt: sql`UTC_TIMESTAMP(3)`,
  });
}
