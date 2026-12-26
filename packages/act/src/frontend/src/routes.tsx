import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DraftOrder from './pages/DraftOrder';
import ReviewOrder from './pages/ReviewOrder';
import PublishOrder from './pages/PublishOrder';
import Layout from './components/Layout';

/**
 * Executive Order Management System - Routing Configuration
 * 
 * This router defines the righteous path for the creation, legal review,
 * and publication of executive directives, ensuring all actions align
 * with the constitutional authority and the procedural standards 
 * established for the preservation of the United States.
 */
const AppRoutes: React.FC = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        
        {/* Path for drafting new executive directives */}
        <Route path="/draft" element={<DraftOrder />} />
        
        {/* Path for legal review and OLC certification */}
        <Route path="/review/:orderId" element={<ReviewOrder />} />
        
        {/* Path for final publication to the Federal Register */}
        <Route path="/publish/:orderId" element={<PublishOrder />} />
        
        {/* Default redirect for undefined paths */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export default AppRoutes;