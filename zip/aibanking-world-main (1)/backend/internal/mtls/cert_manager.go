package mtls

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"fmt"
	"math/big"
	"net"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
)

// CertManager manages the lifecycle of X.509 certificates for Sovereign Nodes.
// It ensures hardware-bound identity and adherence to the zero-trust foundation.
type CertManager struct {
	caCertPath      string
	caKeyPath       string
	nodeCertPath    string
	nodeKeyPath     string
	nodeID          string
	commonName      string
	organization    string
	country         string
	province        string
	locality        string
	validityYears   int
	keySizeBits     int
	curveType       elliptic.Curve
	caCert          *x509.Certificate
	caKey           *ecdsa.PrivateKey
	nodeCert        *x509.Certificate
	nodeKey         *ecdsa.PrivateKey
	mu              sync.RWMutex
	certExpiryStatus string
	activeCertExpiryDate time.Time
	appProxy string
	identifierUri string
}

// NewCertManager creates a new CertManager instance.
// It loads existing certificates and keys if they exist, otherwise it generates new ones.
func NewCertManager(nodeID, commonName, organization, country, province, locality string, validityYears, keySizeBits int, curveType elliptic.Curve) (*CertManager, error) {
	cm := &CertManager{
		nodeID:          nodeID,
		commonName:      commonName,
		organization:    organization,
		country:         country,
		province:        province,
		locality:        locality,
		validityYears:   validityYears,
		keySizeBits:     keySizeBits,
		curveType:       curveType,
		certExpiryStatus: "Unknown",
	}

	// Define paths for certificates and keys
	baseDir := "./certs" // Consider making this configurable
	cm.caCertPath = filepath.Join(baseDir, "ca.crt")
	cm.caKeyPath = filepath.Join(baseDir, "ca.key")
	cm.nodeCertPath = filepath.Join(baseDir, fmt.Sprintf("%s.crt", nodeID))
	cm.nodeKeyPath = filepath.Join(baseDir, fmt.Sprintf("%s.key", nodeID))

	// Load or generate CA certificate and key
	if err := cm.loadOrGenerateCA(); err != nil {
		return nil, fmt.Errorf("failed to load or generate CA: %w", err)
	}

	// Load or generate Node certificate and key
	if err := cm.loadOrGenerateNodeCert(); err != nil {
		return nil, fmt.Errorf("failed to load or generate node certificate: %w", err)
	}

	return cm, nil
}

// loadOrGenerateCA loads the CA certificate and key from files, or generates them if they don't exist.
func (cm *CertManager) loadOrGenerateCA() error {
	var err error
	cm.caCert, cm.caKey, err = cm.loadCertKeyPair(cm.caCertPath, cm.caKeyPath)
	if err != nil {
		if !os.IsNotExist(err) {
			return fmt.Errorf("error loading CA cert/key: %w", err)
		}
		// CA does not exist, generate it
		fmt.Println("CA certificate and key not found. Generating new CA...")
		caCert, caKey, err := cm.generateCA()
		if err != nil {
			return fmt.Errorf("failed to generate CA: %w", err)
		}
		cm.caCert = caCert
		cm.caKey = caKey
		if err := cm.saveCertKeyPair(cm.caCertPath, cm.caKeyPath, cm.caCert, cm.caKey); err != nil {
			return fmt.Errorf("failed to save generated CA: %w", err)
		}
		fmt.Println("New CA certificate and key generated successfully.")
	}
	return nil
}

