"use client";

import { assessPassword } from "@/lib/password-policy";

export function StrengthMeter({ password, username, email }: { password: string; username?: string; email?: string }) {
  const result = assessPassword(password, { username, email });
  const width = `${(result.score / 4) * 100}%`;
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="h-1.5 overflow-hidden rounded-full bg-nc-bg-3">
        <div className="h-full bg-nc-cyan" style={{ width }} />
      </div>
      <p className="text-xs text-nc-muted">{password ? result.reasons[0] || "Looks strong enough." : "At least 12 characters. Avoid common passwords."}</p>
    </div>
  );
}
