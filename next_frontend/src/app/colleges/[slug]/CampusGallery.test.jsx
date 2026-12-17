import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CompareProvider } from '@/context/CompareContext';
import CollegeDetailClient from './CollegeDetailClient';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

it('displays the campus cover, gallery videos and categorized photos for the selected college', () => {
  const college = {
    name: 'Sample college', slug: 'sample-college', courses: [], facilities: [],
    campus_image: '/v2-media/cms/assets/2026/12/a.webp',
    images: [
      { image: '/v2-media/cms/assets/2026/12/a.webp', is_primary: true, caption: 'Front gate', category: 'Campus' },
      { image: '/v2-media/cms/assets/2026/12/b.webp', caption: 'Reading room', category: 'Library' },
    ],
    videos: [{ title: 'Virtual tour', video_url: 'https://youtu.be/abcdefghijk' }],
  };
  render(<CompareProvider><CollegeDetailClient college={college}/></CompareProvider>);
  expect(screen.getAllByAltText('Sample college campus')[0].getAttribute('src')).toBe(college.campus_image);
  fireEvent.click(screen.getByRole('button', { name: 'Gallery' }));
  expect(screen.getByAltText('Front gate')).toBeTruthy();
  expect(screen.getByAltText('Reading room')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Play video: Virtual tour'));
  expect(screen.getByTitle('Virtual tour').getAttribute('src')).toContain('/embed/abcdefghijk');
  fireEvent.click(screen.getByRole('button', { name: 'Campus Life' }));
  expect(screen.getByRole('heading', { name: 'Library' })).toBeTruthy();
  expect(screen.getByAltText('Reading room')).toBeTruthy();
});