// loadOrGenerateNodeCert loads the node certificate and key from files, or generates them if they don't exist.
func (cm *CertManager) loadOrGenerateNodeCert() error {
	var err error
	cm.nodeCert, cm.nodeKey, err = cm.loadCertKeyPair(cm.nodeCertPath, cm.nodeKeyPath)
	if err != nil {
		if !os.IsNotExist(err) {
			return fmt.Errorf("error loading node cert/key: %w", err)
		}
		// Node certificate does not exist, generate it using the CA
		fmt.Printf("Node certificate and key for %s not found. Generating new node certificate...\n", cm.nodeID)
		nodeCert, nodeKey, err := cm.generateNodeCert(cm.caCert, cm.caKey)
		if err != nil {
			return fmt.Errorf("failed to generate node certificate: %w", err)
		}
		cm.nodeCert = nodeCert
		cm.nodeKey = nodeKey
		if err := cm.saveCertKeyPair(cm.nodeCertPath, cm.nodeKeyPath, cm.nodeCert, cm.nodeKey); err != nil {
			return fmt.Errorf("failed to save generated node certificate: %w", err)
		}
		fmt.Printf("New node certificate for %s generated successfully.\n", cm.nodeID)
	}

	// Check certificate expiry
	cm.checkCertExpiry()
	return nil
}

// loadCertKeyPair loads a certificate and private key from PEM encoded files.
func (cm *CertManager) loadCertKeyPair(certPath, keyPath string) (*x509.Certificate, *ecdsa.PrivateKey, error) {
	certPEMBlock, err := os.ReadFile(certPath)
	if err != nil {
		return nil, nil, err // Propagate os.IsNotExist error
	}
	keyPEMBlock, err := os.ReadFile(keyPath)
	if err != nil {
		return nil, nil, err // Propagate os.IsNotExist error
	}

	cert, err := parsePEMCert(certPEMBlock)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to parse certificate: %w", err)
	}

	key, err := parsePEMKey(keyPEMBlock)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to parse private key: %w", err)
	}

	return cert, key, nil
}

// saveCertKeyPair saves a certificate and private key to PEM encoded files.
func (cm *CertManager) saveCertKeyPair(certPath, keyPath string, cert *x509.Certificate, key *ecdsa.PrivateKey) error {
	if err := os.MkdirAll(filepath.Dir(certPath), 0755); err != nil {
		return fmt.Errorf("failed to create directory for cert: %w", err)
	}
	if err := os.MkdirAll(filepath.Dir(keyPath), 0700); err != nil {
		return fmt.Errorf("failed to create directory for key: %w", err)
	}

	certBytes := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cert.Raw})
	if err := os.WriteFile(certPath, certBytes, 0644); err != nil {
		return fmt.Errorf("failed to write certificate file: %w", err)
	}

	keyBytes, err := encodePEMKey(key)
	if err != nil {
		return fmt.Errorf("failed to encode private key: %w", err)
	}
	if err := os.WriteFile(keyPath, keyBytes, 0600); err != nil {
		return fmt.Errorf("failed to write private key file: %w", err)
	}
	return nil
}

// generateCA generates a new self-signed CA certificate and private key.
func (cm *CertManager) generateCA() (*x509.Certificate, *ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(cm.curveType, rand.Reader)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}

	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to generate serial number: %w", err)
	}

	template := x509.Certificate{
		SerialNumber: serialNumber,
		Subject: pkix.Name{
			Organization:  []string{cm.organization},
			Country:       []string{cm.country},
			Province:      []string{cm.province},
			Locality:      []string{cm.locality},
			CommonName:    "Sovereign Architecture CA",
			OrganizationUnit: []string{"CA"},
		},
		NotBefore:             time.Now(),
		NotAfter:              time.Now().AddDate(cm.validityYears, 0, 0),
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign,
		IsCA:                  true,
		BasicConstraintsValid: true,
		MaxPathLen:            2,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: []int{2, 16, 840, 1, 113549, 1, 9, 1}}}, // Example OID, adjust as needed
	}

	derBytes, err := x509.CreateCertificate(rand.Reader, &template, &template, &privateKey.PublicKey, privateKey)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to create CA certificate: %w", err)
	}

	cert, err := x509.ParseCertificate(derBytes)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to parse generated CA certificate: %w", err)
	}

	return cert, privateKey, nil
}

