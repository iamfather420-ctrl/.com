/**
 * Presence performance diagnostics. Measurements, not claims.
 */

export interface LatencySample {
  label: string;
  durationMs: number;
}

export class PresenceDiagnostics {
  private samples: LatencySample[] = [];
  private frameTimes: number[] = [];

  public time<T>(label: string, fn: () => T): T {
    const start = nowMs();
    const result = fn();
    this.samples.push({ label, durationMs: nowMs() - start });
    return result;
  }

  public record(label: string, durationMs: number): void {
    this.samples.push({ label, durationMs });
  }

  public recordFrame(timestampMs: number): void {
    this.frameTimes.push(timestampMs);
    if (this.frameTimes.length > 240) this.frameTimes.shift();
  }

  public averageMs(label?: string): number {
    const rows = label ? this.samples.filter((s) => s.label === label) : this.samples;
    if (!rows.length) return 0;
    return rows.reduce((sum, row) => sum + row.durationMs, 0) / rows.length;
  }

  public maxMs(label?: string): number {
    const rows = label ? this.samples.filter((s) => s.label === label) : this.samples;
    return rows.reduce((max, row) => Math.max(max, row.durationMs), 0);
  }

  public fps(): number {
    if (this.frameTimes.length < 2) return 0;
    const elapsed = this.frameTimes[this.frameTimes.length - 1] - this.frameTimes[0];
    if (elapsed <= 0) return 0;
    return ((this.frameTimes.length - 1) * 1000) / elapsed;
  }

  public report(): {
    samples: number;
    averageStateMs: number;
    maxStateMs: number;
    fps: number;
  } {
    return {
      samples: this.samples.length,
      averageStateMs: this.averageMs('state'),
      maxStateMs: this.maxMs('state'),
      fps: this.fps(),
    };
  }
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}
