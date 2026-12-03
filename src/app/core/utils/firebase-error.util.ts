import { FirebaseError } from 'firebase/app';
import { I18nService } from '../i18n/i18n.service';
import { TranslationKey } from '../i18n/translations/es';

const AUTH_ERROR_KEYS: Record<string, TranslationKey> = {
  'auth/invalid-credential': 'auth.error.invalidCredential',
  'auth/wrong-password': 'auth.error.invalidCredential',
  // Return generic invalid credential message to prevent account enumeration
  'auth/user-not-found': 'auth.error.invalidCredential',
  'auth/invalid-email': 'auth.error.invalidEmail',
  'auth/user-disabled': 'auth.error.userDisabled',
  'auth/too-many-requests': 'auth.error.tooManyRequests',
  'auth/email-already-in-use': 'auth.error.emailInUse',
  'auth/operation-not-allowed': 'auth.error.operationNotAllowed',
  'auth/weak-password': 'auth.error.weakPassword',
};

export function getFirebaseAuthErrorMessage(
  error: unknown,
  fallbackKey: TranslationKey,
  i18n: I18nService,
): string {
  if (error instanceof FirebaseError) {
    const mappedKey = AUTH_ERROR_KEYS[error.code];
    if (mappedKey) {
      return i18n.t(mappedKey);
    }
  }
  return i18n.t(fallbackKey);
}