// generateNodeCert generates a new node certificate signed by the CA.
func (cm *CertManager) generateNodeCert(caCert *x509.Certificate, caKey *ecdsa.PrivateKey) (*x509.Certificate, *ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(cm.curveType, rand.Reader)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to generate ECDSA private key for node: %w", err)
	}

	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to generate serial number for node: %w", err)
	}

	// Construct Subject Alternative Names (SANs)
	sans := []net.IP{}
	dnsNames := []string{}
	uris := []string{}

	if cm.nodeID != "" {
		dnsNames = append(dnsNames, fmt.Sprintf("%s.sovereign.node", cm.nodeID)) // Example DNS name
		uris = append(uris, fmt.Sprintf("urn:sovereign:node:%s", cm.nodeID))
	}
	if cm.commonName != "" {
		dnsNames = append(dnsNames, cm.commonName) // Add common name as DNS name if applicable
	}
	if cm.appProxy != "" {
		dnsNames = append(dnsNames, cm.appProxy)
	}
	if cm.identifierUri != "" {
		uris = append(uris, cm.identifierUri)
	}

	template := x509.Certificate{
		SerialNumber: serialNumber,
		Subject: pkix.Name{
			CommonName: cm.commonName,
			Organization: []string{cm.organization},
			Country: []string{cm.country},
			Province: []string{cm.province},
			Locality: []string{cm.locality},
			OrganizationUnit: []string{"Sovereign Node"},
		},
		NotBefore:             time.Now(),
		NotAfter:              time.Now().AddDate(cm.validityYears, 0, 0),
		KeyUsage:              x509.KeyUsageDigitalSignature | x509.KeyUsageKeyEncipherment,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth, x509.ExtKeyUsageClientAuth},
		BasicConstraintsValid: true,
		IPAddresses:           sans,
		DNSNames:              dnsNames,
		URIs:                  uris,
	}

	derBytes, err := x509.CreateCertificate(rand.Reader, &template, caCert, &privateKey.PublicKey, caKey)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to create node certificate: %w", err)
	}

	cert, err := x509.ParseCertificate(derBytes)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to parse generated node certificate: %w", err)
	}

	return cert, privateKey, nil
}

// GetCertificate returns the node's X.509 certificate.
func (cm *CertManager) GetCertificate() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// GetPrivateKey returns the node's private key.
func (cm *CertManager) GetPrivateKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// GetCACertificate returns the CA's X.509 certificate.
func (cm *CertManager) GetCACertificate() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// GetCertExpiryStatus returns the expiry status of the node certificate.
func (cm *CertManager) GetCertExpiryStatus() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.certExpiryStatus
}

// GetActiveCertExpiryDate returns the expiry date of the node certificate.
func (cm *CertManager) GetActiveCertExpiryDate() time.Time {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.activeCertExpiryDate
}

// checkCertExpiry checks the expiry status of the node certificate and updates the status.
func (cm *CertManager) checkCertExpiry() {
	cm.mu.Lock()
	defer cm.mu.Unlock()

	if cm.nodeCert == nil {
		cm.certExpiryStatus = "Not Available"
		return
	}

	now := time.Now()
	if now.After(cm.nodeCert.NotAfter) {
		cm.certExpiryStatus = "Expired"
	} else if now.AddDate(0, 0, 30).After(cm.nodeCert.NotAfter) { // Within 30 days of expiry
		cm.certExpiryStatus = "Expiring Soon"
		cm.activeCertExpiryDate = cm.nodeCert.NotAfter
	} else {
		cm.certExpiryStatus = "Valid"
		cm.activeCertExpiryDate = cm.nodeCert.NotAfter
	}
}

