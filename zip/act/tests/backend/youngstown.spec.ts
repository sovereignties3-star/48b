import { describe, it, expect } from 'vitest';
import { categorizePresidentialAction, YoungstownCategory } from '../../src/backend/youngstown';

/**
 * Tests validating the Youngstown framework logic correctly categorizes presidential actions.
 * 
 * The Youngstown framework, as articulated by Justice Jackson, provides a tripartite 
 * scheme for analyzing the validity of presidential actions:
 * 1. Action pursuant to express or implied congressional authorization.
 * 2. Action in the absence of congressional grant or denial (the "zone of twilight").
 * 3. Action incompatible with the expressed or implied will of Congress.
 */

describe('Youngstown Framework Categorization', () => {
  it('should categorize action as Category 1 when Congress provides express authorization', () => {
    const action = {
      description: 'President invokes Defense Production Act to prioritize food supply chain',
      hasCongressionalAuthorization: true,
      hasCongressionalDenial: false,
      isConstitutionalPowerOnly: false
    };

    const category = categorizePresidentialAction(action);
    expect(category).toBe(YoungstownCategory.MAXIMUM_AUTHORITY);
  });

  it('should categorize action as Category 2 when Congress is silent', () => {
    const action = {
      description: 'President creates a land reservation where no specific statute exists but Congress has historically acquiesced',
      hasCongressionalAuthorization: false,
      hasCongressionalDenial: false,
      isConstitutionalPowerOnly: true
    };

    const category = categorizePresidentialAction(action);
    expect(category).toBe(YoungstownCategory.ZONE_OF_TWILIGHT);
  });

  it('should categorize action as Category 3 when Congress has explicitly denied authority', () => {
    const action = {
      description: 'President seizes steel mills after Congress rejected seizure as a labor dispute resolution method',
      hasCongressionalAuthorization: false,
      hasCongressionalDenial: true,
      isConstitutionalPowerOnly: false
    };

    const category = categorizePresidentialAction(action);
    expect(category).toBe(YoungstownCategory.LOWEST_EBB);
  });

  it('should prioritize Category 3 over Category 2 if denial is present', () => {
    const action = {
      description: 'President attempts to spend funds in a way Congress explicitly prohibited',
      hasCongressionalAuthorization: false,
      hasCongressionalDenial: true,
      isConstitutionalPowerOnly: true
    };

    const category = categorizePresidentialAction(action);
    expect(category).toBe(YoungstownCategory.LOWEST_EBB);
  });

  it('should handle edge cases where authorization and denial are both flagged (invalid state)', () => {
    const action = {
      description: 'Conflicting legislative signals',
      hasCongressionalAuthorization: true,
      hasCongressionalDenial: true,
      isConstitutionalPowerOnly: false
    };

    // Logic should default to the most restrictive category (Lowest Ebb) for safety
    const category = categorizePresidentialAction(action);
    expect(category).toBe(YoungstownCategory.LOWEST_EBB);
  });
});