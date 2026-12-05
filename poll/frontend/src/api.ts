export type PollState = 'waiting' | 'open' | 'closed';
export type Option = { id: string; label: string };
export type Ballot = { question: string; state: PollState; options: Option[]; voted_for: string | null };
export type Snapshot = { question: string; state: PollState; options: (Option & { count: number })[]; total: number };

export const pollApi = '/api/poll';

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(pollApi + path, { cache: 'no-store', ...init, signal: controller.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data?.detail === 'string' ? data.detail : 'request_failed');
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}
