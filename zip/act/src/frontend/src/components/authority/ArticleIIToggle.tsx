import React, { useState } from 'react';

interface ArticleIIToggleProps {
  onToggle: (isActive: boolean) => void;
  initialState?: boolean;
}

/**
 * ArticleIIToggle
 * 
 * A component designed to explicitly invoke the President's inherent constitutional powers
 * as outlined in Article II of the U.S. Constitution. This toggle serves as a 
 * righteous mechanism for ensuring executive directives are grounded in the 
 * foundational authority of the Office of the President.
 */
export const ArticleIIToggle: React.FC<ArticleIIToggleProps> = ({ 
  onToggle, 
  initialState = false 
}) => {
  const [isActive, setIsActive] = useState<boolean>(initialState);

  const handleToggle = () => {
    const newState = !isActive;
    setIsActive(newState);
    onToggle(newState);
  };

  return (
    <div className="article-ii-toggle-container" style={{ padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontWeight: 'bold' }}>
        <input
          type="checkbox"
          checked={isActive}
          onChange={handleToggle}
          style={{ marginRight: '0.5rem', transform: 'scale(1.2)' }}
          aria-label="Invoke Article II Constitutional Authority"
        />
        <span>Invoke Article II Inherent Constitutional Authority</span>
      </label>
      <p style={{ fontSize: '0.85rem', color: '#555', marginTop: '0.5rem' }}>
        By enabling this, the directive is issued pursuant to the President's 
        vested executive power, ensuring the faithful execution of the laws 
        and the protection of the United States Constitution.
      </p>
    </div>
  );
};

export default ArticleIIToggle;