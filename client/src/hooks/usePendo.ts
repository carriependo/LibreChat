import { useEffect } from 'react';
import { useGetUserBalance, useUserTermsQuery, useGetStartupConfig } from '~/data-provider';
import { useAuthContext } from '~/hooks/AuthContext';
import { identifyPendo } from '~/lib/pendo';

/** Matches `useBalanceSummary`, so a mounted balance gauge and this share one reading. */
const BALANCE_STALE_MS = 30_000;

/**
 * Identifies the signed-in user to Pendo and resends when their metadata changes. The balance and
 * terms queries use the same keys and gates as the gauge and the terms modal, so they share data.
 */
export default function usePendo(): void {
  const { user, isAuthenticated } = useAuthContext();
  const { data: config } = useGetStartupConfig();
  const { data: balance } = useGetUserBalance({
    enabled: isAuthenticated && config?.balance?.enabled === true,
    staleTime: BALANCE_STALE_MS,
  });
  const { data: terms } = useUserTermsQuery({
    enabled: isAuthenticated && config?.interface?.termsOfService?.modalAcceptance === true,
  });

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }
    identifyPendo(user, balance, terms);
  }, [isAuthenticated, user, balance, terms]);
}
