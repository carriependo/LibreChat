import type { TUser } from 'librechat-data-provider';

type PendoValue = string | number | boolean | string[] | undefined;

interface PendoTransform {
  attr: 'search' | 'hash' | 'pathname' | 'hostname' | 'href' | 'protocol';
  action: 'AllowOnlyKeys' | 'ExcludeKeys' | 'AddTo' | 'Replace' | 'Clear' | 'ForceSecure';
  data?: string | string[] | ((value: string, url: URL) => string | string[]);
}

interface PendoOptions {
  visitor: { id: string; [key: string]: PendoValue };
  account?: { id: string; [key: string]: PendoValue };
  location?: { transforms: PendoTransform[] };
}

/** The Pendo agent's browser API. The install snippet in `index.html` defines it before the app
 * loads and queues calls until the agent script arrives. */
interface Pendo {
  initialize: (options: PendoOptions) => void;
  identify: (options: PendoOptions) => void;
  /** Not stubbed by the snippet, so it is absent until the agent script loads. */
  clearSession?: () => void;
}

declare global {
  interface Window {
    /** Defined by the install snippet in `index.html`; absent when the snippet is removed. */
    pendo?: Pendo;
  }
}

/** `/api/user` sends `emailVerified` and `termsAccepted` beyond `TUser`; the enrollment and
 * terms dates are read when present. */
type Profile = TUser & {
  emailVerified?: boolean;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  twoFactorEnrolledAt?: string;
};

/** Pages whose links carry a single-use token, user id and email in the query. */
const LINK_PAGES = /\/(?:reset-password|verify)\/?$/;

/**
 * Query keys the agent must not record. `tempToken` is the 2FA sign-in token on `/login/2fa`;
 * the generic names are removed only on the email link pages so other pages keep them.
 * A transform that throws makes the agent record the untouched URL, so this never throws.
 */
function excluded(_search: string, url: URL): string[] {
  const path = typeof url?.pathname === 'string' ? url.pathname : '';
  return LINK_PAGES.test(path) ? ['tempToken', 'token', 'userId', 'email'] : ['tempToken'];
}

/**
 * Boots the agent once, before the app renders, with an anonymous visitor it can resolve from its
 * own storage. The app routes on the path, so the fragment (a channel link ticket) is cleared.
 */
export function startPendo(): void {
  window.pendo?.initialize({
    visitor: { id: '' },
    location: {
      transforms: [
        { attr: 'search', action: 'ExcludeKeys', data: excluded },
        { attr: 'hash', action: 'Clear' },
      ],
    },
  });
}

/** Registers the signed-in user; the tenant is the account in multi-tenant deployments. */
export function identifyVisitor(user: Profile): void {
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
      twoFactorEnrolledAt: user.twoFactorEnrolledAt,
      termsAccepted: user.termsAccepted,
      termsAcceptedAt: user.termsAcceptedAt,
      memories: user.personalization?.memories,
      statefulCodeEnvironment: user.personalization?.statefulCodeEnvironment,
      plugins: user.plugins,
      tenantId: user.tenantId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    ...(user.tenantId ? { account: { id: user.tenantId, tenantId: user.tenantId } } : {}),
  });
}

/** Starts a fresh anonymous visitor so the next sign-in is not tracked as the departing user. */
export function clearVisitor(): void {
  window.pendo?.clearSession?.();
}
