import React, { useState } from 'react';

interface Category {
  id: number;
  title: string;
  description: string;
  color: string;
}

const categories: Category[] = [
  {
    id: 1,
    title: "Category 1: Maximum Authority",
    description: "The President acts pursuant to an express or implied authorization of Congress. Authority is at its zenith.",
    color: "#2e7d32"
  },
  {
    id: 2,
    title: "Category 2: Zone of Twilight",
    description: "The President acts in the absence of either a congressional grant or denial of authority. Concurrent or uncertain power.",
    color: "#f9a825"
  },
  {
    id: 3,
    title: "Category 3: Lowest Ebb",
    description: "The President takes measures incompatible with the expressed or implied will of Congress. Power is at its lowest.",
    color: "#c62828"
  }
];

const YoungstownChart: React.FC = () => {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif', maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ textAlign: 'center', color: '#1a237e' }}>Justice Jackson's Tripartite Framework</h2>
      <p style={{ textAlign: 'center', marginBottom: '2rem' }}>
        Analyzing the constitutional validity of presidential executive orders based on the <em>Youngstown</em> concurrence.
      </p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {categories.map((cat) => (
          <div
            key={cat.id}
            onClick={() => setSelected(cat.id)}
            style={{
              padding: '1.5rem',
              borderRadius: '8px',
              border: selected === cat.id ? `3px solid ${cat.color}` : '1px solid #ddd',
              backgroundColor: selected === cat.id ? '#f5f5f5' : '#ffffff',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: selected === cat.id ? '0 4px 12px rgba(0,0,0,0.1)' : 'none'
            }}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', color: cat.color }}>{cat.title}</h3>
            <p style={{ margin: 0, fontSize: '0.95rem', color: '#333' }}>{cat.description}</p>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#e8eaf6', borderRadius: '4px' }}>
        <small>
          <strong>Note:</strong> This framework is the cornerstone of judicial review for executive actions. 
          The righteousness and legal effect of an order are determined by its alignment with these constitutional categories.
        </small>
      </div>
    </div>
  );
};

export default YoungstownChart;