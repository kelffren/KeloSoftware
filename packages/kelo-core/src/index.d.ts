// Type declarations for @kelo/core (implementation is plain ESM JavaScript).
export type JsonSchema = Record<string, unknown> | boolean;
export type Status = 'experimental' | 'beta' | 'stable' | 'deprecated' | 'disabled';
export type Effects = 'none' | 'local' | 'external';
export interface CapabilityContext {
  signal: AbortSignal;
  traceId: string;
  idempotencyKey?: string;
  log: (message: string, extra?: unknown) => void;
  providers: { call: (params: Record<string, unknown>, opts?: { prefer?: string }) => Promise<any> } | null;
  execute: (ref: string, params?: unknown, ctx?: Partial<ExecuteContext>) => Promise<ExecuteResult>;
}
export interface CapabilityModule { run?: (params: any, ctx: CapabilityContext) => unknown; default?: unknown; release?: () => void }
export interface CapabilityManifest {
  id: string; name: string; description: string; category: string; version: string;
  input: JsonSchema; output: JsonSchema; dependencies: string[]; permissions: string[];
  cost: { tier: 'free' | 'metered' | 'paid'; estimateUsd?: number; unit?: string };
  resources: { timeoutMs: number; memoryMb?: number; network?: boolean };
  status: Status; entry: string; load: () => Promise<CapabilityModule | unknown>;
  providers?: string[]; tests: string[]; compat: { platforms: ('browser' | 'node' | 'worker')[]; core: string };
  effects: Effects; idempotent: boolean; retry?: { attempts: number; backoffMs?: number }; tags?: string[];
}
export interface ErrorInfo { code: string; message: string; retryable: boolean; details?: unknown }
export interface Timings { resolveMs: number; queueMs: number; loadMs: number; runMs: number; totalMs: number }
export type ExecuteResult<T = any> =
  | { ok: true; data: T; traceId: string; capability: string; attempts: number; timings: Timings; replayed?: boolean }
  | { ok: false; error: ErrorInfo; traceId: string; capability: string; attempts: number; timings: Timings; replayed?: boolean };
export interface ExecuteContext { signal?: AbortSignal; permissions?: string[] | '*'; idempotencyKey?: string; traceId?: string; timeoutMs?: number; provider?: string }
export interface IndexEntry { id: string; version: string; name: string; category: string; description: string; tags: string[]; status: Status; permissions: string[]; cost: string; effects: Effects }
export interface SearchQuery { text?: string; category?: string; idPrefix?: string; status?: Status[]; allVersions?: boolean; limit?: number; cursor?: string | null }
export interface SearchPage { items: (IndexEntry & { score: number })[]; total: number; nextCursor: string | null }
export interface Registry {
  register(m: CapabilityManifest): { ok: true; key: string } | { ok: false; error: { code: string; message: string; details?: string[] } };
  registerIndexEntry(entry: Partial<IndexEntry> & { id: string; version: string; name: string; category: string; description: string }, load: (key: string) => Promise<CapabilityManifest>): { ok: boolean };
  unregister(id: string, version: string): boolean;
  resolve(ref: string): { ok: true; id: string; version: string; key: string; entry: IndexEntry } | { ok: false; error: { code: string; message: string } };
  getManifest(key: string): Promise<CapabilityManifest | null>;
  search(q?: SearchQuery): SearchPage;
  versions(id: string): string[];
  has(id: string): boolean;
  categories(): { name: string; count: number }[];
  stats(): { capabilities: number; versions: number; manifestsInMemory: number; lazyManifestsCached: number; indexTokens: number };
  manifests(): IterableIterator<CapabilityManifest>;
}
export interface EngineStats { registered: number; capabilities: number; loaded: number; executing: number; queued: number; concurrency: number; openCircuits: number; loadsTotal: number; executionsTotal: number; idempotencyEntries: number }
export interface Engine { execute<T = any>(ref: string, params?: unknown, ctx?: ExecuteContext): Promise<ExecuteResult<T>>; unload(key: string): boolean; breakerState(key: string): { state: string; failures: number }; recentTraces(limit?: number): unknown[]; stats(): EngineStats }
export interface ProviderAdapter { id: string; priority?: number; available?: () => boolean; run: (params: any, ctx: { signal?: AbortSignal; traceId?: string }) => Promise<any> }
export interface ProviderRouter { register(capabilityId: string, adapter: ProviderAdapter): void; unregister(capabilityId: string, adapterId: string): void; list(capabilityId: string): unknown[]; call(capabilityId: string, params: any, opts?: { signal?: AbortSignal; traceId?: string; prefer?: string }): Promise<any> }
export interface WorkflowStep { id: string; uses: string; with?: unknown; needs?: string[]; continueOnError?: boolean }
export interface Workflow { id?: string; steps: WorkflowStep[] }
export interface ToolDescriptor { ref: string; name: string; description: string; category: string; input: string; inputSchema?: JsonSchema; effects: Effects; cost: string; allowed: boolean; score: number }
export interface Kelo {
  registry: Registry; providers: ProviderRouter; engine: Engine;
  register(...manifests: (CapabilityManifest | CapabilityManifest[])[]): { registered: number; rejected: { id?: string; error: unknown }[] };
  execute<T = any>(ref: string, params?: unknown, ctx?: ExecuteContext): Promise<ExecuteResult<T>>;
  search(q?: SearchQuery): SearchPage;
  discover(goal: string, opts?: { k?: number; category?: string; permissions?: string[] | '*'; includeSchema?: boolean }): Promise<{ goal: string; tools: ToolDescriptor[]; matched: number; approxTokens: number }>;
  toolDefinitions(goal: string, opts?: { k?: number; permissions?: string[] | '*' }): Promise<{ name: string; ref: string; description: string; parameters: JsonSchema }[]>;
  validateWorkflow(wf: Workflow): string[];
  runWorkflow(wf: Workflow, input?: unknown, ctx?: ExecuteContext): Promise<{ ok: boolean; steps: Record<string, { status: string; uses: string; result: ExecuteResult | null }>; aborted?: boolean; error?: ErrorInfo; timings: { totalMs: number } }>;
  stats(): EngineStats;
}
export function createKelo(options?: { concurrency?: number; maxQueue?: number; moduleCacheSize?: number; logger?: (event: unknown) => void; defaultPermissions?: string[]; breaker?: { failureThreshold?: number; cooldownMs?: number } }): Kelo;
export function createRegistry(options?: { manifestCacheSize?: number }): Registry;
export function defineCapability<T extends CapabilityManifest>(m: T): Readonly<T>;
export function validateManifest(m: unknown): string[];
export function toContract(m: CapabilityManifest): { id: string; version: string; status: Status; input: JsonSchema; output: JsonSchema; permissions: string[]; effects: Effects };
export function validateSchema(schema: JsonSchema, value: unknown): { valid: boolean; errors: { path: string; message: string }[] };
export function satisfies(version: string, range: string): boolean;
export function compareVersions(a: string, b: string): number;
export function parseRef(ref: string): { id: string; range: string };
export function validateWorkflow(wf: Workflow, registry?: Registry | null): string[];
export const ERROR_CODES: Readonly<Record<string, string>>;
export const aiGenerate: CapabilityManifest;
export function localTemplateAdapter(opts?: { priority?: number; maxWords?: number }): ProviderAdapter;
export function openAiCompatibleAdapter(opts: { baseUrl: string; model: string; apiKey?: string | null; fetchImpl?: typeof fetch; priority?: number; id?: string }): ProviderAdapter;
