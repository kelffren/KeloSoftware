import { PROFILES, type ProfileId, type StreamProfile } from "../protocol/quality.ts";

export interface FrameDescription {
  width: number;
  height: number;
  fps: number;
  backend: "sim" | "browser" | "windows-gdi";
  seq: number;
}

export interface CaptureBackend {
  readonly id: FrameDescription["backend"];
  start(profile: ProfileId): FrameDescription;
  setProfile(profile: ProfileId): FrameDescription;
  stop(): void;
}

export function createSimCapture(): CaptureBackend {
  let profile: StreamProfile = PROFILES.mvp;
  let seq = 0;
  let running = false;
  return {
    id: "sim",
    start(next) {
      running = true;
      profile = PROFILES[next];
      seq += 1;
      return { width: profile.width, height: profile.height, fps: profile.fps, backend: "sim", seq };
    },
    setProfile(next) {
      if (!running) throw new Error("capture-stopped");
      profile = PROFILES[next];
      seq += 1;
      return { width: profile.width, height: profile.height, fps: profile.fps, backend: "sim", seq };
    },
    stop() {
      running = false;
    },
  };
}
