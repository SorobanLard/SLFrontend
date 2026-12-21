import { AxiosError } from 'axios';

export type VerificationErrorKind = 'not-found' | 'network';

export interface VerificationFailure {
  kind: VerificationErrorKind;
  message: string;
  /** True when retrying the verification request may succeed. */
  retryable: boolean;
}

const NOT_FOUND_STATUSES = new Set([404, 410]);

/**
 * Classifies a failed certificate verification request so the UI can tell a
 * genuinely missing certificate apart from a transient network/blockchain
 * failure that is worth retrying.
 */
export function classifyVerificationError(error: unknown): VerificationFailure {
  if (error instanceof AxiosError) {
    const status = error.response?.status;

    if (status !== undefined && NOT_FOUND_STATUSES.has(status)) {
      return {
        kind: 'not-found',
        message: 'This certificate ID does not exist or has been revoked.',
        retryable: false,
      };
    }

    if (status === undefined) {
      return {
        kind: 'network',
        message: 'Could not reach the verification service. Check your connection and try again.',
        retryable: true,
      };
    }

    if (status >= 500 || status === 429) {
      return {
        kind: 'network',
        message: 'The verification service is temporarily unavailable. Please try again.',
        retryable: true,
      };
    }

    return {
      kind: 'not-found',
      message: 'This certificate ID does not exist or has been revoked.',
      retryable: false,
    };
  }

  return {
    kind: 'network',
    message: 'Could not reach the verification service. Check your connection and try again.',
    retryable: true,
  };
}
