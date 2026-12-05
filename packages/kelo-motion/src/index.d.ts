// Type declarations for @kelo/motion (implementation is plain ESM JavaScript).
export type MotionName = 'fade-in' | 'fade-out' | 'pop-in' | 'slide-in-right' | 'slide-in-left' | 'slide-up' | 'rise' | 'shimmer'
  | 'spin' | 'pulse-dot' | 'shimmer-sweep' | 'progress-sweep' | 'text-shimmer' | 'orbit' | 'breathe' | 'halo-pulse' | 'float' | 'wave' | 'equalizer' | 'question-fade';
export interface Motion { readonly keyframes: readonly Keyframe[]; readonly duration: number; readonly easing: string; readonly iterations?: number }
export declare const DURATIONS: Readonly<{ instant: number; fast: number; base: number; slow: number; entrance: number; loop: number }>;
export declare const EASINGS: Readonly<{ out: string; in: string; gentle: string; standard: string }>;
export declare const MOTIONS: Readonly<Record<MotionName, Motion>>;
export declare function motionNames(): MotionName[];
export declare function motionClass(name: MotionName): string;
export declare function prefersReducedMotion(win?: { matchMedia?: (query: string) => { matches: boolean } } | null): boolean;
export declare function playMotion(
  element: Element | null | undefined,
  name: MotionName,
  options?: { duration?: number; delay?: number; easing?: string; iterations?: number; win?: { matchMedia?: (query: string) => { matches: boolean } } | null },
): Animation | null;
export declare const ORIGINS: Readonly<Record<MotionName, string>>;