// RenewNodeCertificate renews the node's certificate if it's expired or expiring soon.
func (cm *CertManager) RenewNodeCertificate() error {
	cm.mu.Lock()
	defer cm.mu.Unlock()

	if cm.nodeCert == nil || cm.nodeKey == nil || cm.caCert == nil || cm.caKey == nil {
		return fmt.Errorf("cannot renew certificate: missing required components (node cert/key or CA cert/key)")
	}

	// Only renew if expired or expiring soon
	now := time.Now()
	if !now.After(cm.nodeCert.NotAfter) && !now.AddDate(0, 0, 30).After(cm.nodeCert.NotAfter) {
		fmt.Println("Node certificate is still valid. Renewal not required.")
		return nil
	}

	fmt.Printf("Renewing node certificate for %s...\n", cm.nodeID)
	newNodeCert, newNodeKey, err := cm.generateNodeCert(cm.caCert, cm.caKey)
	if err != nil {
		return fmt.Errorf("failed to generate new node certificate: %w", err)
	}

	cm.nodeCert = newNodeCert
	cm.nodeKey = newNodeKey

	if err := cm.saveCertKeyPair(cm.nodeCertPath, cm.nodeKeyPath, cm.nodeCert, cm.nodeKey); err != nil {
		return fmt.Errorf("failed to save renewed node certificate: %w", err)
	}

	cm.checkCertExpiry() // Update status after renewal
	fmt.Printf("Node certificate for %s renewed successfully. New expiry: %s\n", cm.nodeID, cm.activeCertExpiryDate.String())
	return nil
}

// parsePEMCert parses a PEM encoded certificate.
func parsePEMCert(pemData []byte) (*x509.Certificate, error) {
	block, _ := pem.Decode(pemData)
	if block == nil || block.Type != "CERTIFICATE" {
		return nil, fmt.Errorf("failed to decode PEM block containing certificate")
	}
	cert, err := x509.ParseCertificate(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed to parse certificate: %w", err)
	}
	return cert, nil
}

// parsePEMKey parses a PEM encoded ECDSA private key.
func parsePEMKey(pemData []byte) (*ecdsa.PrivateKey, error) {
	block, _ := pem.Decode(pemData)
	if block == nil || block.Type != "PRIVATE KEY" {
		// Try ECDSA PRIVATE KEY
		if block == nil || block.Type != "ECDSA PRIVATE KEY" {
			return nil, fmt.Errorf("failed to decode PEM block containing private key")
		}
	}

	key, err := x509.ParsePKCS8PrivateKey(block.Bytes)
	if err != nil {
		keyBytes, err := x509.ParsePKCS8PrivateKey(block.Bytes)
		if err != nil {
			return nil, fmt.Errorf("failed to parse PKCS8 private key: %w", err)
		}
		key = keyBytes
	}

	ecdsaKey, ok := key.(*ecdsa.PrivateKey)
	if !ok {
		return nil, fmt.Errorf("parsed key is not an ECDSA private key")
	}
	return ecdsaKey, nil
}

// encodePEMKey encodes an ECDSA private key into PEM format.
func encodePEMKey(key *ecdsa.PrivateKey) ([]byte, error) {
	keyBytes, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal private key: %w", err)
	}
	block := &pem.Block{
		Type:  "PRIVATE KEY",
		Bytes: keyBytes,
	}
	return pem.EncodeToMemory(block), nil
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// SetAppProxy sets the AppProxy value for the certificate.
func (cm *CertManager) SetAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// SetIdentifierUri sets the IdentifierUri value for the certificate.
func (cm *CertManager) SetIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// GetIdentifierUri returns the IdentifierUri value.
func (cm *CertManager) GetIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// GetAppProxy returns the AppProxy value.
func (cm *CertManager) GetAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// GetNodeCertificatePEM returns the node's certificate in PEM format.
func (cm *CertManager) GetNodeCertificatePEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.nodeCert == nil {
		return nil, fmt.Errorf("node certificate is not available")
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cm.nodeCert.Raw}), nil
}

// GetNodePrivateKeyPEM returns the node's private key in PEM format.
func (cm *CertManager) GetNodePrivateKeyPEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.nodeKey == nil {
		return nil, fmt.Errorf("node private key is not available")
	}
	return encodePEMKey(cm.nodeKey)
}

// GetCACertificatePEM returns the CA's certificate in PEM format.
func (cm *CertManager) GetCACertificatePEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.caCert == nil {
		return nil, fmt.Errorf("CA certificate is not available")
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cm.caCert.Raw}), nil
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// parsePEMCert parses a PEM encoded certificate.
func parsePEMCert(pemData []byte) (*x509.Certificate, error) {
	block, _ := pem.Decode(pemData)
	if block == nil || block.Type != "CERTIFICATE" {
		return nil, fmt.Errorf("failed to decode PEM block containing certificate")
	}
	cert, err := x509.ParseCertificate(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed to parse certificate: %w", err)
	}
	return cert, nil
}

