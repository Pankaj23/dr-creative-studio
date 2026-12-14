export class SimulationApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/sim/' + path, { credentials: 'same-origin', cache: 'no-store', ...init });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new SimulationApiError(503, 'Local simulator is off. Stop the static preview, then run npm.cmd run sim from the repository.');
  const body = await response.json();
  if (!response.ok) throw new SimulationApiError(response.status, body.message ?? 'Simulation command failed.');
  return body as T;
}
export async function command<T>(kind: string, input: unknown, csrf: string, key: string): Promise<T> {
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Simulation-CSRF': csrf, 'Idempotency-Key': key }, body: JSON.stringify({ kind, input }) };
  try { return await api<T>('commands', init); }
  catch (error) { if (error instanceof SimulationApiError) throw error; return api<T>('commands', init); } // Same payload/key after an unknown network response.
}
