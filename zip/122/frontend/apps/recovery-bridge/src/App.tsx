import React, { useState, useEffect } from 'react';
import './App.css';

// Mock data for demonstration purposes
const mockPerformanceBonds = [
  { id: 1, participantId: 'user123', amount: 100000, status: 'Issued' },
  { id: 2, participantId: 'user456', amount: 100000, status: 'Pending Verification' },
  { id: 3, participantId: 'user789', amount: 100000, status: 'Issued' },
];

const mockParticipants = [
  { id: 'user123', name: 'Alice Smith', status: 'Verified', onboardingComplete: true },
  { id: 'user456', name: 'Bob Johnson', status: 'Pending Verification', onboardingComplete: false },
  { id: 'user789', name: 'Charlie Brown', status: 'Verified', onboardingComplete: true },
  { id: 'user012', name: 'Diana Prince', status: 'Awaiting Documentation', onboardingComplete: false },
];

interface PerformanceBond {
  id: number;
  participantId: string;
  amount: number;
  status: string;
}

interface Participant {
  id: string;
  name: string;
  status: string;
  onboardingComplete: boolean;
}

const App: React.FC = () => {
  const [performanceBonds, setPerformanceBonds] = useState<PerformanceBond[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Simulate fetching data from an API
    const fetchData = async () => {
      try {
        setLoading(true);
        // Simulate API calls
        await new Promise(resolve => setTimeout(resolve, 1000));
        setPerformanceBonds(mockPerformanceBonds);
        setParticipants(mockParticipants);
        setLoading(false);
      } catch (err) {
        setError('Failed to load data. Please try again later.');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getParticipantName = (participantId: string): string => {
    const participant = participants.find(p => p.id === participantId);
    return participant ? participant.name : 'Unknown Participant';
  };

  const handleOnboardingComplete = (participantId: string) => {
    setParticipants(prevParticipants =>
      prevParticipants.map(p =>
        p.id === participantId ? { ...p, onboardingComplete: true } : p
      )
    );
    // In a real app, this would trigger an API call to update the participant's status
    console.log(`Onboarding marked complete for participant: ${participantId}`);
  };

  if (loading) {
    return <div className="app-container">Loading Recovery Bridge data...</div>;
  }

  if (error) {
    return <div className="app-container error-message">{error}</div>;
  }

  return (
    <div className="app-container">
      <h1>Recovery Bridge: No Wrong Door Onboarding</h1>

      <section className="participants-section">
        <h2>Participants</h2>
        {participants.length === 0 ? (
          <p>No participants found.</p>
        ) : (
          <ul>
            {participants.map((participant) => (
              <li key={participant.id} className={`participant-item ${participant.onboardingComplete ? 'completed' : ''}`}>
                <span>{participant.name}</span>
                <span>Status: {participant.status}</span>
                {!participant.onboardingComplete && (
                  <button onClick={() => handleOnboardingComplete(participant.id)}>
                    Mark Onboarding Complete
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bonds-section">
        <h2>Equity Performance Bonds</h2>
        {performanceBonds.length === 0 ? (
          <p>No performance bonds found.</p>
        ) : (
          <ul>
            {performanceBonds.map((bond) => (
              <li key={bond.id} className="bond-item">
                <span>Participant: {getParticipantName(bond.participantId)}</span>
                <span>Amount: ${bond.amount.toLocaleString()}</span>
                <span>Status: {bond.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="app-footer">
        <p>
          The Recovery Bridge initiative ensures that every eligible citizen has access to necessary support and resources,
          regardless of their starting point. Our commitment is to provide a clear, accessible, and supportive pathway
          towards full integration and empowerment within the Sovereign Architecture.
        </p>
      </footer>
    </div>
  );
};

export default App;