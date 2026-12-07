import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';

type ErrorSeverity = 'silent' | 'alert';

/**
 * 서버가 오류 응답 본문에 담아 보낸 메시지(`{ message }`).
 * axios 오류가 아니거나 응답·메시지가 없으면 undefined.
 */
export function getApiErrorMessage(e: unknown): string | undefined {
  if (!isAxiosError<{ message?: string }>(e)) return undefined;
  return e.response?.data?.message;
}

export function handleApiError(e: unknown, message: string, severity: ErrorSeverity = 'silent') {
  console.error(message, e);
  if (severity === 'alert') {
    toast.error(message);
  }
}
