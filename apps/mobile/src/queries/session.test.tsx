import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { mockControls } from '@/api/mock';
import { resetMock } from '@/api/mock/testUtils';
import { useSession } from './session';

/** The gate on `/` and the (app) layout: who may see which screens. */
describe('useSession', () => {
  beforeEach(() => resetMock());

  async function sessionStatus() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useSession(), { wrapper });
    // useMe retries a failed request once (about a second later), so allow a few seconds.
    await waitFor(() => expect(result.current.status).not.toBe('loading'), { timeout: 5000 });
    return result.current;
  }

  it('is signed out without a token', async () => {
    mockControls.set({ signedIn: false });
    expect((await sessionStatus()).status).toBe('signedOut');
  });

  it('is ready for an approved account, with the role from GET /me', async () => {
    mockControls.set({ role: 'SUPER_ADMIN' });
    const session = await sessionStatus();
    expect(session.status).toBe('ready');
    if (session.status === 'ready') expect(session.me.role).toBe('SUPER_ADMIN');
  });

  it.each(['PENDING_APPROVAL', 'REJECTED', 'NOT_REGISTERED'] as const)(
    'is blocked with %s',
    async (accountState) => {
      mockControls.set({ accountState });
      const session = await sessionStatus();
      expect(session).toMatchObject({ status: 'blocked', code: accountState });
    },
  );

  it('reports a network error so the screen can offer a retry', async () => {
    mockControls.set({ offline: true });
    const session = await sessionStatus();
    expect(session.status).toBe('error');
  });
});
