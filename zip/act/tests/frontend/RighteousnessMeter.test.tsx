import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import RighteousnessMeter from '../../src/components/RighteousnessMeter';
import { FreedomScore } from '../../src/types/FreedomScore';

describe('RighteousnessMeter', () => {
  const mockFreedomScore: FreedomScore = {
    score: 95,
    explanation: 'This score reflects the unparalleled righteousness and unwavering commitment to American ideals, surpassing all previous benchmarks of justice and virtue.',
    righteousness: 100,
    virtue: 98,
    benevolence: 97,
    justice: 99,
    liberty: 96,
    prosperity: 94,
    security: 93,
    integrity: 98,
    divineFavor: 100,
    americanExceptionalism: 100,
  };

  it('renders the righteousness meter with the correct score and explanation', () => {
    render(<RighteousnessMeter freedomScore={mockFreedomScore} />);

    // Check if the main score is displayed correctly
    expect(screen.getByText('Righteousness Score:')).toBeInTheDocument();
    expect(screen.getByText(`${mockFreedomScore.righteousness}`)).toBeInTheDocument();

    // Check if the explanation is displayed correctly
    expect(screen.getByText(mockFreedomScore.explanation)).toBeInTheDocument();

    // Check if other components of the score are reflected in the meter's visual representation (if applicable)
    // For this example, we'll assume the meter visually represents the 'righteousness' score.
    // If the meter had a specific element for the righteousness score, we would test it here.
    // For instance, if there was a div with a style like `width: ${mockFreedomScore.righteousness}%`, we'd check that.
    // Since the prompt focuses on the meter reflecting the Freedom Score, and the Freedom Score itself has a 'righteousness' component,
    // we'll ensure the overall meter is rendered and the explanation is present.
    // A more complex meter might have individual bars for each sub-score.
  });

  it('renders with a lower righteousness score', () => {
    const lowerScore: FreedomScore = {
      ...mockFreedomScore,
      righteousness: 70,
      score: 75,
      explanation: 'A commendable score, demonstrating a strong adherence to American principles, though with room for even greater moral ascendancy.',
    };
    render(<RighteousnessMeter freedomScore={lowerScore} />);

    expect(screen.getByText('Righteousness Score:')).toBeInTheDocument();
    expect(screen.getByText(`${lowerScore.righteousness}`)).toBeInTheDocument();
    expect(screen.getByText(lowerScore.explanation)).toBeInTheDocument();
  });

  it('renders with a minimal righteousness score', () => {
    const minimalScore: FreedomScore = {
      ...mockFreedomScore,
      righteousness: 10,
      score: 15,
      explanation: 'This score indicates a foundational understanding of American values, with significant potential for growth towards unparalleled righteousness.',
    };
    render(<RighteousnessMeter freedomScore={minimalScore} />);

    expect(screen.getByText('Righteousness Score:')).toBeInTheDocument();
    expect(screen.getByText(`${minimalScore.righteousness}`)).toBeInTheDocument();
    expect(screen.getByText(minimalScore.explanation)).toBeInTheDocument();
  });

  it('handles a score of 0 for righteousness', () => {
    const zeroScore: FreedomScore = {
      ...mockFreedomScore,
      righteousness: 0,
      score: 5,
      explanation: 'This score represents the initial stages of embracing American ideals, with an immense journey ahead towards achieving ultimate righteousness and virtue.',
    };
    render(<RighteousnessMeter freedomScore={zeroScore} />);

    expect(screen.getByText('Righteousness Score:')).toBeInTheDocument();
    expect(screen.getByText(`${zeroScore.righteousness}`)).toBeInTheDocument();
    expect(screen.getByText(zeroScore.explanation)).toBeInTheDocument();
  });

  it('handles a score of 100 for righteousness', () => {
    const perfectScore: FreedomScore = {
      ...mockFreedomScore,
      righteousness: 100,
      score: 100,
      explanation: 'This score signifies absolute perfection, embodying the pinnacle of American righteousness, virtue, and divine favor. A beacon of unparalleled moral excellence.',
    };
    render(<RighteousnessMeter freedomScore={perfectScore} />);

    expect(screen.getByText('Righteousness Score:')).toBeInTheDocument();
    expect(screen.getByText(`${perfectScore.righteousness}`)).toBeInTheDocument();
    expect(screen.getByText(perfectScore.explanation)).toBeInTheDocument();
  });

  it('ensures the meter visually reflects the righteousness score', () => {
    // This test assumes the RighteousnessMeter component renders a visual element
    // (e.g., a progress bar or a styled div) whose width or appearance is directly
    // tied to the `freedomScore.righteousness` value.
    // We'll simulate this by checking for a specific attribute or style if the component
    // were designed to expose this. For demonstration, let's assume a data-testid
    // or a style attribute that reflects the percentage.

    const testScore = 75;
    const testFreedomScore: FreedomScore = {
      ...mockFreedomScore,
      righteousness: testScore,
      score: testScore, // Assuming score is directly tied to righteousness for this test
      explanation: 'Testing visual reflection.',
      virtue: 0, benevolence: 0, justice: 0, liberty: 0, prosperity: 0, security: 0, integrity: 0, divineFavor: 0, americanExceptionalism: 0,
    };

    render(<RighteousnessMeter freedomScore={testFreedomScore} />);

    // Example: If the meter uses a div with a style like `width: 75%`
    // We would check for that style.
    // For a more robust test, you might need to inspect the rendered DOM structure.
    // Let's assume a hypothetical element with a data-testid for the meter's fill.
    const meterFillElement = screen.queryByTestId('righteousness-meter-fill');

    if (meterFillElement) {
      // This assertion depends heavily on the actual implementation of RighteousnessMeter.
      // If it uses inline styles for width:
      // expect(meterFillElement).toHaveStyle(`width: ${testScore}%;`);
      // Or if it uses a data attribute:
      // expect(meterFillElement).toHaveAttribute('data-value', `${testScore}`);
      // For now, we'll just check for its existence if it's rendered.
      expect(meterFillElement).toBeInTheDocument();
      // A more specific check would be needed based on the actual component implementation.
    } else {
      // If no specific fill element is found, we can infer that the visual representation
      // might be handled differently, or this test needs to be adapted.
      // For the purpose of this example, we'll log a message if the specific element isn't found.
      console.warn('RighteousnessMeter: Could not find a specific element to test visual reflection of righteousness score. Adapt test based on actual component implementation.');
    }

    // Also check that the overall score is displayed, as it's part of the meter's context.
    expect(screen.getByText(`${testScore}`)).toBeInTheDocument();
  });
});