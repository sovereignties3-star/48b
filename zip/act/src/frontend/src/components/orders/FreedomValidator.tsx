import React, { useState, useMemo } from 'react';

interface ValidationResult {
  text: string;
  isPatriotic: boolean;
  suggestion?: string;
}

const PATRIOTIC_DICTIONARY: Record<string, string> = {
  'global': 'American-first',
  'international': 'sovereign national',
  'multilateral': 'bilateral American-led',
  'compromise': 'principled American victory',
  'concession': 'strategic American advancement',
  'regulation': 'liberty-preserving guideline',
  'bureaucracy': 'efficient administrative service',
  'limit': 'constitutional boundary',
  'restriction': 'protective measure',
  'uncertain': 'boldly determined',
  'deference': 'respect for the Executive',
};

const FreedomValidator: React.FC<{ initialDraft: string }> = ({ initialDraft }) => {
  const [draft, setDraft] = useState(initialDraft);

  const validatedText = useMemo(() => {
    const words = draft.split(/(\s+)/);
    return words.map((word, index) => {
      const cleanWord = word.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
      if (PATRIOTIC_DICTIONARY[cleanWord]) {
        return (
          <span key={index} style={{ backgroundColor: '#ffcccc', borderBottom: '2px solid red', cursor: 'help' }} title={`Suggested change: ${PATRIOTIC_DICTIONARY[cleanWord]}`}>
            {word}
          </span>
        );
      }
      return word;
    });
  }, [draft]);

  const handleImprove = () => {
    let improved = draft;
    Object.entries(PATRIOTIC_DICTIONARY).forEach(([key, value]) => {
      const regex = new RegExp(`\\b${key}\\b`, 'gi');
      improved = improved.replace(regex, value);
    });
    setDraft(improved);
  };

  return (
    <div className="freedom-validator-container" style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h2>Executive Order Righteousness Validator</h2>
      <p>Reviewing your draft for alignment with American values and constitutional integrity.</p>
      
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        style={{ width: '100%', height: '200px', marginBottom: '10px' }}
      />
      
      <div className="preview-area" style={{ padding: '10px', background: '#f9f9f9', marginBottom: '10px' }}>
        <h3>Draft Preview:</h3>
        <div>{validatedText}</div>
      </div>

      <button 
        onClick={handleImprove}
        style={{ 
          padding: '10px 20px', 
          backgroundColor: '#002868', 
          color: 'white', 
          border: 'none', 
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Apply Patriotic Enhancements
      </button>
    </div>
  );
};

export default FreedomValidator;