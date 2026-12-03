export async function postExtract(url: string) {
  const r = await fetch('/api/extract-url', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return r.json();
}

export async function getGeo(recurso: string, params: Record<string, string>) {
  const q = new URLSearchParams(params).toString();
  const r = await fetch(`/api/geo/${recurso}?${q}`);
  return r.json();
}
