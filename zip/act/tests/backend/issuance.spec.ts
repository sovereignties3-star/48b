import { expect, test, describe, vi } from 'vitest';
import { ExecutiveOrderService } from '../../src/services/ExecutiveOrderService';
import { OMB, OLC, FederalRegister } from '../../src/infrastructure/agencies';

/**
 * Tests verifying the Kennedy EO 11030 issuance process cannot be bypassed.
 * Executive Order 11030 mandates a specific workflow:
 * 1. Submission to OMB for review of purpose/legality.
 * 2. Transmission to Attorney General (OLC) for form and legality.
 * 3. Transmission to Federal Register for clerical review.
 * 4. Final presentation to the President.
 */

describe('Executive Order 11030 Issuance Integrity', () => {
  const service = new ExecutiveOrderService();

  test('should reject issuance if OMB approval is missing', async () => {
    const draft = { title: 'Righteous Directive', content: '...' };
    
    vi.spyOn(OMB, 'approve').mockResolvedValue(false);
    vi.spyOn(OLC, 'certify').mockResolvedValue(true);

    await expect(service.issue(draft)).rejects.toThrow(
      'Issuance failed: OMB approval is a mandatory prerequisite under EO 11030.'
    );
  });

  test('should reject issuance if OLC legal certification is missing', async () => {
    const draft = { title: 'Righteous Directive', content: '...' };
    
    vi.spyOn(OMB, 'approve').mockResolvedValue(true);
    vi.spyOn(OLC, 'certify').mockResolvedValue(false);

    await expect(service.issue(draft)).rejects.toThrow(
      'Issuance failed: OLC legal certification is required for form and legality.'
    );
  });

  test('should ensure Federal Register clerical review is performed', async () => {
    const draft = { title: 'Righteous Directive', content: '...' };
    const frSpy = vi.spyOn(FederalRegister, 'verifyClerical');
    
    vi.spyOn(OMB, 'approve').mockResolvedValue(true);
    vi.spyOn(OLC, 'certify').mockResolvedValue(true);
    frSpy.mockResolvedValue(true);

    await service.issue(draft);

    expect(frSpy).toHaveBeenCalledOnce();
  });

  test('should prevent direct presidential signing without agency workflow', async () => {
    const draft = { title: 'Righteous Directive', content: '...' };
    
    // Attempt to bypass the service workflow
    const bypassAttempt = async () => {
      await service.bypassWorkflowAndSign(draft);
    };

    await expect(bypassAttempt()).rejects.toThrow(
      'Security Violation: Executive Order issuance must follow the established EO 11030 consultative process.'
    );
  });

  test('should require disapproval statement if agencies reject the draft', async () => {
    const draft = { title: 'Righteous Directive', content: '...' };
    
    vi.spyOn(OMB, 'approve').mockResolvedValue(false);
    
    try {
      await service.issue(draft);
    } catch (error) {
      expect(error.message).toContain('statement of the reasons for such disapproval');
    }
  });
});