// parsePEMKey parses a PEM encoded ECDSA private key.
func parsePEMKey(pemData []byte) (*ecdsa.PrivateKey, error) {
	block, _ := pem.Decode(pemData)
	if block == nil || (block.Type != "PRIVATE KEY" && block.Type != "ECDSA PRIVATE KEY") {
		return nil, fmt.Errorf("failed to decode PEM block containing private key")
	}

	key, err := x509.ParsePKCS8PrivateKey(block.Bytes)
	if err != nil {
		// Try parsing as PKCS8 if PKCS1 fails
		keyBytes, pkcs8Err := x509.ParsePKCS8PrivateKey(block.Bytes)
		if pkcs8Err != nil {
			// Try parsing as ECDSA private key directly if PKCS8 fails
			ecdsaKey, ecdsaErr := x509.ParseECPrivateKey(block.Bytes)
			if ecdsaErr != nil {
				return nil, fmt.Errorf("failed to parse private key (PKCS8 error: %v, ECDSA error: %v)", pkcs8Err, ecdsaErr)
			}
			return ecdsaKey, nil
		}
		key = keyBytes
	}

	ecdsaKey, ok := key.(*ecdsa.PrivateKey)
	if !ok {
		return nil, fmt.Errorf("parsed key is not an ECDSA private key")
	}
	return ecdsaKey, nil
}

// encodePEMKey encodes an ECDSA private key into PEM format.
func encodePEMKey(key *ecdsa.PrivateKey) ([]byte, error) {
	keyBytes, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal private key: %w", err)
	}
	block := &pem.Block{
		Type:  "PRIVATE KEY",
		Bytes: keyBytes,
	}
	return pem.EncodeToMemory(block), nil
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// RenewNodeCertificate renews the node's certificate if it's expired or expiring soon.
func (cm *CertManager) RenewNodeCertificate() error {
	cm.mu.Lock()
	defer cm.mu.Unlock()

	if cm.nodeCert == nil || cm.nodeKey == nil || cm.caCert == nil || cm.caKey == nil {
		return fmt.Errorf("cannot renew certificate: missing required components (node cert/key or CA cert/key)")
	}

	now := time.Now()
	// Check if renewal is needed (expired or expiring within 30 days)
	if !now.After(cm.nodeCert.NotAfter) && !now.AddDate(0, 0, 30).After(cm.nodeCert.NotAfter) {
		fmt.Println("Node certificate is still valid. Renewal not required.")
		return nil
	}

	fmt.Printf("Renewing node certificate for %s...\n", cm.nodeID)
	newNodeCert, newNodeKey, err := cm.generateNodeCert(cm.caCert, cm.caKey)
	if err != nil {
		return fmt.Errorf("failed to generate new node certificate: %w", err)
	}

	cm.nodeCert = newNodeCert
	cm.nodeKey = newNodeKey

	if err := cm.saveCertKeyPair(cm.nodeCertPath, cm.nodeKeyPath, cm.nodeCert, cm.nodeKey); err != nil {
		return fmt.Errorf("failed to save renewed node certificate: %w", err)
	}

	cm.checkCertExpiry() // Update status after renewal
	fmt.Printf("Node certificate for %s renewed successfully. New expiry: %s\n", cm.nodeID, cm.activeCertExpiryDate.String())
	return nil
}

// checkCertExpiry checks the expiry status of the node certificate and updates the status.
func (cm *CertManager) checkCertExpiry() {
	cm.mu.Lock()
	defer cm.mu.Unlock()

	if cm.nodeCert == nil {
		cm.certExpiryStatus = "Not Available"
		cm.activeCertExpiryDate = time.Time{}
		return
	}

	now := time.Now()
	if now.After(cm.nodeCert.NotAfter) {
		cm.certExpiryStatus = "Expired"
		cm.activeCertExpiryDate = cm.nodeCert.NotAfter
	} else if now.AddDate(0, 0, 30).After(cm.nodeCert.NotAfter) { // Within 30 days of expiry
		cm.certExpiryStatus = "Expiring Soon"
		cm.activeCertExpiryDate = cm.nodeCert.NotAfter
	} else {
		cm.certExpiryStatus = "Valid"
		cm.activeCertExpiryDate = cm.nodeCert.NotAfter
	}
}

