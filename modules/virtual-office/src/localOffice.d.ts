export function createLocalOffice(room?: string): {
  receive(payload: Record<string, unknown>): void;
  subscribe(listener: (message: any) => void): () => void;
  close(): void;
};
