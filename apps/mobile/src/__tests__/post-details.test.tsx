import { screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import PostDetails from '@/app/(app)/posts/[id]';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

/** Opens `/posts/[id]` for the given post, signed in as Nimal (the mock student). */
async function openPost(id: string) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id });
  await renderWithProviders(<PostDetails />);
  await screen.findByText('Posted Date');
}

/**
 * Details card: someone else's post shows who posted it and their faculty.
 */
describe('Post details', () => {
  beforeEach(() => resetMock());

  it("shows the poster's name and faculty on someone else's found post", async () => {
    await openPost('p-found-2'); // posted by Kasun Senanayake, Science
    expect(screen.getByText('Posted By')).toBeTruthy();
    expect(screen.getByText('Kasun Senanayake')).toBeTruthy();
    // Only the poster's faculty; others don't see the item's faculty row.
    expect(screen.getAllByText('Faculty')).toHaveLength(1);
    expect(screen.getByText('Science Faculty')).toBeTruthy();
  });

  it("shows the poster's name and faculty on someone else's lost post", async () => {
    await openPost('p-lost-1'); // posted by Kasun Senanayake, Science
    expect(screen.getByText('Kasun Senanayake')).toBeTruthy();
    expect(screen.getByText('Science Faculty')).toBeTruthy();
  });

  it('does not show Posted By on my own post', async () => {
    await openPost('p-nimal-wallet');
    expect(screen.queryByText('Posted By')).toBeNull();
    expect(screen.queryByText('Nimal Fernando')).toBeNull();
  });
});
