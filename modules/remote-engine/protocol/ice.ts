export interface IceServerConfig {
  urls: string[];
  username?: string;
  credential?: string;
}

export interface IceEnv {
  stunUrls?: string;
  turnUrls?: string;
  turnUsername?: string;
  turnCredential?: string;
}

const DEFAULT_STUN = "stun:stun.l.google.com:19302";

function splitUrls(value: string | undefined, fallback?: string): string[] {
  return (value && value.trim() ? value : (fallback ?? ""))
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function buildIceServers(env: IceEnv = {}): IceServerConfig[] {
  const servers: IceServerConfig[] = [{ urls: splitUrls(env.stunUrls, DEFAULT_STUN) }];
  const turnUrls = splitUrls(env.turnUrls);
  if (turnUrls.length > 0 && env.turnUsername && env.turnCredential) {
    servers.push({ urls: turnUrls, username: env.turnUsername, credential: env.turnCredential });
  }
  return servers;
}
