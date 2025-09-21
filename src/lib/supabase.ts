import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;

export type EdgeFunctionBody =
  | Record<string, unknown>
  | FormData
  | Blob
  | ArrayBuffer
  | string
  | null
  | undefined;

export type InvokeEdgeFunctionOptions = {
  body?: EdgeFunctionBody;
  headers?: Record<string, string>;
  responseType?: "json" | "text" | "arrayBuffer" | "blob";
  signal?: AbortSignal;
};

export type InvokeEdgeFunctionResponse<T> = {
  data: T | null;
  error: unknown;
  status: number;
  statusText: string;
};

export async function invokeEdgeFunction<T = unknown>(
  functionName: string,
  options: InvokeEdgeFunctionOptions = {},
): Promise<InvokeEdgeFunctionResponse<T>> {
  const { body, headers = {}, responseType = "json", signal } = options;

  if (!supabaseUrl) {
    throw new Error("Missing VITE_SUPABASE_URL env");
  }
  if (!supabaseKey) {
    throw new Error("Missing VITE_SUPABASE_ANON_KEY env");
  }

  const url = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/${functionName}`;

  // Prepare auth headers (prefer user session token if available)
  const { data: sessionResult } = await supabase.auth.getSession();
  const accessToken = sessionResult?.session?.access_token;

  const authHeaders: Record<string, string> = {
    apikey: supabaseKey,
    Authorization: `Bearer ${accessToken ?? supabaseKey}`,
  };

  const requestHeaders: Record<string, string> = {
    ...authHeaders,
    ...headers,
  };

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;
  const isBinaryBody =
    (typeof Blob !== "undefined" && body instanceof Blob) ||
    body instanceof ArrayBuffer;

  if (!isFormData && !isBinaryBody) {
    // Only set JSON content-type for non-FormData and non-binary bodies
    requestHeaders["Content-Type"] =
      requestHeaders["Content-Type"] ?? "application/json";
  }

  const requestInit: RequestInit = {
    method: "POST",
    headers: requestHeaders,
    signal,
  };

  if (body !== undefined && body !== null) {
    if (isFormData || isBinaryBody || typeof body === "string") {
      requestInit.body = body as BodyInit;
    } else {
      requestInit.body = JSON.stringify(body);
    }
  }

  const response = await fetch(url, requestInit);

  const { status, statusText } = response;

  // Parse response per requested type
  let parsed: unknown = null;
  try {
    if (responseType === "text") {
      parsed = await response.text();
    } else if (responseType === "arrayBuffer") {
      parsed = await response.arrayBuffer();
    } else if (responseType === "blob") {
      parsed = await response.blob();
    } else {
      // default json
      // Empty body could throw on .json(); guard it
      const text = await response.text();
      parsed = text ? JSON.parse(text) : null;
    }
  } catch (_e) {
    // If parsing fails, keep parsed as null
    parsed = null;
  }

  if (!response.ok) {
    // Mirror supabase style: resolve with error object in the payload
    const errorPayload = parsed ?? { message: statusText, status };
    return { data: null, error: errorPayload, status, statusText };
  }

  return { data: parsed as T, error: null, status, statusText };
}
