import type { TUser } from 'librechat-data-provider';
import { clear, identify, start } from './pendo';

const user: TUser = {
  id: '665f1c2ab3e4d5f6a7b8c9d0',
  username: 'sample',
  email: 'sample@example.com',
  name: 'Sample User',
  avatar: '',
  role: 'USER',
  provider: 'local',
  twoFactorEnabled: false,
  personalization: { memories: true },
  createdAt: '2024-01-15T09:30:00.000Z',
  updatedAt: '2024-06-10T14:20:00.000Z',
};

const agent = () => ({
  initialize: jest.fn(),
  identify: jest.fn(),
  clearSession: jest.fn(),
});

/** The `search` transform's key list for a recorded address. */
function excludedKeys(initialize: jest.Mock, href: string): string[] {
  const [{ location }] = initialize.mock.calls[0];
  const transform = location.transforms.find(({ attr }: PendoTransform) => attr === 'search');
  const url = new URL(href);
  return transform.data(url.search, url);
}

describe('pendo', () => {
  afterEach(() => {
    window.pendo = undefined;
  });

  it('does nothing where the snippet never ran', () => {
    expect(() => {
      start();
      identify(user);
      clear();
    }).not.toThrow();
  });

  it('initializes an anonymous visitor and clears the fragment', () => {
    const pendo = agent();
    window.pendo = pendo;
    start();
    expect(pendo.initialize).toHaveBeenCalledTimes(1);
    const [options] = pendo.initialize.mock.calls[0];
    expect(options.visitor).toEqual({ id: '' });
    expect(options.location.transforms).toContainEqual({ attr: 'hash', action: 'Clear' });
  });

  it('drops credential parameters only on the pages that carry them', () => {
    const pendo = agent();
    window.pendo = pendo;
    start();
    const keys = (href: string) => excludedKeys(pendo.initialize, href);
    expect(keys('https://chat.example/verify?token=t&email=e')).toEqual(['tempToken', 'token']);
    expect(keys('https://chat.example/base/reset-password?token=t')).toContain('token');
    expect(keys('https://chat.example/register?token=t')).toContain('token');
    expect(keys('https://chat.example/events/connect/github?code=c&state=s')).toEqual(
      expect.arrayContaining(['code', 'state']),
    );
    expect(keys('https://chat.example/login?error=auth_failed&code=x')).toEqual(['tempToken']);
    expect(keys('https://chat.example/c/new?token=t')).toEqual(['tempToken']);
  });

  it('identifies the visitor, and the tenant as the account when there is one', () => {
    const pendo = agent();
    window.pendo = pendo;
    identify(user);
    expect(pendo.identify).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ account: expect.anything() }),
    );

    identify(
      { ...user, tenantId: 'tenant_abc123', emailVerified: true },
      { termsAccepted: true, termsAcceptedAt: '2024-05-01T12:00:00.000Z' },
    );
    const [{ visitor, account }] = pendo.identify.mock.calls[1];
    expect(visitor).toMatchObject({
      id: user.id,
      email: user.email,
      full_name: user.name,
      emailVerified: true,
      termsAccepted: true,
      termsAcceptedAt: '2024-05-01T12:00:00.000Z',
      memories: true,
      tenantId: 'tenant_abc123',
    });
    expect(account).toEqual({ id: 'tenant_abc123', tenantId: 'tenant_abc123' });
  });

  it('clears the session once the agent has loaded', () => {
    const pendo = agent();
    window.pendo = pendo;
    clear();
    expect(pendo.clearSession).toHaveBeenCalledTimes(1);
  });
});
