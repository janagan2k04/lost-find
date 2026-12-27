import type { PostDetail } from '@lostfind/shared';
import { request } from './request';
import { httpClient } from './index';

jest.mock('./request', () => ({ request: jest.fn() }));

const mockUpload = jest.fn();
jest.mock('expo-file-system', () => ({
  File: jest.fn((uri: string) => ({
    upload: (url: string, options: object) => mockUpload(uri, url, options),
  })),
}));

const requestMock = jest.mocked(request);

beforeEach(() => {
  requestMock.mockReset();
  mockUpload.mockReset();
});

describe('posts', () => {
  it('sends the list query and checks the response against the shared schema', async () => {
    await httpClient.posts.list({ type: 'FOUND', mine: true });
    expect(requestMock).toHaveBeenCalledWith('GET', '/posts', {
      query: { type: 'FOUND', mine: true },
      schema: expect.anything(),
    });
  });

  it('sends every filter', async () => {
    const query = {
      type: 'FOUND' as const,
      category: ['Wallet' as const, 'Phone' as const],
      faculty: ['UCSC' as const],
      status: ['ACTIVE' as const],
      from: '2026-09-01',
      to: '2026-09-30',
      cursor: 'abc',
    };
    await httpClient.posts.list(query);
    expect(requestMock.mock.calls[0]![2]).toMatchObject({ query });
  });

  it('reveals a contact number through its own route', async () => {
    await httpClient.posts.revealContact('p-1');
    expect(requestMock).toHaveBeenCalledWith('POST', '/posts/p-1/reveal-contact', {
      schema: expect.anything(),
    });
  });

  it('changes the status through its own route', async () => {
    requestMock.mockResolvedValue({ status: 'RETURNED' } as PostDetail);
    await httpClient.posts.setStatus('p-1', 'RETURNED');
    expect(requestMock).toHaveBeenCalledWith('PATCH', '/posts/p-1/status', {
      body: { status: 'RETURNED' },
      schema: expect.anything(),
    });
  });

  it('escapes ids, which can come from a link', async () => {
    await httpClient.posts.remove('../me');
    expect(requestMock).toHaveBeenCalledWith('DELETE', '/posts/..%2Fme');
  });
});

describe('uploadPhoto', () => {
  const upload = () => httpClient.uploads.uploadPhoto('file:///photo.jpg');

  beforeEach(() => {
    requestMock.mockResolvedValue({ uploadUrl: 'https://blob.test/put' });
  });

  it('sends the file to the link from the API and returns its public address', async () => {
    mockUpload.mockResolvedValue({ status: 200, body: '{"url":"https://blob.test/a.jpg"}' });
    await expect(upload()).resolves.toEqual({ url: 'https://blob.test/a.jpg' });
    expect(mockUpload).toHaveBeenCalledWith(
      'file:///photo.jpg',
      'https://blob.test/put',
      expect.objectContaining({ httpMethod: 'PUT', headers: { 'Content-Type': 'image/jpeg' } }),
    );
  });

  it.each([
    [403, '{"error":{"code":"forbidden"}}'],
    [200, 'not json'],
  ])('fails when storage answers %s %s', async (status, body) => {
    mockUpload.mockResolvedValue({ status, body });
    await expect(upload()).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('reports NETWORK when the upload cannot be sent', async () => {
    mockUpload.mockRejectedValue(new Error('Unable to resolve host'));
    await expect(upload()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
