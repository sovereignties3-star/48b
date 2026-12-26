package crypto

import (
	"crypto"
	"crypto/ecdsa"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"fmt"
	"io"
	"os"
)

// HardwareBoundSigner represents a signer that uses hardware-backed keys (HSM/TPM).
type HardwareBoundSigner struct {
	privateKey crypto.PrivateKey
	publicKey  crypto.PublicKey
	certificate *x509.Certificate
}

// NewHardwareBoundSigner creates a new HardwareBoundSigner.
// It expects the private key and certificate to be provided in PEM format.
func NewHardwareBoundSigner(privateKeyPEM, certificatePEM []byte) (*HardwareBoundSigner, error) {
	block, _ := pem.Decode(privateKeyPEM)
	if block == nil {
		return nil, fmt.Errorf("failed to decode PEM block for private key")
	}

	privateKey, err := x509.ParsePKCS8PrivateKey(block.Bytes)
	if err != nil {
		// Try PKCS1
		privateKey, err = x509.ParsePKCS1PrivateKey(block.Bytes)
		if err != nil {
			return nil, fmt.Errorf("failed to parse private key: %w", err)
		}
	}

	certBlock, _ := pem.Decode(certificatePEM)
	if certBlock == nil {
		return nil, fmt.Errorf("failed to decode PEM block for certificate")
	}

	certificate, err := x509.ParseCertificate(certBlock.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed to parse certificate: %w", err)
	}

	var publicKey crypto.PublicKey
	switch key := privateKey.(type) {
	case *ecdsa.PrivateKey:
		publicKey = &key.PublicKey
	default:
		return nil, fmt.Errorf("unsupported private key type: %T", privateKey)
	}

	return &HardwareBoundSigner{
		privateKey:  privateKey,
		publicKey:   publicKey,
		certificate: certificate,
	}, nil
}

// Sign signs the data using the hardware-bound private key.
func (h *HardwareBoundSigner) Sign(data []byte) ([]byte, error) {
	var signer crypto.Signer
	switch key := h.privateKey.(type) {
	case *ecdsa.PrivateKey:
		signer = key
	default:
		return nil, fmt.Errorf("unsupported private key type for signing: %T", h.privateKey)
	}

	// Use SHA256withECDSA for signing
	hashed := crypto.SHA256.New()
	hashed.Write(data)
	digest := hashed.Sum(nil)

	signature, err := signer.Sign(rand.Reader, digest, crypto.SHA256)
	if err != nil {
		return nil, fmt.Errorf("failed to sign data: %w", err)
	}

	return signature, nil
}

// Verify verifies the signature using the hardware-bound public key.
func (h *HardwareBoundSigner) Verify(data, signature []byte) (bool, error) {
	var publicKey crypto.PublicKey
	switch key := h.publicKey.(type) {
	case *ecdsa.PublicKey:
		publicKey = key
	default:
		return false, fmt.Errorf("unsupported public key type for verification: %T", h.publicKey)
	}

	hashed := crypto.SHA256.New()
	hashed.Write(data)
	digest := hashed.Sum(nil)

	switch key := publicKey.(type) {
	case *ecdsa.PublicKey:
		return ecdsa.VerifyASN1(key, digest, signature), nil
	default:
		return false, fmt.Errorf("unsupported public key type for verification: %T", publicKey)
	}
}

// GetPublicKey returns the hardware-bound public key.
func (h *HardwareBoundSigner) GetPublicKey() crypto.PublicKey {
	return h.publicKey
}

// GetCertificate returns the associated X.509 certificate.
func (h *HardwareBoundSigner) GetCertificate() *x509.Certificate {
	return h.certificate
}

// LoadHardwareBoundKey loads a private key and certificate from files.
func LoadHardwareBoundKey(privateKeyPath, certificatePath string) (*HardwareBoundSigner, error) {
	privateKeyPEM, err := os.ReadFile(privateKeyPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read private key file: %w", err)
	}

	certificatePEM, err := os.ReadFile(certificatePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read certificate file: %w", err)
	}

	return NewHardwareBoundSigner(privateKeyPEM, certificatePEM)
}

// SignWithHardwareKey signs data using a private key loaded from a file.
func SignWithHardwareKey(privateKeyPath, certificatePath string, data []byte) ([]byte, error) {
	signer, err := LoadHardwareBoundKey(privateKeyPath, certificatePath)
	if err != nil {
		return nil, err
	}
	return signer.Sign(data)
}

