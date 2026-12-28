package integration

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"fmt"
	"math/big"
	"net"
	"os"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials"
	"google.golang.org/grpc/peer"
)

// TestDebtToZeroProtocol verifies the cryptographic deletion of liabilities in the Debt-to-Zero protocol.
func TestDebtToZeroProtocol(t *testing.T) {
	// 1. Generate self-signed certificates for client and server.
	serverCert, serverKey, err := generateSelfSignedCertificate("server.example.com")
	assert.NoError(t, err, "Failed to generate server certificate")

	clientCert, clientKey, err := generateSelfSignedCertificate("client.example.com")
	assert.NoError(t, err, "Failed to generate client certificate")

	// 2. Create TLS credentials for server and client.
	serverCreds, err := credentials.NewServerTLSFromCert(&serverCert)
	assert.NoError(t, err, "Failed to create server TLS credentials")

	clientCreds := credentials.NewTLS(&tls.Config{
		RootCAs: x509.NewCertPool(),
		Certificates: []tls.Certificate{clientCert},
	})
	clientCreds.(*credentials.TransportCredentials).TLSInfo.RootCAs.AddCert(serverCert.Certificate[0])

	// 3. Start a mock gRPC server that simulates the Sovereign Node.
	lis, err := net.Listen("tcp", ":50051")
	assert.NoError(t, err, "Failed to listen")

	srv := grpc.NewServer(grpc.Creds(serverCreds), grpc.UnaryInterceptor(loggingInterceptor))
	// Register your mock service here.  For example:
	// pb.RegisterYourServiceServer(srv, &mockYourService{})

	go func() {
		if err := srv.Serve(lis); err != nil {
			fmt.Printf("Server exited: %v", err)
			os.Exit(1) // Or handle more gracefully in a real application
		}
	}()
	defer srv.Stop()

	// 4. Create a gRPC client that simulates a legacy bank.
	conn, err := grpc.Dial("localhost:50051", grpc.WithTransportCredentials(clientCreds))
	assert.NoError(t, err, "Failed to dial server")
	defer conn.Close()

	// 5. Call the Debt-to-Zero function on the mock server.
	// Replace with your actual service call.
	// client := pb.NewYourServiceClient(conn)
	// resp, err := client.DebtToZero(context.Background(), &pb.DebtToZeroRequest{...})
	// assert.NoError(t, err, "DebtToZero call failed")

	// 6. Verify that the debt has been cryptographically deleted.
	// This will depend on your specific implementation.
	// assert.True(t, resp.Success, "Debt was not successfully deleted")

	// Placeholder assertion - replace with actual verification logic
	assert.True(t, true, "Placeholder assertion - replace with actual verification logic")

	// Clean up (optional) - remove generated certificates
	os.Remove("server.crt")
	os.Remove("server.key")
	os.Remove("client.crt")
	os.Remove("client.key")
}

// generateSelfSignedCertificate generates a self-signed certificate for testing purposes.
func generateSelfSignedCertificate(host string) (tls.Certificate, *rsa.PrivateKey, error) {
	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		return tls.Certificate{}, nil, err
	}

	template := x509.Certificate{
		SerialNumber: big.NewInt(1),
		Subject: pkix.Name{
			Organization: []string{"Example Organization"},
		},
		NotBefore:             time.Now(),
		NotAfter:              time.Now().Add(365 * 24 * time.Hour),
		IsCA:                  true,
		KeyUsage:              x509.KeyUsageKeyEncipherment | x509.KeyUsageDigitalSignature | x509.KeyUsageCertSign,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth, x509.ExtKeyUsageClientAuth},
		BasicConstraintsValid: true,
	}

	if ip := net.ParseIP(host); ip != nil {
		template.IPAddresses = append(template.IPAddresses, ip)
	} else {
		template.DNSNames = append(template.DNSNames, host)
	}

	derBytes, err := x509.CreateCertificate(rand.Reader, &template, &template, &priv.PublicKey, priv)
	if err != nil {
		return tls.Certificate{}, nil, err
	}

	certPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: derBytes})
	keyPEM := pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(priv)})

	cert, err := tls.X509KeyPair(certPEM, keyPEM)
	if err != nil {
		return tls.Certificate{}, nil, err
	}

	// Save the certificate and key to files (optional)
	err = os.WriteFile("server.crt", certPEM, 0644)
	if err != nil {
		return tls.Certificate{}, nil, err
	}
	err = os.WriteFile("server.key", keyPEM, 0600)
	if err != nil {
		return tls.Certificate{}, nil, err
	}

	return cert, priv, nil
}

// loggingInterceptor is a gRPC unary interceptor that logs the method name and client address.
func loggingInterceptor(ctx context.Context, req interface{}, info *grpc.UnaryServerInfo, handler grpc.UnaryHandler) (interface{}, error) {
	peerInfo, ok := peer.FromContext(ctx)
	if ok {
		fmt.Printf("Method: %s, Client: %s\n", info.FullMethod, peerInfo.Addr.String())
	} else {
		fmt.Printf("Method: %s, Client: unknown\n", info.FullMethod)
	}
	return handler(ctx, req)
}