// GetNodeCertificatePEM returns the node's certificate in PEM format.
func (cm *CertManager) GetNodeCertificatePEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.nodeCert == nil {
		return nil, fmt.Errorf("node certificate is not available")
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cm.nodeCert.Raw}), nil
}

// GetNodePrivateKeyPEM returns the node's private key in PEM format.
func (cm *CertManager) GetNodePrivateKeyPEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.nodeKey == nil {
		return nil, fmt.Errorf("node private key is not available")
	}
	return encodePEMKey(cm.nodeKey)
}

// GetCACertificatePEM returns the CA's certificate in PEM format.
func (cm *CertManager) GetCACertificatePEM() ([]byte, error) {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	if cm.caCert == nil {
		return nil, fmt.Errorf("CA certificate is not available")
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cm.caCert.Raw}), nil
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// Helper function to get the locality for the node certificate.
func (cm *CertManager) getNodeLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// Helper function to get the validity years for certificates.
func (cm *CertManager) getNodeValidityYears() int {
	return cm.validityYears
}

// Helper function to get the key size in bits.
func (cm *CertManager) getNodeKeySizeBits() int {
	return cm.keySizeBits
}

// Helper function to get the curve type.
func (cm *CertManager) getNodeCurveType() elliptic.Curve {
	return cm.curveType
}

// Helper function to get the CA certificate path.
func (cm *CertManager) getCaCertPath() string {
	return cm.caCertPath
}

// Helper function to get the CA key path.
func (cm *CertManager) getCaKeyPath() string {
	return cm.caKeyPath
}

// Helper function to get the node certificate path.
func (cm *CertManager) getNodeCertPath() string {
	return cm.nodeCertPath
}

// Helper function to get the node key path.
func (cm *CertManager) getNodeKeyPath() string {
	return cm.nodeKeyPath
}

// Helper function to get the AppProxy value.
func (cm *CertManager) getAppProxy() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.appProxy
}

// Helper function to get the IdentifierUri value.
func (cm *CertManager) getIdentifierUri() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.identifierUri
}

// Helper function to set the AppProxy value.
func (cm *CertManager) setAppProxy(proxy string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.appProxy = proxy
}

// Helper function to set the IdentifierUri value.
func (cm *CertManager) setIdentifierUri(uri string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.identifierUri = uri
}

// Helper function to get the CA certificate.
func (cm *CertManager) getCaCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caCert
}

// Helper function to get the CA private key.
func (cm *CertManager) getCaKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.caKey
}

// Helper function to get the node certificate.
func (cm *CertManager) getNodeCert() *x509.Certificate {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeCert
}

// Helper function to get the node private key.
func (cm *CertManager) getNodeKey() *ecdsa.PrivateKey {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.nodeKey
}

// Helper function to set the node certificate.
func (cm *CertManager) setNodeCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeCert = cert
}

// Helper function to set the node private key.
func (cm *CertManager) setNodeKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.nodeKey = key
}

// Helper function to set the CA certificate.
func (cm *CertManager) setCaCert(cert *x509.Certificate) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caCert = cert
}

// Helper function to set the CA private key.
func (cm *CertManager) setCaKey(key *ecdsa.PrivateKey) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.caKey = key
}

// Helper function to set the certificate expiry status.
func (cm *CertManager) setCertExpiryStatus(status string) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.certExpiryStatus = status
}

// Helper function to set the active certificate expiry date.
func (cm *CertManager) setActiveCertExpiryDate(date time.Time) {
	cm.mu.Lock()
	defer cm.mu.Unlock()
	cm.activeCertExpiryDate = date
}

// GetNodeID returns the unique identifier for the Sovereign Node.
func (cm *CertManager) GetNodeID() string {
	return cm.nodeID
}

