import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CompareProvider } from '@/context/CompareContext';
import LoadMoreColleges from './LoadMoreColleges';

it('uses each campus cover first, then its logo, then the building fallback', () => {
    const rows = [
        { id: 1, name: 'North', campus_image: '/cover.webp', logo_url: '/logo.webp' },
        { id: 2, name: 'South' },
    ];
    const { container } = render(<CompareProvider><LoadMoreColleges initialColleges={rows} totalCount={2}/></CompareProvider>);
    expect(container.querySelectorAll('.placeholder-logo svg')).toHaveLength(1);
    const cover = screen.getByAltText('North campus');
    expect(cover.getAttribute('src')).toBe('/cover.webp');
    fireEvent.error(cover);
    fireEvent.error(screen.getByAltText('North logo'));
    expect(container.querySelectorAll('.placeholder-logo svg')).toHaveLength(2);
});
