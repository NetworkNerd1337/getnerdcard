export type ActionState = {
  error?: string;
  ok?: string;
  unverified?: boolean;
  codes?: string[];
  totp?: { secret: string; qr: string };
};
