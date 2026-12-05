// Event contract between the office.tool.open capability and App (decoupled: no shared mutable state).
export const OPEN_TOOL_EVENT = 'kelo:open-tool';
export type OpenToolDetail = { tool: 'radio' | 'web' | 'remote-browser' | 'tv'; televisionId?: string };
