import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, FileText, CheckCircle } from 'lucide-react';

interface AttorneyGeneralSignoffProps {
  orderId: string;
  orderTitle: string;
  onSignoff: (status: 'approved' | 'disapproved', comments: string) => void;
}

const AttorneyGeneralSignoff: React.FC<AttorneyGeneralSignoffProps> = ({ orderId, orderTitle, onSignoff }) => {
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAction = (status: 'approved' | 'disapproved') => {
    setIsSubmitting(true);
    onSignoff(status, comments);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white border border-slate-200 rounded-lg shadow-sm">
      <div className="flex items-center gap-3 mb-6 border-b pb-4">
        <ShieldCheck className="w-8 h-8 text-blue-800" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">Office of Legal Counsel Review</h2>
          <p className="text-sm text-slate-500">Formal Legal Certification for Executive Order: {orderId}</p>
        </div>
      </div>

      <div className="mb-6 p-4 bg-slate-50 rounded border border-slate-200">
        <h3 className="font-semibold text-slate-800 mb-2">Subject: {orderTitle}</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Pursuant to Executive Order No. 11,030, the Attorney General is tasked with the consideration 
          of this directive as to both form and legality. This review ensures the instrument is 
          consistent with Article II constitutional powers or valid congressional delegation.
        </p>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-700 mb-2">Legal Counsel Comments / Disapproval Rationale</label>
        <textarea
          className="w-full h-32 p-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter legal analysis or certification notes here..."
          value={comments}
          onChange={(e) => setComments(e.target.value)}
        />
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => handleAction('approved')}
          disabled={isSubmitting}
          className="flex-1 flex items-center justify-center gap-2 bg-blue-800 text-white py-2 px-4 rounded hover:bg-blue-900 transition-colors font-semibold"
        >
          <CheckCircle className="w-5 h-5" />
          Certify Legality
        </button>
        <button
          onClick={() => handleAction('disapproved')}
          disabled={isSubmitting}
          className="flex-1 flex items-center justify-center gap-2 bg-red-700 text-white py-2 px-4 rounded hover:bg-red-800 transition-colors font-semibold"
        >
          <AlertTriangle className="w-5 h-5" />
          Disapprove
        </button>
      </div>

      <div className="mt-6 text-xs text-slate-400 text-center">
        <p>Note: If disapproved, this instrument shall not be presented to the President unless accompanied by a statement of reasons.</p>
      </div>
    </div>
  );
};

export default AttorneyGeneralSignoff;