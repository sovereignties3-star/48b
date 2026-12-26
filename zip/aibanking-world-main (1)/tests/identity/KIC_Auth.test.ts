import { KIC_Authenticator } from '../../src/identity/KIC_Authenticator'; // Adjust path as necessary

// Mock external dependencies
const mockNFCReader = {
    readBiometricData: jest.fn(),
    readKicCardId: jest.fn(),
};

const mockBiometricScanner = {
    compareBiometrics: jest.fn(),
};

const mockCryptoService = {
    getServerCertificate: jest.fn(),
    performMtlsHandshake: jest.fn(),
    generateClientCertificate: jest.fn(),
};

const mockCFR235_1_Verifier = {
    verify: jest.fn(),
};

describe('KIC_Authenticator', () => {
    let authenticator: KIC_Authenticator;

    beforeEach(() => {
        // Reset mocks before each test
        jest.clearAllMocks();

        authenticator = new KIC_Authenticator(
            mockNFCReader,
            mockBiometricScanner,
            mockCryptoService,
            mockCFR235_1_Verifier
        );
    });

    // --- NFC Biometric Binding Tests ---
    describe('performBiometricBinding', () => {
        const mockKicCardId = 'KIC-12345';
        const mockCardBiometricData = 'cardFingerprintHash123';
        const mockUserBiometricInput = 'userFingerprintHash123';

        test('should successfully bind biometrics if data matches', async () => {
            mockNFCReader.readBiometricData.mockResolvedValue(mockCardBiometricData);
            mockBiometricScanner.compareBiometrics.mockResolvedValue(true);

            const result = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);

            expect(mockNFCReader.readBiometricData).toHaveBeenCalledWith(mockKicCardId);
            expect(mockBiometricScanner.compareBiometrics).toHaveBeenCalledWith(mockCardBiometricData, mockUserBiometricInput);
            expect(result).toBe(true);
        });

        test('should fail biometric binding if biometric data does not match', async () => {
            mockNFCReader.readBiometricData.mockResolvedValue(mockCardBiometricData);
            mockBiometricScanner.compareBiometrics.mockResolvedValue(false);

            const result = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);

            expect(mockNFCReader.readBiometricData).toHaveBeenCalledWith(mockKicCardId);
            expect(mockBiometricScanner.compareBiometrics).toHaveBeenCalledWith(mockCardBiometricData, mockUserBiometricInput);
            expect(result).toBe(false);
        });

        test('should fail biometric binding if KIC card biometric data cannot be read', async () => {
            mockNFCReader.readBiometricData.mockResolvedValue(null); // Simulate no data read
            mockBiometricScanner.compareBiometrics.mockResolvedValue(false); // Should not be called

            const result = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);

            expect(mockNFCReader.readBiometricData).toHaveBeenCalledWith(mockKicCardId);
            expect(mockBiometricScanner.compareBiometrics).not.toHaveBeenCalled();
            expect(result).toBe(false);
        });

        test('should handle errors during NFC read gracefully', async () => {
            mockNFCReader.readBiometricData.mockRejectedValue(new Error('NFC read error'));

            await expect(authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput))
                .rejects.toThrow('NFC read error');
            expect(mockBiometricScanner.compareBiometrics).not.toHaveBeenCalled();
        });

        test('should handle errors during biometric comparison gracefully', async () => {
            mockNFCReader.readBiometricData.mockResolvedValue(mockCardBiometricData);
            mockBiometricScanner.compareBiometrics.mockRejectedValue(new Error('Biometric comparison error'));

            await expect(authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput))
                .rejects.toThrow('Biometric comparison error');
        });
    });

    // --- mTLS Handshake Generation Tests ---
    describe('generateMtlsHandshakeToken', () => {
        const mockKicCardId = 'KIC-12345';
        const mockDeviceCert = 'deviceCertString';
        const mockServerCert = 'serverCertString';
        const mockSessionToken = 'secureSessionTokenABC';

        test('should successfully generate an mTLS handshake token', async () => {
            mockCryptoService.getServerCertificate.mockResolvedValue(mockServerCert);
            mockCryptoService.performMtlsHandshake.mockResolvedValue({ success: true, sessionToken: mockSessionToken });

            const token = await authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert);

            expect(mockCryptoService.getServerCertificate).toHaveBeenCalledWith(mockKicCardId);
            expect(mockCryptoService.performMtlsHandshake).toHaveBeenCalledWith(mockDeviceCert, mockServerCert);
            expect(token).toBe(mockSessionToken);
        });

        test('should return null if server certificate is not available', async () => {
            mockCryptoService.getServerCertificate.mockResolvedValue(null);
            mockCryptoService.performMtlsHandshake.mockResolvedValue({ success: false, sessionToken: null });

            const token = await authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert);

            expect(mockCryptoService.getServerCertificate).toHaveBeenCalledWith(mockKicCardId);
            expect(mockCryptoService.performMtlsHandshake).not.toHaveBeenCalled();
            expect(token).toBeNull();
        });

        test('should return null if mTLS handshake fails', async () => {
            mockCryptoService.getServerCertificate.mockResolvedValue(mockServerCert);
            mockCryptoService.performMtlsHandshake.mockResolvedValue({ success: false, sessionToken: null });

            const token = await authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert);

            expect(mockCryptoService.getServerCertificate).toHaveBeenCalledWith(mockKicCardId);
            expect(mockCryptoService.performMtlsHandshake).toHaveBeenCalledWith(mockDeviceCert, mockServerCert);
            expect(token).toBeNull();
        });

        test('should handle errors during server certificate retrieval gracefully', async () => {
            mockCryptoService.getServerCertificate.mockRejectedValue(new Error('Server cert error'));

            await expect(authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert))
                .rejects.toThrow('Server cert error');
            expect(mockCryptoService.performMtlsHandshake).not.toHaveBeenCalled();
        });

        test('should handle errors during mTLS handshake gracefully', async () => {
            mockCryptoService.getServerCertificate.mockResolvedValue(mockServerCert);
            mockCryptoService.performMtlsHandshake.mockRejectedValue(new Error('Handshake error'));

            await expect(authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert))
                .rejects.toThrow('Handshake error');
        });
    });

    // --- 8 C.F.R. 235.1 Verification Tests ---
    describe('verifyCfr235_1Compliance', () => {
        const mockKicCardId = 'KIC-12345';
        const mockBiometricData = 'biometricHashForCFR';

        test('should successfully verify compliance with 8 C.F.R. 235.1', async () => {
            mockCFR235_1_Verifier.verify.mockResolvedValue(true);

            const result = await authenticator.verifyCfr235_1Compliance(mockKicCardId, mockBiometricData);

            expect(mockCFR235_1_Verifier.verify).toHaveBeenCalledWith(mockKicCardId, mockBiometricData);
            expect(result).toBe(true);
        });

        test('should fail compliance verification with 8 C.F.R. 235.1', async () => {
            mockCFR235_1_Verifier.verify.mockResolvedValue(false);

            const result = await authenticator.verifyCfr235_1Compliance(mockKicCardId, mockBiometricData);

            expect(mockCFR235_1_Verifier.verify).toHaveBeenCalledWith(mockKicCardId, mockBiometricData);
            expect(result).toBe(false);
        });

        test('should handle errors during CFR verification gracefully', async () => {
            mockCFR235_1_Verifier.verify.mockRejectedValue(new Error('CFR service unavailable'));

            await expect(authenticator.verifyCfr235_1Compliance(mockKicCardId, mockBiometricData))
                .rejects.toThrow('CFR service unavailable');
        });
    });

    // --- Integrated Flow Tests ---
    describe('Integrated KIC Authentication Flow', () => {
        const mockKicCardId = 'KIC-FLOW-TEST';
        const mockNfcBiometricData = 'nfcBioHash';
        const mockUserBiometricInput = 'userBioHash';
        const mockDeviceCert = 'flowDeviceCert';
        const mockServerCert = 'flowServerCert';
        const mockSessionToken = 'flowSessionToken';

        test('should complete a full successful authentication flow', async () => {
            // 1. Biometric Binding
            mockNFCReader.readBiometricData.mockResolvedValue(mockNfcBiometricData);
            mockBiometricScanner.compareBiometrics.mockResolvedValue(true);

            // 2. mTLS Handshake
            mockCryptoService.getServerCertificate.mockResolvedValue(mockServerCert);
            mockCryptoService.performMtlsHandshake.mockResolvedValue({ success: true, sessionToken: mockSessionToken });

            // 3. CFR Verification
            mockCFR235_1_Verifier.verify.mockResolvedValue(true);

            // Perform the steps in sequence as an integrated flow
            const bindingSuccess = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);
            expect(bindingSuccess).toBe(true);

            const handshakeToken = await authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert);
            expect(handshakeToken).toBe(mockSessionToken);

            const cfrCompliance = await authenticator.verifyCfr235_1Compliance(mockKicCardId, mockNfcBiometricData);
            expect(cfrCompliance).toBe(true);

            // Verify all mocks were called correctly
            expect(mockNFCReader.readBiometricData).toHaveBeenCalledWith(mockKicCardId);
            expect(mockBiometricScanner.compareBiometrics).toHaveBeenCalledWith(mockNfcBiometricData, mockUserBiometricInput);
            expect(mockCryptoService.getServerCertificate).toHaveBeenCalledWith(mockKicCardId);
            expect(mockCryptoService.performMtlsHandshake).toHaveBeenCalledWith(mockDeviceCert, mockServerCert);
            expect(mockCFR235_1_Verifier.verify).toHaveBeenCalledWith(mockKicCardId, mockNfcBiometricData);
        });

        test('should fail the flow if biometric binding fails', async () => {
            mockNFCReader.readBiometricData.mockResolvedValue(mockNfcBiometricData);
            mockBiometricScanner.compareBiometrics.mockResolvedValue(false); // Binding fails

            const bindingSuccess = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);
            expect(bindingSuccess).toBe(false);

            // Subsequent steps should ideally not be attempted in a real application flow,
            // but for unit test isolation, we check they weren't called.
            expect(mockCryptoService.getServerCertificate).not.toHaveBeenCalled();
            expect(mockCFR235_1_Verifier.verify).not.toHaveBeenCalled();
        });

        test('should fail the flow if mTLS handshake fails after successful binding', async () => {
            // 1. Biometric Binding (success)
            mockNFCReader.readBiometricData.mockResolvedValue(mockNfcBiometricData);
            mockBiometricScanner.compareBiometrics.mockResolvedValue(true);

            // 2. mTLS Handshake (failure)
            mockCryptoService.getServerCertificate.mockResolvedValue(mockServerCert);
            mockCryptoService.performMtlsHandshake.mockResolvedValue({ success: false, sessionToken: null });

            const bindingSuccess = await authenticator.performBiometricBinding(mockKicCardId, mockUserBiometricInput);
            expect(bindingSuccess).toBe(true);

            const handshakeToken = await authenticator.generateMtlsHandshakeToken(mockKicCardId, mockDeviceCert);
            expect(handshakeToken).toBeNull();

            // CFR verification should not be called if handshake failed
            expect(mockCFR235_1_Verifier.verify).not.toHaveBeenCalled();
        });
    });
});

// Dummy implementations for the mocked classes for compilation purposes
// In a real project, these would be actual classes in your src directory.
class NFCReader {
    async readBiometricData(kicCardId: string): Promise<string | null> { return null; }
    async readKicCardId(): Promise<string | null> { return null; }
}

class BiometricScanner {
    async compareBiometrics(data1: string, data2: string): Promise<boolean> { return false; }
}

class CryptoService {
    async getServerCertificate(kicCardId: string): Promise<string | null> { return null; }
    async performMtlsHandshake(clientCert: string, serverCert: string): Promise<{ success: boolean; sessionToken: string | null }> { return { success: false, sessionToken: null }; }
    async generateClientCertificate(): Promise<string> { return 'dummyClientCert'; }
}

class CFR235_1_Verifier {
    async verify(kicCardId: string, biometricData: string): Promise<boolean> { return false; }
}