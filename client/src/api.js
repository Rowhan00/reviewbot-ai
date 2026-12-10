
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("rb_token");
  const headers = {};

  const isForm = body instanceof FormData;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body && !isForm) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body
        ? isForm
          ? body
          : JSON.stringify(body)
        : undefined,
    });
  } catch {
    throw new Error("Cannot connect to the backend. Is the server running?");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong.");
    error.status = response.status;
    throw error;
  }

  return data;
}
