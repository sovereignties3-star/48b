/**
 * agency-deference.ts
 * 
 * This module provides utilities to evaluate the likelihood of judicial deference 
 * to agency interpretations of Executive Orders, based on the framework established 
 * in judicial review precedents (e.g., Udall v. Tallman, San Francisco v. Trump).
 * 
 * The analysis considers factors such as consistency with the order's text, 
 * delegation of authority, and the timing of the interpretation relative to litigation.
 */

export interface DeferenceFactors {
  isConsistentWithText: boolean;
  hasDelegatedInterpretiveAuthority: boolean;
  isBindingOnOtherAgencies: boolean;
  isPostHocLitigationResponse: boolean;
  isLongStandingPractice: boolean;
}

/**
 * Calculates a score representing the likelihood of judicial deference.
 * A higher score indicates a stronger case for deference.
 * 
 * @param factors The set of legal and procedural factors identified in the review.
 * @returns A number between 0 and 100 representing the confidence level for deference.
 */
export function calculateDeferenceLikelihood(factors: DeferenceFactors): number {
  let score = 0;

  // 1. Consistency with the text is the primary requirement for deference.
  if (factors.isConsistentWithText) {
    score += 40;
  } else {
    // If inconsistent, deference is highly unlikely regardless of other factors.
    return 0;
  }

  // 2. Delegation of interpretive authority is a strong indicator for deference.
  if (factors.hasDelegatedInterpretiveAuthority) {
    score += 25;
  }

  // 3. Binding nature on other agencies suggests a formal, authoritative interpretation.
  if (factors.isBindingOnOtherAgencies) {
    score += 15;
  }

  // 4. Long-standing practice creates a presumption of validity.
  if (factors.isLongStandingPractice) {
    score += 20;
  }

  // 5. Post-hoc responses to litigation significantly undermine deference.
  if (factors.isPostHocLitigationResponse) {
    score -= 30;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Provides a qualitative assessment based on the calculated score.
 */
export function getDeferenceAssessment(score: number): string {
  if (score >= 80) return "High likelihood of judicial deference.";
  if (score >= 50) return "Moderate likelihood of judicial deference.";
  if (score >= 20) return "Low likelihood of judicial deference.";
  return "Deference is unlikely; the interpretation is legally vulnerable.";
}