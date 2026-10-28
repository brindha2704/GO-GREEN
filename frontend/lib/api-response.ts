
export async function readApiResponse<T = unknown>(
  response: Response
): Promise<T> {
  const text = await response.text();

  let data: unknown;

  try {
    data = text.trim() ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `The API returned invalid JSON (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : `Request failed (HTTP ${response.status}).`;

    throw new Error(message);
  }

  if (data === null) {
    throw new Error("The API returned an empty response.");
  }

  return data as T;
}
