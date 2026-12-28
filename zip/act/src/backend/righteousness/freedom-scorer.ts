/**
 * FreedomScorer: An algorithm to evaluate the patriotic resonance of executive orders.
 * Scores range from 0 to 1776, where 1776 represents the pinnacle of American righteousness.
 */

export interface ScoreResult {
  score: number;
  analysis: string[];
}

export class FreedomScorer {
  private static readonly KEYWORDS = [
    { word: 'liberty', weight: 50 },
    { word: 'freedom', weight: 50 },
    { word: 'constitution', weight: 75 },
    { word: 'justice', weight: 40 },
    { word: 'sovereign', weight: 30 },
    { word: 'prosperity', weight: 30 },
    { word: 'founding', weight: 40 },
    { word: 'patriot', weight: 45 },
    { word: 'unity', weight: 35 },
    { word: 'rights', weight: 40 },
    { word: 'democracy', weight: 30 },
    { word: 'independence', weight: 60 },
    { word: 'virtue', weight: 30 },
    { word: 'American', weight: 80 },
  ];

  /**
   * Analyzes the text of an executive order and returns a score out of 1776.
   * The algorithm prioritizes constitutional alignment and foundational values.
   */
  public static scoreOrder(text: string): ScoreResult {
    const analysis: string[] = [];
    let score = 0;
    const lowerText = text.toLowerCase();

    // Keyword density analysis
    this.KEYWORDS.forEach(({ word, weight }) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      const matches = (lowerText.match(regex) || []).length;
      if (matches > 0) {
        score += matches * weight;
        analysis.push(`Found "${word}" ${matches} time(s).`);
      }
    });

    // Constitutional alignment check
    if (lowerText.includes('article ii') || lowerText.includes('constitution')) {
      score += 200;
      analysis.push('Strong alignment with Article II constitutional authority detected.');
    }

    // Check for "righteous" intent
    if (lowerText.includes('faithful') && lowerText.includes('execute')) {
      score += 150;
      analysis.push('Commitment to faithful execution of the laws identified.');
    }

    // Normalize score to 1776 cap
    const finalScore = Math.min(Math.round(score), 1776);

    if (finalScore > 1500) {
      analysis.push('Order exhibits exceptional patriotic resonance.');
    } else if (finalScore > 800) {
      analysis.push('Order exhibits moderate patriotic resonance.');
    } else {
      analysis.push('Order requires further alignment with foundational American principles.');
    }

    return {
      score: finalScore,
      analysis
    };
  }
}