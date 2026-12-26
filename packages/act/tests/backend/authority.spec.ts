import { ExecutiveOrder } from '../src/models/ExecutiveOrder';
import {
  hasArticleIIAuthority,
  hasCongressionalDelegationAuthority,
} from '../src/validators/authority';

describe('Authority Validators', () => {
  describe('hasArticleIIAuthority', () => {
    it('should return true if the executive order explicitly cites Article II of the Constitution', () => {
      const order: ExecutiveOrder = {
        id: 'eo-1',
        title: 'Executive Order on National Security',
        text: 'This order is issued pursuant to Article II of the Constitution and the laws of the United States.',
        issuanceDate: '2023-01-01',
        publicationDate: '2023-01-02',
        federalRegisterUrl: 'http://example.com/fr/eo-1',
        authority: 'Article II of the Constitution',
      };
      expect(hasArticleIIAuthority(order)).toBe(true);
    });

    it('should return true if the executive order implicitly relies on Article II (e.g., Commander in Chief)', () => {
      const order: ExecutiveOrder = {
        id: 'eo-2',
        title: 'Executive Order on Military Operations',
        text: 'As Commander in Chief of the Armed Forces, I hereby direct...',
        issuanceDate: '2023-02-01',
        publicationDate: '2023-02-02',
        federalRegisterUrl: 'http://example.com/fr/eo-2',
        authority: 'Commander in Chief powers',
      };
      expect(hasArticleIIAuthority(order)).toBe(true);
    });

    it('should return false if the executive order does not mention Article II or related powers', () => {
      const order: ExecutiveOrder = {
        id: 'eo-3',
        title: 'Executive Order on Agency Streamlining',
        text: 'This order directs federal agencies to evaluate their customer service delivery.',
        issuanceDate: '2023-03-01',
        publicationDate: '2023-03-02',
        federalRegisterUrl: 'http://example.com/fr/eo-3',
        authority: 'Statutory authority from Congress',
      };
      expect(hasArticleIIAuthority(order)).toBe(false);
    });

    it('should return false if the authority is solely based on congressional delegation', () => {
      const order: ExecutiveOrder = {
        id: 'eo-4',
        title: 'Executive Order on Defense Production Act',
        text: 'Pursuant to the Defense Production Act of 1950, as amended...',
        issuanceDate: '2023-04-01',
        publicationDate: '2023-04-02',
        federalRegisterUrl: 'http://example.com/fr/eo-4',
        authority: 'Defense Production Act of 1950',
      };
      expect(hasArticleIIAuthority(order)).toBe(false);
    });

    it('should handle cases where authority is a mix of Article II and statutory', () => {
      const order: ExecutiveOrder = {
        id: 'eo-5',
        title: 'Executive Order on Foreign Affairs',
        text: 'In accordance with Article II of the Constitution and the International Emergency Economic Powers Act (IEEPA)...',
        issuanceDate: '2023-05-01',
        publicationDate: '2023-05-02',
        federalRegisterUrl: 'http://example.com/fr/eo-5',
        authority: 'Article II of the Constitution and IEEPA',
      };
      expect(hasArticleIIAuthority(order)).toBe(true);
    });
  });

  describe('hasCongressionalDelegationAuthority', () => {
    it('should return true if the executive order explicitly cites a statute', () => {
      const order: ExecutiveOrder = {
        id: 'eo-6',
        title: 'Executive Order on Trade Policy',
        text: 'This order is issued pursuant to the Trade Act of 1974, as amended.',
        issuanceDate: '2023-06-01',
        publicationDate: '2023-06-02',
        federalRegisterUrl: 'http://example.com/fr/eo-6',
        authority: 'Trade Act of 1974',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(true);
    });

    it('should return true if the executive order cites a specific section of a statute', () => {
      const order: ExecutiveOrder = {
        id: 'eo-7',
        title: 'Executive Order on Immigration',
        text: 'Pursuant to section 212(f) of the Immigration and Nationality Act of 1952 (8 U.S.C. 1182(f))...',
        issuanceDate: '2023-07-01',
        publicationDate: '2023-07-02',
        federalRegisterUrl: 'http://example.com/fr/eo-7',
        authority: '8 U.S.C. § 1182(f)',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(true);
    });

    it('should return true if the executive order cites a general act of Congress', () => {
      const order: ExecutiveOrder = {
        id: 'eo-8',
        title: 'Executive Order on National Emergencies',
        text: 'In accordance with the National Emergencies Act.',
        issuanceDate: '2023-08-01',
        publicationDate: '2023-08-02',
        federalRegisterUrl: 'http://example.com/fr/eo-8',
        authority: 'National Emergencies Act',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(true);
    });

    it('should return false if the executive order does not mention any statutes or congressional acts', () => {
      const order: ExecutiveOrder = {
        id: 'eo-9',
        title: 'Executive Order on Presidential Directives',
        text: 'This order is issued under the inherent executive power of the President.',
        issuanceDate: '2023-09-01',
        publicationDate: '2023-09-02',
        federalRegisterUrl: 'http://example.com/fr/eo-9',
        authority: 'Inherent executive power',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(false);
    });

    it('should return false if the authority is solely based on Article II', () => {
      const order: ExecutiveOrder = {
        id: 'eo-10',
        title: 'Executive Order on Foreign Relations',
        text: 'As part of the executive power vested in me by the Constitution...',
        issuanceDate: '2023-10-01',
        publicationDate: '2023-10-02',
        federalRegisterUrl: 'http://example.com/fr/eo-10',
        authority: 'Article II of the Constitution',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(false);
    });

    it('should handle cases where authority is a mix of Article II and statutory', () => {
      const order: ExecutiveOrder = {
        id: 'eo-11',
        title: 'Executive Order on Economic Sanctions',
        text: 'Pursuant to the International Emergency Economic Powers Act (IEEPA) and Article II of the Constitution...',
        issuanceDate: '2023-11-01',
        publicationDate: '2023-11-02',
        federalRegisterUrl: 'http://example.com/fr/eo-11',
        authority: 'IEEPA and Article II of the Constitution',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(true);
    });

    it('should return true even if the statute is not explicitly named but implied by context (e.g., Defense Production Act)', () => {
      const order: ExecutiveOrder = {
        id: 'eo-12',
        title: 'Executive Order on National Defense',
        text: 'The President is hereby authorized to require prioritization of contracts relating to the national defense.',
        issuanceDate: '2023-12-01',
        publicationDate: '2023-12-02',
        federalRegisterUrl: 'http://example.com/fr/eo-12',
        authority: 'Defense Production Act',
      };
      expect(hasCongressionalDelegationAuthority(order)).toBe(true);
    });
  });
});