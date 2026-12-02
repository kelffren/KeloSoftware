type Media = { paused: boolean; muted: boolean; pause(): void; play(): Promise<void> | void; getAttribute(name: string): string | null };
export function createPicturePause(): {
  readonly suspended: boolean;
  suspend(node: Media | null): void;
  guard(node: Media | null): boolean;
  wantResume(): void;
  release(node: Media | null): boolean;
  reset(): void;
};
