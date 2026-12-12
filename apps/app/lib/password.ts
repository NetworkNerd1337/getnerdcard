import { hash, verify } from "@node-rs/argon2";

const OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  algorithm: 2, // argon2id
};

let dummy: Promise<string> | null = null;

function dummyHash(): Promise<string> {
  dummy ??= hash("not-a-real-nerdcard-password", OPTIONS);
  return dummy;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(password: string, passwordHash: string | null): Promise<boolean> {
  if (!passwordHash) {
    await verify(await dummyHash(), password);
    return false;
  }
  return verify(passwordHash, password);
}
