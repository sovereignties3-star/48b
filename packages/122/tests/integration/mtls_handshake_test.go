package integration

import (
	"crypto/tls"
	"fmt"
	"net"
	"testing"
	"time"
)

// TestMtlsHandshake_StatutoryRequirementForTruth simulates and verifies mTLS 1.3 handshakes
// to ensure they meet the "Statutory Requirement for Truth" as defined in the Save America Act.
// This test assumes a running server that requires and validates client certificates.
func TestMtlsHandshake_StatutoryRequirementForTruth(t *testing.T) {
	// --- Configuration ---
	// Replace with the actual server address and port that requires mTLS.
	serverAddr := "localhost:8443"

	// Load the client certificate and private key.
	// In a real scenario, these would be securely managed.
	// For testing, we might use self-signed certificates or certificates from a test CA.
	clientCert, err := tls.LoadX509KeyPair("testdata/client.crt", "testdata/client.key")
	if err != nil {
		t.Fatalf("Failed to load client certificate and key: %v", err)
	}

	// Configure the TLS client.
	// In a production environment, the RootCAs would be properly configured
	// to trust the CA that issued the server's certificate.
	tlsConfig := &tls.Config{
		Certificates: []tls.Certificate{clientCert},
		// InsecureSkipVerify: true, // WARNING: Only for testing with self-signed certs. Remove for production.
		ServerName: "localhost", // Should match the server's certificate CN or SAN.
		MinVersion: tls.VersionTLS13,
	}

	// --- Test Execution ---
	t.Run("Successful mTLS Handshake", func(t *testing.T) {
		conn, err := tls.DialWithDialer(&net.Dialer{Timeout: 5 * time.Second}, "tcp", serverAddr, tlsConfig)
		if err != nil {
			t.Fatalf("Failed to establish mTLS connection: %v", err)
		}
		defer conn.Close()

		// Verify the connection is established and the handshake was successful.
		// A successful handshake implies the server validated the client certificate.
		// The tls.Conn object implicitly confirms a successful handshake upon creation.
		// We can also check the peer certificates if needed, but for basic handshake success,
		// the absence of an error is sufficient.

		// Optionally, send a small amount of data to ensure the connection is active.
		_, err = conn.Write([]byte("hello"))
		if err != nil {
			t.Fatalf("Failed to write to connection: %v", err)
		}

		// Optionally, read a response from the server.
		// buffer := make([]byte, 1024)
		// _, err = conn.Read(buffer)
		// if err != nil {
		// 	t.Fatalf("Failed to read from connection: %v", err)
		// }

		// If we reach here without error, the mTLS handshake was successful.
		t.Log("mTLS handshake successful, connection established.")
	})

	t.Run("Failed mTLS Handshake - Invalid Certificate", func(t *testing.T) {
		// Create a TLS config with a client certificate that should be invalid
		// (e.g., expired, wrong CA, or revoked).
		invalidCert, err := tls.LoadX509KeyPair("testdata/invalid_client.crt", "testdata/invalid_client.key")
		if err != nil {
			t.Skipf("Skipping test: Failed to load invalid client certificate: %v", err)
		}

		invalidTlsConfig := &tls.Config{
			Certificates: []tls.Certificate{invalidCert},
			ServerName:   "localhost",
			MinVersion:   tls.VersionTLS13,
		}

		conn, err := tls.DialWithDialer(&net.Dialer{Timeout: 5 * time.Second}, "tcp", serverAddr, invalidTlsConfig)
		if err == nil {
			conn.Close() // Close if somehow connected
			t.Fatalf("Expected mTLS handshake to fail with invalid certificate, but it succeeded.")
		}

		// Check if the error indicates a certificate validation failure.
		// The exact error message might vary, so checking for specific substrings is common.
		expectedErrorSubstring := "certificate required" // Or similar, depending on server implementation
		if !strings.Contains(err.Error(), expectedErrorSubstring) && !strings.Contains(err.Error(), "certificate verify error") {
			t.Errorf("Expected mTLS handshake failure due to certificate validation, but got error: %v", err)
		}

		t.Logf("mTLS handshake correctly failed with invalid certificate: %v", err)
	})

	t.Run("Failed mTLS Handshake - Missing Certificate", func(t *testing.T) {
		// Create a TLS config without a client certificate.
		missingTlsConfig := &tls.Config{
			ServerName: "localhost",
			MinVersion: tls.VersionTLS13,
		}

		conn, err := tls.DialWithDialer(&net.Dialer{Timeout: 5 * time.Second}, "tcp", serverAddr, missingTlsConfig)
		if err == nil {
			conn.Close() // Close if somehow connected
			t.Fatalf("Expected mTLS handshake to fail without a client certificate, but it succeeded.")
		}

		// Check if the error indicates a missing certificate requirement.
		expectedErrorSubstring := "certificate required" // Or similar, depending on server implementation
		if !strings.Contains(err.Error(), expectedErrorSubstring) {
			t.Errorf("Expected mTLS handshake failure due to missing certificate, but got error: %v", err)
		}

		t.Logf("mTLS handshake correctly failed due to missing certificate: %v", err)
	})

	// Add more test cases as needed, e.g., testing certificate expiration,
	// incorrect hostname verification, etc.
}

// Helper function to create dummy certificate files for testing if they don't exist.
// In a real test suite, these would be generated by a test CA.
func createDummyCerts() {
	// This is a placeholder. Real certificate generation is complex and requires a CA.
	// For a true integration test, you would need a setup that provides valid
	// server and client certificates signed by a trusted CA.
	// Example:
	// os.MkdirAll("testdata", 0755)
	// ioutil.WriteFile("testdata/client.crt", []byte("-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----"), 0644)
	// ioutil.WriteFile("testdata/client.key", []byte("-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"), 0600)
	// ioutil.WriteFile("testdata/invalid_client.crt", []byte("-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----"), 0644)
	// ioutil.WriteFile("testdata/invalid_client.key", []byte("-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"), 0600)
}

// Ensure testdata directory and dummy certs exist before running tests.
// This setup part would typically be handled by a test setup function or CI/CD pipeline.
func init() {
	// createDummyCerts() // Uncomment and implement if you need to generate dummy certs for local testing.
}

// Note: This test requires a server running at 'localhost:8443' that is configured
// to require and validate client certificates using mTLS 1.3.
// The server's certificate must be trusted by the client's trust store, or
// tlsConfig.RootCAs must be configured appropriately if not using system trust.
// The client certificate provided must be valid and trusted by the server.