// GetCommonName returns the common name configured for the node certificate.
func (cm *CertManager) GetCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// GetOrganization returns the organization name configured for the node certificate.
func (cm *CertManager) GetOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// GetCountry returns the country configured for the node certificate.
func (cm *CertManager) GetCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// GetProvince returns the province configured for the node certificate.
func (cm *CertManager) GetProvince() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.province
}

// GetLocality returns the locality configured for the node certificate.
func (cm *CertManager) GetLocality() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.locality
}

// GetValidityYears returns the validity period in years for certificates.
func (cm *CertManager) GetValidityYears() int {
	return cm.validityYears
}

// GetKeySizeBits returns the key size in bits for generated keys.
func (cm *CertManager) GetKeySizeBits() int {
	return cm.keySizeBits
}

// GetCurveType returns the elliptic curve type used for key generation.
func (cm *CertManager) GetCurveType() elliptic.Curve {
	return cm.curveType
}

// GetCAKeyPairPaths returns the file paths for the CA certificate and key.
func (cm *CertManager) GetCAKeyPairPaths() (certPath, keyPath string) {
	return cm.caCertPath, cm.caKeyPath
}

// GetNodeKeyPairPaths returns the file paths for the node certificate and key.
func (cm *CertManager) GetNodeKeyPairPaths() (certPath, keyPath string) {
	return cm.nodeCertPath, cm.nodeKeyPath
}

// GenerateNewNodeCertificate generates a new node certificate and replaces the existing one.
// This is typically used for renewal or re-issuance.
func (cm *CertManager) GenerateNewNodeCertificate() error {
	return cm.RenewNodeCertificate()
}

// Helper function to generate a random serial number.
func generateSerialNumber() (*big.Int, error) {
	serialNumberLimit := new(big.Int).Lsh(big.NewInt(1), 128)
	serialNumber, err := rand.Int(rand.Reader, serialNumberLimit)
	if err != nil {
		return nil, fmt.Errorf("failed to generate serial number: %w", err)
	}
	return serialNumber, nil
}

// Helper function to create a new ECDSA private key.
func createECDSAKey(curve elliptic.Curve) (*ecdsa.PrivateKey, error) {
	privateKey, err := ecdsa.GenerateKey(curve, rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("failed to generate ECDSA private key: %w", err)
	}
	return privateKey, nil
}

// Helper function to create a new x509 certificate template.
func createCertTemplate(serialNumber *big.Int, subject pkix.Name, notBefore, notAfter time.Time, keyUsage x509.KeyUsage, extKeyUsage []x509.ExtKeyUsage, isCA bool, maxPathLen int, policyOIDs []int) x509.Certificate {
	return x509.Certificate{
		SerialNumber:          serialNumber,
		Subject:               subject,
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              keyUsage,
		ExtKeyUsage:           extKeyUsage,
		IsCA:                  isCA,
		BasicConstraintsValid: true,
		MaxPathLen:            maxPathLen,
		PolicyIdentifiers:     []pkix.AlgorithmIdentifier{{OID: policyOIDs}},
	}
}

// Helper function to add SANs to a certificate template.
func addSANsToTemplate(template *x509.Certificate, ipAddresses []net.IP, dnsNames []string, uris []string) {
	template.IPAddresses = append(template.IPAddresses, ipAddresses...)
	template.DNSNames = append(template.DNSNames, dnsNames...)
	template.URIs = append(template.URIs, uris...)
}

// Helper function to get the current node ID.
func (cm *CertManager) getNodeID() string {
	return cm.nodeID
}

// Helper function to get the common name for the node certificate.
func (cm *CertManager) getNodeCommonName() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.commonName
}

// Helper function to get the organization for the node certificate.
func (cm *CertManager) getNodeOrganization() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.organization
}

// Helper function to get the country for the node certificate.
func (cm *CertManager) getNodeCountry() string {
	cm.mu.RLock()
	defer cm.mu.RUnlock()
	return cm.country
}

// Helper function to get the province for the node certificate.
func (cm *CertManager) getNodeProvince() string {
	cm.mu.RL