import type { TUser, TUserTermsResponse } from 'librechat-data-provider';

/** The user response also carries these, though `TUser` does not declare them. */
type Visitor = TUser & { emailVerified?: boolean; termsAccepted?: boolean };

/** Pages whose `token` parameter is an email verification, password reset or invite token. */
const TOKEN_PAGES = /\/(?:verify|register|reset-password)\/?$/;
/** The provider callback, whose `code` and `state` are an OAuth authorization code and state. */
const CALLBACK_PAGES = /\/events\/connect(?:\/[^/]+)?\/?$/;

/**
 * Query keys that carry credentials. `tempToken` (the pending two-factor sign-in) is distinctive
 * enough to drop everywhere; the generic names are dropped only on the pages that use them, so
 * `/login?code=…` error codes and other ordinary parameters are still recorded.
 */
function credentialKeys(pathname: string): string[] {
  const keys = ['tempToken'];
  if (TOKEN_PAGES.test(pathname)) {
    keys.push('token');
  }
  if (CALLBACK_PAGES.test(pathname)) {
    keys.push('code', 'state');
  }
  return keys;
}

/**
 * Boots the agent once with an anonymous visitor. The router never reads the fragment, which only
 * carries channel link tickets, so it is cleared from every recorded URL.
 */
export function start(): void {
  window.pendo?.initialize({
    visitor: { id: '' },
    location: {
      transforms: [
        { attr: 'hash', action: 'Clear' },
        {
          attr: 'search',
          action: 'ExcludeKeys',
          data: (_search, url) => credentialKeys(String(url?.pathname ?? '')),
        },
      ],
    },
  });
}

function timestamp(value: Date | string | null | undefined): string | undefined {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value ?? undefined;
}

/** Registers the signed-in user, and their tenant as the account in multi-tenant deployments. */
export function identify(user: Visitor, terms?: TUserTermsResponse): void {
  const { tenantId } = user;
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
      termsAccepted: terms?.termsAccepted ?? user.termsAccepted,
      termsAcceptedAt: timestamp(terms?.termsAcceptedAt),
      memories: user.personalization?.memories,
      statefulCodeEnvironment: user.personalization?.statefulCodeEnvironment,
      tenantId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    ...(tenantId ? { account: { id: tenantId, tenantId } } : {}),
  });
}

/** Starts a fresh anonymous visitor so the next sign-in is not tracked as the previous user. */
export function clear(): void {
  window.pendo?.clearSession?.();
}
