import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VerificationBadge } from './shared';
import { EvidenceFields } from './GuidedForm';

vi.mock('@/lib/studioApi', () => ({
  studioApi: {
    catalogV2: vi.fn().mockResolvedValue({ results: [], count: 0 }),
  },
}));

describe('Optional Evidence and Verification UI', () => {
  it('renders accessible VerificationBadge for all verification states', () => {
    const states = [
      ['UNVERIFIED', 'Unverified'],
      ['PENDING_VERIFICATION', 'Pending verification'],
      ['VERIFIED', 'Verified'],
      ['CONFLICTING', 'Conflicting'],
      ['OUTDATED', 'Outdated'],
    ];
    for (const [status, expected] of states) {
      const { unmount } = render(<VerificationBadge status={status} />);
      expect(screen.getByLabelText(`Verification status: ${expected}`)).toBeTruthy();
      unmount();
    }
  });

  it('renders EvidenceFields collapsed by default with optional informational message', () => {
    const targets = [{ object_key: '11111111-1111-1111-1111-111111111111', kind: 'campus', fields: { display_name: 'Test College' }, claims: {} }];
    render(<EvidenceFields targets={targets} locators={{}} change={() => {}} />);
    expect(screen.getByText('Supporting documents and verification — Optional')).toBeTruthy();
    expect(
      screen.getByText(/Attach supporting references .* Fields without references stay saved as unverified and can be verified later\./i),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Attach supporting documents \(optional\)/i }).getAttribute('aria-expanded')).toBe('false');
  });
});
