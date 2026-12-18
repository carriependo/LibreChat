import type { TBalanceResponse, TUserTermsResponse, TUser } from 'librechat-data-provider';

/** `/api/user` sends these too, though `TUser` does not declare them. */
type User = TUser & { emailVerified?: boolean; termsAccepted?: boolean };

/** The pending two-factor sign-in token rides on `/login/2fa?tempToken=`. */
const keys = ['tempToken'];
/** Email links put a single-use `token` on these pages only, so `token` elsewhere is kept. */
const tokenPage = /(?:^|\/)(?:verify|reset-password)\/?$/;

/**
 * Applied to every URL Pendo records, never to the address bar. The app routes on the path, so
 * the fragment names no page, but it does carry the channel link ticket (`/channels/link#...`).
 * A transform that throws makes Pendo record the raw URL, so the callback must not throw.
 */
const transforms: PendoTransform[] = [
  { attr: 'hash', action: 'Clear' },
  {
    attr: 'search',
    action: 'ExcludeKeys',
    data: (_search, url) => (tokenPage.test(url?.pathname ?? '') ? [...keys, 'token'] : keys),
  },
];

/** Boots Pendo once per page as an anonymous visitor; it resumes a known visitor from storage. */
export function initializePendo(): void {
  window.pendo?.initialize({ visitor: { id: '' }, location: { transforms } });
}

/** Sends the signed-in user's metadata; `account` is sent only when the user has a tenant. */
export function identifyPendo(
  user: User,
  balance?: TBalanceResponse,
  terms?: TUserTermsResponse,
): void {
  const tenant = user.tenantId;
  const acceptedAt = terms?.termsAcceptedAt;
  window.pendo?.identify({
    visitor: {
      id: user.id,
      email: user.email,
      full_name: user.name,
      username: user.username,
      role: user.role,
      provider: user.provider,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      termsAccepted: user.termsAccepted ?? terms?.termsAccepted,
      termsAcceptedAt:
        acceptedAt instanceof Date ? acceptedAt.toISOString() : (acceptedAt ?? undefined),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      tenantId: tenant,
      memoriesEnabled: user.personalization?.memories,
      statefulCodeEnvironment: user.personalization?.statefulCodeEnvironment,
      tokenCredits: balance?.tokenCredits,
      autoRefillEnabled: balance?.autoRefillEnabled,
    },
    ...(tenant ? { account: { id: tenant, tenantId: tenant } } : {}),
  });
}

/** Starts a fresh anonymous visitor, so the next user is not recorded as the one signing out. */
export function clearPendo(): void {
  window.pendo?.clearSession?.();
}