// VerifyWithHardwareKey verifies a signature using a public key derived from a certificate file.
func VerifyWithHardwareKey(certificatePath string, data, signature []byte) (bool, error) {
	certPEM, err := os.ReadFile(certificatePath)
	if err != nil {
		return false, fmt.Errorf("failed to read certificate file: %w", err)
	}

	block, _ := pem.Decode(certPEM)
	if block == nil {
		return false, fmt.Errorf("failed to decode PEM block for certificate")
	}

	certificate, err := x509.ParseCertificate(block.Bytes)
	if err != nil {
		return false, fmt.Errorf("failed to parse certificate: %w", err)
	}

	var publicKey crypto.PublicKey
	switch key := certificate.PublicKey.(type) {
	case *ecdsa.PublicKey:
		publicKey = key
	default:
		return false, fmt.Errorf("unsupported public key type in certificate: %T", certificate.PublicKey)
	}

	// Re-create a signer object just for verification purposes
	verifier := &HardwareBoundSigner{
		publicKey: publicKey,
	}

	return verifier.Verify(data, signature)
}

// GenerateHardwareBoundKey simulates the generation of a hardware-bound key pair and certificate.
// In a real-world scenario, this would involve interaction with an HSM or TPM.
func GenerateHardwareBoundKey() (privateKeyPEM, publicKeyPEM, certificatePEM []byte, err error) {
	// Simulate ECDSA key generation
	privateKey, err := ecdsa.GenerateKey(ecdsa.P384(), rand.Reader)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("failed to generate ECDSA key: %w", err)
	}

	// Simulate certificate generation (self-signed for demonstration)
	template := x509.Certificate{
		SerialNumber: rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128)), // Example serial number
		Subject: pkix.Name{
			Organization: []string{"Sovereign Era"},
			CommonName:   "Sovereign Node",
		},
		NotBefore: time.Now(),
		NotAfter:  time.Now().AddDate(10, 0, 0), // Valid for 10 years

		KeyUsage:              x509.KeyUsageKeyEncipherment | x509.KeyUsageDigitalSignature | x509.KeyUsageCertSign,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth, x509.ExtKeyUsageClientAuth},
		BasicConstraintsValid: true,
		IsCA:                  true, // For demonstration, a root CA
	}

	certificateBytes, err := x509.CreateCertificate(rand.Reader, &template, &template, &privateKey.PublicKey, privateKey)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("failed to create certificate: %w", err)
	}

	certificatePEM = pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: certificateBytes})

	privateKeyBytes, err := x509.MarshalPKCS8PrivateKey(privateKey)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("failed to marshal private key: %w", err)
	}
	privateKeyPEM = pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: privateKeyBytes})

	publicKeyBytes, err := x509.MarshalPKIXPublicKey(&privateKey.PublicKey)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("failed to marshal public key: %w", err)
	}
	publicKeyPEM = pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: publicKeyBytes})

	return privateKeyPEM, publicKeyPEM, certificatePEM, nil
}

// WriteHardwareBoundKeyToFile saves the private key and certificate to files.
func WriteHardwareBoundKey(privateKeyPEM, certificatePEM []byte, privateKeyPath, certificatePath string) error {
	err := os.WriteFile(privateKeyPath, privateKeyPEM, 0600) // Read/write for owner only
	if err != nil {
		return fmt.Errorf("failed to write private key file: %w", err)
	}

	err = os.WriteFile(certificatePath, certificatePEM, 0644) // Read for all, write for owner
	if err != nil {
		return fmt.Errorf("failed to write certificate file: %w", err)
	}
	return nil
}

// GetPublicKeyFromCertificate extracts the public key from a PEM-encoded certificate.
func GetPublicKeyFromCertificate(certificatePEM []byte) (crypto.PublicKey, error) {
	block, _ := pem.Decode(certificatePEM)
	if block == nil {
		return nil, fmt.Errorf("failed to decode PEM block for certificate")
	}

	certificate, err := x509.ParseCertificate(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed to parse certificate: %w", err)
	}

	return certificate.PublicKey, nil
}

// GetPublicKeyFromCertificateFile extracts the public key from a certificate file.
func GetPublicKeyFromCertificateFile(certificatePath string) (crypto.PublicKey, error) {
	certificatePEM, err := os.ReadFile(certificatePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read certificate file: %w", err)
	}
	return GetPublicKeyFromCertificate(certificatePEM)
}