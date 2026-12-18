/** The Pendo agent the install snippet in `client/index.html` puts on `window`. */
type PendoValue = string | number | boolean | undefined;

interface PendoTransform {
  attr: 'search' | 'hash' | 'pathname' | 'hostname' | 'href' | 'protocol';
  action: 'AllowOnlyKeys' | 'ExcludeKeys' | 'AddTo' | 'Replace' | 'Clear' | 'ForceSecure';
  data?: (value: string, url?: URL) => string | string[];
}

interface PendoOptions {
  visitor: Record<string, PendoValue>;
  account?: Record<string, PendoValue>;
  location?: { transforms: PendoTransform[] };
}

interface Pendo {
  initialize(options: PendoOptions): void;
  identify(options: PendoOptions): void;
  /** Not stubbed by the snippet, so it exists only once the agent has loaded. */
  clearSession?(): void;
}

// eslint-disable-next-line no-var
declare var pendo: Pendo | undefined;
