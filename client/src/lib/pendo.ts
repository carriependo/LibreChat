import type { TUser } from 'librechat-data-provider';

interface PendoTransform {
  attr: 'search' | 'hash' | 'pathname' | 'hostname' | 'href' | 'protocol';
  action: 'AllowOnlyKeys' | 'ExcludeKeys' | 'AddTo' | 'Replace' | 'Clear' | 'ForceSecure';
  data?: (value: string, url?: { pathname?: string }) => string | string[];
}

interface PendoMetadata {
  id: string;
  [key: string]: string | number | boolean | undefined;
}

interface PendoOptions {
  visitor: PendoMetadata;
  account?: PendoMetadata;
}

interface Pendo {
  initialize: (options: PendoOptions & { location?: { transforms: PendoTransform[] } }) => void;
  identify: (options: PendoOptions) => void;
  /** Not stubbed by the install snippet: it exists only once the agent script has loaded. */
  clearSession?: () => void;
}

declare global {
  /** The Pendo agent, stubbed by the install snippet in `client/index.html`. */
  var pendo: Pendo | undefined;
}

/** Fields the user response carries beyond `TUser`. The enrollment and terms dates stay empty
 * until that response includes them. */
type Profile = TUser & {
  emailVerified?: boolean;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  twoFactorEnrolledAt?: string;
};

/** Query keys that carry credentials, by the route that receives them. Names such as `token`
 * and `code` are generic, so each list applies only on its own route; a base path may precede it. */
const secrets: [RegExp, string[]][] = [
  [/\/login\/2fa\/?$/, ['tempToken']],
  [/\/register\/?$/, ['token']],
  [/\/reset-password\/?$/, ['token', 'userId']],
  [/\/verify\/?$/, ['token', 'email', 'userId']],
  [/\/events\/connect(?:\/[^/]+)?\/?$/, ['code', 'state', 'installation_id']],
];

/** Keeps credentials out of the URLs the agent records. A transform runs on every recorded URL
 * and must never throw, or the agent records the untransformed address. */
export const transforms: PendoTransform[] = [
  {
    attr: 'search',
    action: 'ExcludeKeys',
    data: (_search: string, url?: { pathname?: string }): string[] => {
      const path = String(url?.pathname ?? '');
      return secrets.find(([route]) => route.test(path))?.[1] ?? [];
    },
  },
  /* The router uses browser history, so the fragment never names a page; the channel link
   * page receives its ticket there. */
  { attr: 'hash', action: 'Clear' },
];

/** Registers the signed-in user, and their tenant as the account when the deployment has one. */
export function identify(user: Profile): void {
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
      memoriesEnabled: user.personalization?.memories,
      statefulCodeEnvironment: user.personalization?.statefulCodeEnvironment,
      tenantId: user.tenantId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    ...(user.tenantId ? { account: { id: user.tenantId, tenantId: user.tenantId } } : {}),
  });
}

/** Starts a fresh anonymous visitor, so the next person is not tracked as the one leaving. */
export function clear(): void {
  window.pendo?.clearSession?.();
}
