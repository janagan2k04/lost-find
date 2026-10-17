import { createPostSchema } from '@lostfind/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api';
import { resetMock } from '@/api/mock/testUtils';
import { renderWithProviders } from '@/test/render';
import { PostForm, emptyPostForm, type PostFormValues } from './PostForm';

/** Validation on Post Found Item / Post Lost Item, with the shared schemas. */
describe('PostForm', () => {
  beforeEach(() => resetMock());

  /** A complete found post; photos are already uploaded so no picker is needed. */
  const filled: PostFormValues = {
    ...emptyPostForm,
    title: 'Black Wallet',
    category: 'Wallet',
    faculty: 'Arts',
    itemDate: '2026-09-28',
    locationText: 'Arts canteen, near the cashier',
    description: 'Black wallet with cards inside.',
    contactNumber: '071 234 5678',
    photoUrls: ['https://example.com/wallet.jpg'],
  };

  it('shows a message under every required field of the found form', async () => {
    const onSubmit = jest.fn();
    await renderWithProviders(
      <PostForm type="FOUND" submitLabel="Post Found Item" onSubmit={onSubmit} />,
    );
    await fireEvent.press(screen.getByText('Post Found Item'));

    expect(await screen.findByText('Add at least one photo')).toBeTruthy();
    expect(screen.getByText('Enter a title')).toBeTruthy();
    expect(screen.getByText('Select a category')).toBeTruthy();
    expect(screen.getByText('Select the faculty')).toBeTruthy();
    expect(screen.getByText('Select the date')).toBeTruthy();
    expect(screen.getByText('Enter the location')).toBeTruthy();
    expect(screen.getByText('Enter a description')).toBeTruthy();
    expect(screen.getByText('Enter a 10-digit number starting with 0')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not ask for a photo or a faculty on the lost form', async () => {
    await renderWithProviders(
      <PostForm type="LOST" submitLabel="Post Lost Item" onSubmit={jest.fn()} />,
    );
    await fireEvent.press(screen.getByText('Post Lost Item'));

    expect(await screen.findByText('Enter a title')).toBeTruthy();
    expect(screen.queryByText('Add at least one photo')).toBeNull();
    expect(screen.queryByLabelText('Faculty Found At')).toBeNull();
  });

  it('asks for the typed category when Other is picked', async () => {
    await renderWithProviders(
      <PostForm
        type="LOST"
        submitLabel="Post Lost Item"
        defaultValues={{ ...filled, faculty: undefined, category: 'Other' }}
        onSubmit={jest.fn()}
      />,
    );
    expect(screen.getByLabelText('Other Category')).toBeTruthy();
    await fireEvent.press(screen.getByText('Post Lost Item'));
    expect(await screen.findByText('Enter the category')).toBeTruthy();
  });

  it('limits the description to the length drawn for each form', async () => {
    await renderWithProviders(
      <PostForm
        type="LOST"
        submitLabel="Post Lost Item"
        defaultValues={{ ...filled, description: 'Lost it' }}
        onSubmit={jest.fn()}
      />,
    );
    expect(screen.getByText('7/300')).toBeTruthy();
  });

  it('sends a body the API schema accepts, without the Other fields', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(
      <PostForm
        type="FOUND"
        submitLabel="Post Found Item"
        defaultValues={filled}
        onSubmit={onSubmit}
      />,
    );
    await fireEvent.press(screen.getByText('Post Found Item'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const body = onSubmit.mock.calls[0][0];
    expect(body).toMatchObject({ type: 'FOUND', faculty: 'Arts', photoUrls: filled.photoUrls });
    expect(body.categoryOther).toBeUndefined();
    expect(body.facultyOther).toBeUndefined();
    expect(createPostSchema.safeParse(body).success).toBe(true);
  });

  it('uploads photos picked on the phone and sends their URLs', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const local = 'file:///data/cache/photo-1.jpg';
    await renderWithProviders(
      <PostForm
        type="FOUND"
        submitLabel="Post Found Item"
        defaultValues={{ ...filled, photoUrls: [local] }}
        onSubmit={onSubmit}
      />,
    );
    await fireEvent.press(screen.getByText('Post Found Item'));
    // The mock upload returns the local uri as the URL.
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].photoUrls).toEqual([local]);
  });

  it('shows a server error that has no matching field above the button', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'You can only change your own posts.'));
    await renderWithProviders(
      <PostForm
        type="FOUND"
        submitLabel="Save Changes"
        defaultValues={filled}
        onSubmit={onSubmit}
      />,
    );
    await fireEvent.press(screen.getByText('Save Changes'));
    expect(await screen.findByText('You can only change your own posts.')).toBeTruthy();
  });

  it('puts per-field server errors under their fields', async () => {
    const onSubmit = jest.fn().mockRejectedValue(
      new ApiError(400, 'VALIDATION', 'Please check the highlighted fields.', {
        contactNumber: 'This number looks wrong',
      }),
    );
    await renderWithProviders(
      <PostForm
        type="FOUND"
        submitLabel="Save Changes"
        defaultValues={filled}
        onSubmit={onSubmit}
      />,
    );
    await fireEvent.press(screen.getByText('Save Changes'));
    expect(await screen.findByText('This number looks wrong')).toBeTruthy();
    expect(screen.queryByText('Please check the highlighted fields.')).toBeNull();
  });
});
