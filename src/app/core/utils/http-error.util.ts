import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  message?: string | string[];
}

export function getHttpErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as ApiErrorBody | null;
    if (body?.message) {
      return Array.isArray(body.message)
        ? body.message.join('. ')
        : body.message;
    }
    if (error.message) {
      return error.message;
    }
  } else if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}

