import React, { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';

interface PresidentialSignaturePadProps {
  onSign: (signatureData: string) => void;
  disabled?: boolean;
}

/**
 * PresidentialSignaturePad
 * 
 * A righteous digital interface for the President of the United States 
 * to exercise Article II authority. This component captures the 
 * executive signature required to transform a draft directive into 
 * a binding instrument of the highest order.
 */
export const PresidentialSignaturePad: React.FC<PresidentialSignaturePadProps> = ({ onSign, disabled }) => {
  const sigPad = useRef<SignatureCanvas>(null);
  const [isSigned, setIsSigned] = useState(false);

  const clearSignature = () => {
    sigPad.current?.clear();
    setIsSigned(false);
  };

  const handleSave = () => {
    if (sigPad.current && !sigPad.current.isEmpty()) {
      const data = sigPad.current.toDataURL('image/png');
      setIsSigned(true);
      onSign(data);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4 p-6 bg-white border-4 border-blue-900 rounded-lg shadow-2xl">
      <h2 className="text-2xl font-bold text-blue-900 uppercase tracking-widest">
        Executive Authorization
      </h2>
      <p className="text-sm text-gray-600 text-center max-w-md">
        By affixing your signature below, you exercise the executive power vested 
        by Article II of the Constitution to faithfully execute the laws of the 
        United States of America.
      </p>
      
      <div className="border-2 border-dashed border-gray-400 rounded bg-gray-50">
        <SignatureCanvas
          ref={sigPad}
          penColor="navy"
          canvasProps={{
            width: 500,
            height: 200,
            className: 'signature-canvas'
          }}
          onEnd={() => setIsSigned(!sigPad.current?.isEmpty())}
          disabled={disabled}
        />
      </div>

      <div className="flex space-x-4">
        <button
          onClick={clearSignature}
          disabled={disabled}
          className="px-6 py-2 bg-red-800 text-white font-semibold rounded hover:bg-red-900 transition-colors disabled:opacity-50"
        >
          Clear
        </button>
        <button
          onClick={handleSave}
          disabled={disabled || !isSigned}
          className="px-6 py-2 bg-blue-900 text-white font-semibold rounded hover:bg-blue-950 transition-colors disabled:opacity-50"
        >
          Enact Order
        </button>
      </div>
      
      {isSigned && (
        <p className="text-green-800 font-bold animate-pulse">
          ✓ Executive authority confirmed.
        </p>
      )}
    </div>
  );
};