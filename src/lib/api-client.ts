export async function post<T>(path: string, input: object): Promise<T> {
  const result = await fetch(`/api/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const data = await result.json().catch(() => null);
  if (!result.ok || data === null) throw new Error(data?.error || "This request could not be completed. Try again.");
  return data as T;
}
