/** Why someone reports a card. The keys go into the audit log. */
export const REPORT_REASONS = {
  impersonation: "It pretends to be me or someone else",
  spam: "Spam, a scam, or phishing",
  private: "It shows my private information",
  harmful: "Illegal, hateful, or harmful content",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export function isReportReason(value: string): value is ReportReason {
  return Object.hasOwn(REPORT_REASONS, value);
}
