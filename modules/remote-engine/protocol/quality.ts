export type ProfileId = "mvp" | "hd" | "full";

export interface StreamProfile {
  id: ProfileId;
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  label: string;
}

export const PROFILES: Record<ProfileId, StreamProfile> = {
  mvp: { id: "mvp", width: 854, height: 480, fps: 15, bitrate: 800_000, label: "480p · 15" },
  hd: { id: "hd", width: 1280, height: 720, fps: 30, bitrate: 2_500_000, label: "720p · 30" },
  full: { id: "full", width: 1920, height: 1080, fps: 60, bitrate: 6_000_000, label: "1080p · 60" },
};

const ORDER: ProfileId[] = ["mvp", "hd", "full"];

export interface LinkSample {
  rttMs: number;
  loss: number;
}

export function adaptProfile(
  current: ProfileId,
  sample: LinkSample,
  stableSteps: number,
  options?: { allowUpgrade?: boolean },
): { profile: ProfileId; stableSteps: number } {
  const allowUpgrade = options?.allowUpgrade ?? true;
  const bad = sample.loss > 0.04 || sample.rttMs > 220;
  const good = sample.loss < 0.01 && sample.rttMs < 90 && allowUpgrade;
  if (bad) {
    return { profile: ORDER[Math.max(0, ORDER.indexOf(current) - 1)] ?? "mvp", stableSteps: 0 };
  }
  if (good) {
    const nextStable = stableSteps + 1;
    if (nextStable >= 3) {
      return { profile: ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(current) + 1)] ?? current, stableSteps: 0 };
    }
    return { profile: current, stableSteps: nextStable };
  }
  return { profile: current, stableSteps: 0 };
}

export function linkQuality(rttMs: number | null, loss: number | null): "Midiendo" | "Excelente" | "Buena" | "Regular" | "Débil" {
  if (rttMs === null) return "Midiendo";
  const dropped = loss ?? 0;
  if (rttMs < 80 && dropped < 0.01) return "Excelente";
  if (rttMs < 160 && dropped < 0.03) return "Buena";
  if (rttMs < 280) return "Regular";
  return "Débil";
}
