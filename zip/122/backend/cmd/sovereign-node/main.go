package main

import (
	"crypto/tls"
	"fmt"
	"log"
	"net"
	"os"
	"os/signal"
	"syscall"

	"github.com/spf13/viper"
)

// Mock implementation for Sovereign Ledger interaction
type SovereignLedgerClient struct{}

func (slc *SovereignLedgerClient) SubmitTransaction(txData []byte) error {
	log.Printf("Submitting transaction to Sovereign Ledger: %s", string(txData))
	// In a real implementation, this would interact with the Sovereign Ledger.
	return nil
}

func main() {
	// Load configuration
	viper.SetConfigName("config") // name of config file (without extension)
	viper.SetConfigType("yaml")   // REQUIRED if the config file has the extension in the name
	viper.AddConfigPath(".")      // optionally look for config in the working directory
	err := viper.ReadInConfig()   // Find and read the config file
	if err != nil {
		log.Fatalf("Fatal error config file: %s \n", err)
	}

	// Initialize Sovereign Ledger Client
	ledgerClient := &SovereignLedgerClient{}

	// Load TLS certificates and key
	certPath := viper.GetString("tls.certPath")
	keyPath := viper.GetString("tls.keyPath")

	cert, err := tls.LoadX509KeyPair(certPath, keyPath)
	if err != nil {
		log.Fatalf("Failed to load key pair: %v", err)
	}

	// Configure TLS settings
	tlsConfig := &tls.Config{
		Certificates: []tls.Certificate{cert},
		// In a real mTLS scenario, you would also configure ClientCAs
		// to verify the client's certificate. For this example, we'll
		// assume a simplified server-side mTLS setup.
		// ClientAuth: tls.RequireAndVerifyClientCert,
		// ClientCAs: caCertPool,
	}

	// Get server address from config
	listenAddr := viper.GetString("server.listenAddr")
	if listenAddr == "" {
		listenAddr = ":8443" // Default to port 8443 if not specified
	}

	// Create TCP listener
	tcpListener, err := net.Listen("tcp", listenAddr)
	if err != nil {
		log.Fatalf("Failed to listen: %v", err)
	}
	defer tcpListener.Close()

	log.Printf("Sovereign Node starting on %s", listenAddr)

	// Create TLS listener
	tlsListener := tls.NewListener(tcpListener, tlsConfig)
	defer tlsListener.Close()

	// Channel to signal shutdown
	stopChan := make(chan os.Signal, 1)
	signal.Notify(stopChan, syscall.SIGINT, syscall.SIGTERM)

	// Accept incoming connections in a loop
	go func() {
		for {
			conn, err := tlsListener.Accept()
			if err != nil {
				// If the listener is closed, Accept will return an error.
				// Check if it's a listener closing error to exit gracefully.
				if ne, ok := err.(net.Error); ok && ne.Temporary() {
					log.Printf("Temporary Accept error: %v", err)
					continue
				}
				// If the listener is closed, exit the goroutine.
				select {
				case <-stopChan:
					return
				default:
					log.Printf("Accept error: %v", err)
					return
				}
			}

			// Handle connection in a new goroutine
			go handleConnection(conn, ledgerClient)
		}
	}()

	// Wait for shutdown signal
	<-stopChan
	log.Println("Shutting down Sovereign Node...")

	// Clean up resources if necessary
	// For example, closing any active connections or flushing data.

	log.Println("Sovereign Node stopped.")
}

func handleConnection(conn net.Conn, ledgerClient *SovereignLedgerClient) {
	defer conn.Close()

	log.Printf("New connection from %s", conn.RemoteAddr())

	// In a real mTLS scenario, conn.(*tls.Conn).ConnectionState() would provide
	// details about the verified client certificate.
	// For this example, we'll assume the connection is authenticated.

	// Read data from the connection
	buffer := make([]byte, 1024)
	n, err := conn.Read(buffer)
	if err != nil {
		log.Printf("Error reading from connection: %v", err)
		return
	}

	receivedData := buffer[:n]
	log.Printf("Received data from %s: %s", conn.RemoteAddr(), string(receivedData))

	// Process the data (e.g., submit to Sovereign Ledger)
	err = ledgerClient.SubmitTransaction(receivedData)
	if err != nil {
		log.Printf("Error submitting transaction: %v", err)
		// Optionally send an error response back to the client
		conn.Write([]byte("Error processing transaction\n"))
		return
	}

	// Send a response back to the client
	response := fmt.Sprintf("Transaction accepted: %s\n", string(receivedData))
	_, err = conn.Write([]byte(response))
	if err != nil {
		log.Printf("Error writing response: %v", err)
	}
}