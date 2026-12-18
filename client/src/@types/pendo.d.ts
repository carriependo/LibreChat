/** The Novus by Pendo agent, stubbed by the install snippet in `client/index.html`. */
type PendoMetadata = Record<string, string | number | boolean | undefined>;

interface PendoTransform {
  attr: 'search' | 'hash' | 'pathname' | 'hostname' | 'href' | 'protocol';
  action: 'AllowOnlyKeys' | 'ExcludeKeys' | 'AddTo' | 'Replace' | 'Clear' | 'ForceSecure';
  data?: string | string[] | ((value: string, url: URL) => string | string[]);
}

interface PendoOptions {
  visitor: PendoMetadata & { id: string };
  account?: PendoMetadata & { id: string };
  location?: { transforms: PendoTransform[] };
}

interface Pendo {
  initialize: (options: PendoOptions) => void;
  identify: (options: PendoOptions) => void;
  /** Not stubbed by the snippet: undefined until the agent script has loaded. */
  clearSession?: () => void;
}

/** Undefined where the snippet never ran, such as in tests. */
// eslint-disable-next-line no-var -- only `var` declares a property of `window` and `globalThis`
declare var pendo: Pendo | undefined;
