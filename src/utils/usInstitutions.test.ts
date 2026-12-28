import test from 'node:test';
import assert from 'node:assert/strict';
import {
  US_INSTITUTIONS,
  getUsInstitutionsSummary,
  findInstitutionById,
  findInstitutionsByRoutingNumber,
  filterUsInstitutions,
} from '../data/usInstitutions';

test('US institutions catalog integrity and uniqueness', () => {
  assert.equal(US_INSTITUTIONS.length, 302);
  const summary = getUsInstitutionsSummary();
  assert.equal(summary.total, 302);
  assert.equal(summary.uniqueInstitutionIds, 302);
  assert.equal(summary.oauthEnabled, 98);
  assert.equal(summary.credentialBased, 204);
  assert.equal(summary.withDtcNumbers, 23);
  assert.equal(summary.totalRoutingNumbers, 2672);

  for (const inst of US_INSTITUTIONS) {
    assert.ok(inst.country_codes.includes('US'), `${inst.institution_id} must include US`);
    assert.ok(inst.institution_id.startsWith('ins_'), `${inst.institution_id} format`);
    assert.ok(inst.name.length > 0, `${inst.institution_id} name required`);
    assert.equal(typeof inst.oauth, 'boolean');
    assert.ok(Array.isArray(inst.products));
    assert.ok(Array.isArray(inst.routing_numbers));
  }
});

test('keeps distinct institution_ids that share identical names', () => {
  const first = findInstitutionById('ins_109676');
  const second = findInstitutionById('ins_132738');
  assert.ok(first);
  assert.ok(second);
  assert.equal(first.name, 'Independent Bank - Personal');
  assert.equal(second.name, 'Independent Bank - Personal');
  assert.notEqual(first.institution_id, second.institution_id);
});

test('lookup by institution_id and routing number', () => {
  const citi = findInstitutionById('ins_5');
  assert.ok(citi);
  assert.equal(citi.name, 'Citibank Online');
  assert.equal(citi.oauth, true);
  assert.deepEqual(citi.dtc_numbers, ['0908']);

  const chaseMatches = findInstitutionsByRoutingNumber('021000021');
  assert.ok(chaseMatches.some((i) => i.institution_id === 'ins_56' && i.name === 'Chase'));

  assert.equal(findInstitutionById('ins_does_not_exist'), undefined);
  assert.deepEqual(findInstitutionsByRoutingNumber(''), []);
});

test('filtering by query, oauth, product, routing, dtc, and pagination', () => {
  const oauthOnly = filterUsInstitutions({ oauth: 'oauth', limit: 500 });
  assert.equal(oauthOnly.totalMatched, 98);
  assert.ok(oauthOnly.institutions.every((i) => i.oauth));

  const credOnly = filterUsInstitutions({ oauth: false, limit: 500 });
  assert.equal(credOnly.totalMatched, 204);
  assert.ok(credOnly.institutions.every((i) => !i.oauth));

  const dtcMatch = filterUsInstitutions({ dtc: '0908' });
  assert.equal(dtcMatch.totalMatched, 1);
  assert.equal(dtcMatch.institutions[0].institution_id, 'ins_5');

  const routingMatch = filterUsInstitutions({ routing: '021000089' });
  assert.ok(routingMatch.institutions.some((i) => i.institution_id === 'ins_5'));

  const productMatch = filterUsInstitutions({ product: 'investments', limit: 500 });
  assert.ok(productMatch.totalMatched > 0);
  assert.ok(productMatch.institutions.every((i) => i.products.includes('investments')));

  const page1 = filterUsInstitutions({ limit: 10, offset: 0 });
  const page2 = filterUsInstitutions({ limit: 10, offset: 10 });
  assert.equal(page1.institutions.length, 10);
  assert.equal(page2.institutions.length, 10);
  assert.notEqual(page1.institutions[0].institution_id, page2.institutions[0].institution_id);
});
