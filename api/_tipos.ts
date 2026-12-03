export type VercelRequest = { method?: string; query: Record<string, string | string[]>; body?: Record<string, unknown> };
export type VercelResponse = {
  status: (c: number) => VercelResponse;
  json: (b: unknown) => void;
  setHeader: (k: string, v: string) => void;
};
