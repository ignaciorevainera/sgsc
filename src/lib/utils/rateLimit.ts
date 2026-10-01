export interface RateLimiterOptions {
  maxAttempts?: number;
  windowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

interface AttemptRecord {
  timestamps: number[];
}

export class MemoryRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly store = new Map<string, AttemptRecord>();

  constructor(options?: RateLimiterOptions) {
    this.maxAttempts = options?.maxAttempts ?? 5;
    this.windowMs = options?.windowMs ?? 60000;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    const record = this.store.get(key) ?? { timestamps: [] };

    const validTimestamps = record.timestamps.filter(
      (ts) => now - ts < this.windowMs
    );

    if (validTimestamps.length >= this.maxAttempts) {
      const oldest = validTimestamps[0];
      const resetMs = Math.max(0, this.windowMs - (now - oldest));
      return {
        allowed: false,
        remaining: 0,
        resetMs,
      };
    }

    validTimestamps.push(now);
    this.store.set(key, { timestamps: validTimestamps });

    return {
      allowed: true,
      remaining: this.maxAttempts - validTimestamps.length,
      resetMs: this.windowMs,
    };
  }

  reset(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0].trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim();
  }

  return "unknown";
}

export const loginRateLimiter = new MemoryRateLimiter({
  maxAttempts: 5,
  windowMs: 60000,
});
