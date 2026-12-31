import axios, { isAxiosError } from "axios";

export type ApiResponse<TData = unknown> = {
  success: boolean;
  message: string;
  data?: TData;
  meta?: Record<string, unknown>;
};

export const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export const api = {
  get: async <TData>(url: string, config?: Parameters<typeof axiosInstance.get>[1]) => {
    const response = await axiosInstance.get<ApiResponse<TData>>(url, config);
    return response.data;
  },

  post: async <TData, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: Parameters<typeof axiosInstance.post>[2]
  ) => {
    const response = await axiosInstance.post<ApiResponse<TData>>(url, body, config);
    return response.data;
  },

  put: async <TData, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: Parameters<typeof axiosInstance.put>[2]
  ) => {
    const response = await axiosInstance.put<ApiResponse<TData>>(url, body, config);
    return response.data;
  },

  patch: async <TData, TBody = unknown>(
    url: string,
    body?: TBody,
    config?: Parameters<typeof axiosInstance.patch>[2]
  ) => {
    const response = await axiosInstance.patch<ApiResponse<TData>>(url, body, config);
    return response.data;
  },

  delete: async <TData>(url: string, config?: Parameters<typeof axiosInstance.delete>[1]) => {
    const response = await axiosInstance.delete<ApiResponse<TData>>(url, config);
    return response.data;
  },
};

type ApiErrorBody = ApiResponse & {
  errors?: Record<string, string[] | string> | null;
};

// For a validation failure (424) the backend's `message` is just "Validation failed.",
// so prefer the first field error, which is the specific (Georgian) reason.
export function getApiErrorMessage(error: unknown) {
  if (!isAxiosError<ApiErrorBody>(error)) {
    return undefined;
  }

  const body = error.response?.data;
  const firstFieldError = body?.errors ? Object.values(body.errors)[0] : undefined;
  const fieldMessage = Array.isArray(firstFieldError) ? firstFieldError[0] : firstFieldError;

  return fieldMessage || body?.message;
}

// For calls that can fail outside the envelope (500, 429) or with an English 401: only the API's own
// Georgian messages (envelope errors and 424) are shown, anything else gets `fallback`.
export function getEnvelopeErrorMessage(error: unknown, fallback: string) {
  if (!isAxiosError<{ success?: boolean }>(error)) return fallback

  const status = error.response?.status
  if (status === 429) return "ძალიან ბევრი მოთხოვნაა. სცადეთ ერთ წუთში."
  if (status === 401) return fallback

  const own = status === 424 || error.response?.data?.success === false
  return (own && getApiErrorMessage(error)) || fallback
}

// Field → first message from a 424 validation response, for react-hook-form's setError.
export function getApiFieldErrors(error: unknown): Record<string, string> {
  if (!isAxiosError<ApiErrorBody>(error) || !error.response?.data?.errors) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(error.response.data.errors).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? messages[0] : messages,
    ])
  );
}

export default axiosInstance;
