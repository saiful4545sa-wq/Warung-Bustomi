const OWNER_PW_HASH_KEY = 'bustomi_store_v1_owner_pw_hash';
export const DEFAULT_OWNER_PASSWORD = 'bustomi123';

export async function hashPassword(plain: string): Promise<string> {
  const input = `bustomi-salt-v1::${plain}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic lightweight fallback if subtle crypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export function hasCustomOwnerPassword(): boolean {
  try {
    return !!localStorage.getItem(OWNER_PW_HASH_KEY);
  } catch {
    return false;
  }
}

export async function verifyOwnerPassword(candidate: string): Promise<boolean> {
  const candidateHash = await hashPassword(candidate);
  try {
    const storedHash = localStorage.getItem(OWNER_PW_HASH_KEY);
    if (!storedHash) {
      const defaultHash = await hashPassword(DEFAULT_OWNER_PASSWORD);
      return candidateHash === defaultHash;
    }
    return candidateHash === storedHash;
  } catch {
    const defaultHash = await hashPassword(DEFAULT_OWNER_PASSWORD);
    return candidateHash === defaultHash;
  }
}

export async function saveOwnerPassword(newPlain: string): Promise<void> {
  const nextHash = await hashPassword(newPlain);
  try {
    localStorage.setItem(OWNER_PW_HASH_KEY, nextHash);
  } catch {
    // ignore quota errors
  }
}
