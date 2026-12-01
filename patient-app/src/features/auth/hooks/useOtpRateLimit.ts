import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError } from '@/lib/api/api-error';
import { getLockdownStatus } from '../api/auth.api';

export type OtpRateLimitState = {
  isLocked: boolean;
  isBlocked: boolean;
  isCooldown: boolean;
  secondsRemaining: number;
  message: string | null;
};

const INITIAL_STATE: OtpRateLimitState = {
  isLocked: false,
  isBlocked: false,
  isCooldown: false,
  secondsRemaining: 0,
  message: null,
};

export function useOtpRateLimit(options?: { checkOnMount?: boolean }) {
  const checkOnMount = options?.checkOnMount ?? true;
  const [state, setState] = useState<OtpRateLimitState>(INITIAL_STATE);

  // Proactively check portal lockdown status on mount
  useEffect(() => {
    if (!checkOnMount) return;
    let active = true;
    getLockdownStatus().then((status) => {
      if (!active) return;
      if (status.isLocked && status.secondsRemaining > 0) {
        setState({
          isLocked: true,
          isBlocked: status.isBlocked,
          isCooldown: status.isCooldown,
          secondsRemaining: status.secondsRemaining,
          message:
            status.message ??
            (status.isBlocked
              ? 'Portal security lockdown active. Please wait before trying again.'
              : 'Cooldown active due to high verification traffic. Please wait.'),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [checkOnMount]);

  // Live 1-second countdown timer
  useEffect(() => {
    if (state.secondsRemaining <= 0) return;
    const timer = setInterval(() => {
      setState((prev) => {
        if (prev.secondsRemaining <= 1) {
          return INITIAL_STATE;
        }
        return {
          ...prev,
          secondsRemaining: prev.secondsRemaining - 1,
        };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [state.secondsRemaining > 0]);

  const applyRateLimitError = useCallback((error: unknown): boolean => {
    if (!(error instanceof ApiRequestError)) return false;
    const isRateLimit =
      error.kind === 'rate_limited' ||
      error.status === 429 ||
      error.errorType === 'OTP_COOLDOWN' ||
      error.errorType === 'OTP_BLOCKED';

    if (!isRateLimit) return false;

    const isBlocked = error.errorType === 'OTP_BLOCKED';
    const seconds =
      typeof error.retryAfterSeconds === 'number' && error.retryAfterSeconds > 0
        ? error.retryAfterSeconds
        : isBlocked
        ? 300
        : 120;

    setState({
      isLocked: true,
      isBlocked,
      isCooldown: !isBlocked,
      secondsRemaining: seconds,
      message: error.message,
    });
    return true;
  }, []);

  const clearRateLimit = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  return {
    ...state,
    applyRateLimitError,
    clearRateLimit,
  };
}
