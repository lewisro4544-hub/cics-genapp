export type Values = Record<string, string>;

export class ApiError extends Error {
  constructor(public returnCode: string, message: string, public details: string[]) {
    super(message);
  }
}

export async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(data?.returnCode ?? '90', data?.message ?? 'The request could not be completed',
      data?.details ?? []);
  }
  return data as T;
}
