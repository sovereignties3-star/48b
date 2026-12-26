import React, { useState, useEffect, useRef } from 'react';
import { useNFC } from '@react-native-community/hooks'; // Assuming a library for NFC interaction

interface KICScannerProps {
  onScanSuccess: (data: string) => void;
  onScanError: (error: Error) => void;
  onErrorDismiss?: () => void;
}

const KICScanner: React.FC<KICScannerProps> = ({ onScanSuccess, onScanError, onErrorDismiss }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nfc = useNFC();
  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isScanning) {
      scanTimeoutRef.current = setTimeout(() => {
        setIsScanning(false);
        setError('Scan timed out. Please try again.');
        onScanError(new Error('Scan timed out'));
      }, 30000); // 30 seconds timeout
    } else if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
    }

    return () => {
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
    };
  }, [isScanning, onScanError]);

  const startScan = async () => {
    if (isScanning) return;

    setIsScanning(true);
    setError(null);

    try {
      // Request NFC tag reading permission if necessary (platform dependent)
      // await NfcManager.requestNdefPermissions(); // Example from react-native-nfc-manager

      // Start listening for NFC tags
      // Example using react-native-nfc-manager:
      // NfcManager.addListener('ndef', ({ndefRecords}) => {
      //   if (ndefRecords && ndefRecords.length > 0) {
      //     const tagData = ndefRecords.map(record => record.data).join('');
      //     onScanSuccess(tagData);
      //     setIsScanning(false);
      //     setError(null);
      //   }
      // });

      // Placeholder for actual NFC scanning logic
      // This would involve interacting with the NFC hardware via the library
      // For demonstration, we'll simulate a successful scan after a short delay
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate scan duration
      const simulatedKICData = "KIC_DATA_SIMULATED_12345"; // Replace with actual scanned data
      onScanSuccess(simulatedKICData);
      setIsScanning(false);

    } catch (err: any) {
      console.error('NFC Scan Error:', err);
      setError(`Scan failed: ${err.message || 'Unknown error'}`);
      onScanError(err);
      setIsScanning(false);
    } finally {
      // Clean up listeners if necessary
      // NfcManager.removeListener('ndef');
    }
  };

  const handleDismissError = () => {
    setError(null);
    if (onErrorDismiss) {
      onErrorDismiss();
    }
  };

  return (
    <div className="kic-scanner-container">
      <button onClick={startScan} disabled={isScanning}>
        {isScanning ? 'Scanning...' : 'Scan KIC Card'}
      </button>
      {error && (
        <div className="kic-scanner-error">
          <p>{error}</p>
          <button onClick={handleDismissError}>Dismiss</button>
        </div>
      )}
      {!isScanning && !error && (
        <p className="kic-scanner-instructions">
          Align your KIC Card with the device's NFC reader to begin biometric binding.
        </p>
      )}
    </div>
  );
};

export default KICScanner;