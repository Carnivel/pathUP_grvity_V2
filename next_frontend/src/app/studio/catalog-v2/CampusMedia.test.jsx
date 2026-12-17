import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CampusMedia, { readGallery } from './CampusMedia';
import { studioApi } from '@/lib/studioApi';

import { videoId } from '@/components/college/videoId';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/lib/studioApi', () => ({ studioApi: { catalogV2: vi.fn(), uploadAsset: vi.fn() } }));
const url = '/v2-media/cms/assets/2026/12/';
const row = { public_key: 'campus1', latest: 8, fields: { display_name: 'Test', campus_image: url + 'a.webp', youtube_url: 'https://youtu.be/abcdefghijk' } };
const click = name => fireEvent.click(screen.getByRole('button', { name }));
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('uploads photos, previews ordered media, saves only campus fields and edits a reopened draft', async () => {
  studioApi.uploadAsset.mockResolvedValueOnce({ url: url+'b.webp' }).mockResolvedValueOnce({ url: url+'c.webp' });
  studioApi.catalogV2.mockResolvedValueOnce({ id: 99 });
  const view = render(<CampusMedia row={row} canEdit />);
  fireEvent.change(screen.getByLabelText('Add photos'), { target: { files: ['b','c'].map(n => new File(['img'], n+'.png', { type: 'image/png' })) } });
  await screen.findByLabelText('Caption 3');
  change('Caption 3', 'Reading room');
  change('Category 3', 'Library');
  click('Move photo 3 earlier');
  fireEvent.click(screen.getAllByText('Set cover')[0]);
  change('New YouTube link', 'https://www.youtube.com/shorts/12345678901');
  click('Add video');
  change('Video title 2', 'Tour');
  click('Preview gallery');
  expect(screen.getByAltText('Reading room').getAttribute('src')).toBe(url+'c.webp');
  expect(screen.getByText('Tour')).toBeTruthy();
  click('Save media draft');
  await waitFor(() => expect(push).toHaveBeenCalled());
  const { payload } = studioApi.catalogV2.mock.calls[0][1];
  const [record] = payload.targets;
  expect(record).toMatchObject({ action: 'update', base_version_id: 8, object_key: 'campus1' });
  expect(record.fields.campus_image).toBe(url+'c.webp');
  expect(record.fields.campus_gallery.photos[0].category).toBe('Library');
  expect(record.fields.campus_gallery.videos).toHaveLength(2);
  expect(record.fields.display_name).toBeUndefined();
  view.unmount();
  const save = vi.fn();
  render(<CampusMedia canEdit row={{ ...row, fields: { ...row.fields, ...record.fields } }} proposal={{ payload_hash: 'abc' }} onSave={save}/>);
  for (let i=0; i<3; i++) fireEvent.click(screen.getAllByText('Remove')[0]);
  click('Undo');
  click('Remove');
  fireEvent.click(screen.getAllByText('Remove video')[0]);
  click('Remove video');
  click('Save changes');
  expect(save.mock.calls[0][0].payload.targets[0].fields).toEqual({ campus_image: null, youtube_url: null, campus_gallery: { photos: [], videos: [] } });
});

it('separates campuses and rejects non-YouTube links', () => {
  expect(readGallery({})).toEqual({ photos: [], videos: [] });
  expect(videoId('https://youtube.com.other.test/watch?v=abcdefghijk')).toBe('');
  expect(videoId('https://www.youtube.com/watch?v=abcdefghijk&t=3')).toBe('abcdefghijk');
  expect(readGallery(row.fields).photos).toHaveLength(1);
});

