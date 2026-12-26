import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import UniversalUtilityCredit from './pages/UniversalUtilityCredit';
import DebtStatus from './pages/DebtStatus';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <header className="App-header">
          <h1>AI Banking Portal</h1>
        </header>
        <main>
          <Routes>
            <Route path="/uuc" element={<UniversalUtilityCredit />} />
            <Route path="/debt-status" element={<DebtStatus />} />
            {/* Add other routes as needed */}
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;