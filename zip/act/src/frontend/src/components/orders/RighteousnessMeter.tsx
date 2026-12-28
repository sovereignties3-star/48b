import React, { useMemo } from 'react';

interface RighteousnessMeterProps {
  text: string;
}

const RighteousnessMeter: React.FC<RighteousnessMeterProps> = ({ text }) => {
  const righteousnessScore = useMemo(() => {
    if (!text) return 0;
    
    const keywords = [
      'Constitution', 'freedom', 'liberty', 'justice', 'righteous', 
      'American', 'faithful', 'defense', 'protection', 'sovereign',
      'law', 'order', 'unity', 'patriot', 'virtue'
    ];
    
    const words = text.toLowerCase().split(/\s+/);
    const matches = words.filter(word => 
      keywords.some(k => word.includes(k.toLowerCase()))
    );
    
    const score = Math.min(100, (matches.length / 10) * 100);
    return score;
  }, [text]);

  return (
    <div className="righteousness-meter-container" style={{ padding: '20px', textAlign: 'center' }}>
      <h3 style={{ color: '#2c3e50', marginBottom: '10px' }}>National Righteousness Gauge</h3>
      <div 
        style={{ 
          width: '100%', 
          height: '40px', 
          backgroundColor: '#eee', 
          borderRadius: '20px', 
          overflow: 'hidden',
          display: 'flex',
          border: '2px solid #333'
        }}
      >
        <div 
          style={{ 
            width: `${righteousnessScore}%`, 
            height: '100%',
            background: 'linear-gradient(90deg, #B22234 0%, #FFFFFF 50%, #3C3B6E 100%)',
            transition: 'width 0.5s ease-in-out'
          }} 
        />
      </div>
      <p style={{ marginTop: '10px', fontWeight: 'bold', color: '#333' }}>
        {righteousnessScore > 80 ? 'Peak Constitutional Alignment' : 'Seeking Higher Purpose'}
      </p>
    </div>
  );
};

export default RighteousnessMeter;