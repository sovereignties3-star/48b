package mtls

import (
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"io/ioutil"
	"net"
	"os"
	"path/filepath"
	"sync"
)

// ClientConfig holds the configuration for the mTLS client.
type ClientConfig struct {
	CertFile string // Path to the client's certificate file.
	KeyFile  string // Path to the client's private key file.
	CAFile   string // Path to the CA certificate file for server verification.
	ServerAddr string // Address of the server to connect to.
}

// ServerConfig holds the configuration for the mTLS server.
type ServerConfig struct {
	CertFile string // Path to the server's certificate file.
	KeyFile  string // Path to the server's private key file.
	CAFile   string // Path to the CA certificate file for client verification.
	ListenAddr string // Address for the server to listen on.
}

// NewClientConfig creates a new ClientConfig.
func NewClientConfig(certPath, keyPath, caPath, serverAddr string) (*ClientConfig, error) {
	if _, err := os.Stat(certPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("client certificate file not found at %s", certPath)
	}
	if _, err := os.Stat(keyPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("client private key file not found at %s", keyPath)
	}
	if _, err := os.Stat(caPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("CA certificate file not found at %s", caPath)
	}
	if serverAddr == "" {
		return nil, errors.New("server address cannot be empty")
	}

	return &ClientConfig{
		CertFile: certPath,
		KeyFile:  keyPath,
		CAFile:   caPath,
		ServerAddr: serverAddr,
	}, nil
}

// NewServerConfig creates a new ServerConfig.
func NewServerConfig(certPath, keyPath, caPath, listenAddr string) (*ServerConfig, error) {
	if _, err := os.Stat(certPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("server certificate file not found at %s", certPath)
	}
	if _, err := os.Stat(keyPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("server private key file not found at %s", keyPath)
	}
	if _, err := os.Stat(caPath); os.IsNotExist(err) {
		return nil, fmt.Errorf("CA certificate file not found at %s", caPath)
	}
	if listenAddr == "" {
		return nil, errors.New("listen address cannot be empty")
	}

	return &ServerConfig{
		CertFile: certPath,
		KeyFile:  keyPath,
		CAFile:   caPath,
		ListenAddr: listenAddr,
	}, nil
}

// LoadClientTLSConfig loads the TLS configuration for the client.
func (cfg *ClientConfig) LoadClientTLSConfig() (*tls.Config, error) {
	cert, err := tls.LoadX509KeyPair(cfg.CertFile, cfg.KeyFile)
	if err != nil {
		return nil, fmt.Errorf("failed to load client key pair: %w", err)
	}

	caCert, err := ioutil.ReadFile(cfg.CAFile)
	if err != nil {
		return nil, fmt.Errorf("failed to read CA certificate file: %w", err)
	}
	caCertPool := x509.NewCertPool()
	if !caCertPool.AppendCertsFromPEM(caCert) {
		return nil, errors.New("failed to append CA certificate to pool")
	}

	return &tls.Config{
		Certificates: []tls.Certificate{cert},
		RootCAs:      caCertPool,
		ServerName: filepath.Base(cfg.ServerAddr), // Use base name for SNI if server addr is like "host:port"
	}, nil
}

// LoadServerTLSConfig loads the TLS configuration for the server.
func (cfg *ServerConfig) LoadServerTLSConfig() (*tls.Config, error) {
	cert, err := tls.LoadX509KeyPair(cfg.CertFile, cfg.KeyFile)
	if err != nil {
		return nil, fmt.Errorf("failed to load server key pair: %w", err)
	}

	caCert, err := ioutil.ReadFile(cfg.CAFile)
	if err != nil {
		return nil, fmt.Errorf("failed to read CA certificate file: %w", err)
	}
	caCertPool := x509.NewCertPool()
	if !caCertPool.AppendCertsFromPEM(caCert) {
		return nil, errors.New("failed to append CA certificate to pool")
	}

	return &tls.Config{
		Certificates: []tls.Certificate{cert},
		ClientCAs:    caCertPool,
		ClientAuth:   tls.RequireAndVerifyClientCert,
	}, nil
}

// PerformHandshake establishes a mutual TLS connection to the server.
func PerformHandshake(cfg *ClientConfig) (*tls.Conn, error) {
	tlsConfig, err := cfg.LoadClientTLSConfig()
	if err != nil {
		return nil, fmt.Errorf("failed to load client TLS config: %w", err)
	}

	conn, err := tls.Dial("tcp", cfg.ServerAddr, tlsConfig)
	if err != nil {
		return nil, fmt.Errorf("failed to dial server with mTLS: %w", err)
	}

	// The handshake is performed implicitly by tls.Dial.
	// We can optionally verify the server's certificate chain here if needed,
	// but RootCAs in tls.Config already handle server verification.
	// The state of the connection can be checked for errors.
	if conn.ConnectionState().HandshakeState != 0 {
		return nil, errors.New("mTLS handshake failed")
	}

	return conn, nil
}

// StartServer starts an mTLS server that requires client certificate authentication.
func StartServer(cfg *ServerConfig, handler func(*tls.Conn)) (*net.Listener, error) {
	tlsConfig, err := cfg.LoadServerTLSConfig()
	if err != nil {
		return nil, fmt.Errorf("failed to load server TLS config: %w", err)
	}

	listener, err := net.Listen("tcp", cfg.ListenAddr)
	if err != nil {
		return nil, fmt.Errorf("failed to listen on %s: %w", cfg.ListenAddr, err)
	}

	tlsListener := tls.NewListener(listener, tlsConfig)

	go func() {
		for {
			conn, err := tlsListener.Accept()
			if err != nil {
				// Log the error and continue, or handle fatal errors appropriately
				fmt.Fprintf(os.Stderr, "Server accept error: %v\n", err)
				continue
			}
			// Handle the connection in a new goroutine
			go handler(conn.(*tls.Conn))
		}
	}()

	return &tlsListener, nil
}

// VerifyClientCertificate checks if the client certificate is valid and trusted.
// This is implicitly handled by tls.Config.ClientAuth and RootCAs during the handshake.
// However, you might want to add custom verification logic here if needed,
// for example, checking specific certificate attributes or revocation status beyond standard checks.
func VerifyClientCertificate(conn *tls.Conn) error {
	if conn == nil {
		return errors.New("connection is nil")
	}

	// The connection state should reflect a successful handshake.
	// The RootCAs in the server's tls.Config would have validated the client cert.
	// We can add further checks here if necessary.
	if conn.ConnectionState().HandshakeState != 0 {
		return errors.New("mTLS handshake not completed successfully")
	}

	// Example: Check if client certificate was received
	if len(conn.ConnectionState().PeerCertificates) == 0 {
		return errors.New("no client certificate presented")
	}

	// Example: Check if the client certificate is valid for client authentication
	// This is generally handled by tls.Config.ClientAuth, but can be re-verified.
	// For simplicity, we assume the handshake success implies valid client auth.

	fmt.Printf("Client certificate verified: %s\n", conn.ConnectionState().PeerCertificates[0].Subject.CommonName)
	return nil
}

// Example handler function for the server.
func HandleConnection(conn *tls.Conn) {
	defer conn.Close()

	// Verify the client certificate first
	if err := VerifyClientCertificate(conn); err != nil {
		fmt.Fprintf(os.Stderr, "Client verification failed: %v\n", err)
		return
	}

	// Proceed with communication if verification is successful
	buffer := make([]byte, 1024)
	n, err := conn.Read(buffer)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error reading from client: %v\n", err)
		return
	}

	message := string(buffer[:n])
	fmt.Printf("Received from client: %s\n", message)

	response := "Hello from the mTLS server!\n"
	_, err = conn.Write([]byte(response))
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error writing to client: %v\n", err)
		return
	}
}

// Example of how to use the client and server (for demonstration purposes)
var serverListener *net.Listener
var serverErr error
var serverWg sync.WaitGroup

func StartExampleServer(cfg *ServerConfig) {
	serverWg.Add(1)
	listener, err := StartServer(cfg, HandleConnection)
	if err != nil {
		serverErr = fmt.Errorf("failed to start mTLS server: %w", err)
		serverWg.Done()
		return
	}
	serverListener = listener
	fmt.Printf("mTLS server started on %s\n", cfg.ListenAddr)
	serverWg.Done()
}

func StopExampleServer() {
	if serverListener != nil {
		(*serverListener).Close()
		fmt.Println("mTLS server stopped.")
	}
	serverWg.Wait()
}

func StartExampleClient(cfg *ClientConfig) {
	conn, err := PerformHandshake(cfg)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Client handshake failed: %v\n", err)
		return
	}
	defer conn.Close()

	fmt.Println("mTLS handshake successful.")

	message := "Hello, mTLS server!\n"
	_, err = conn.Write([]byte(message))
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error writing to server: %v\n", err)
		return
	}

	buffer := make([]byte, 1024)
	n, err := conn.Read(buffer)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error reading from server: %v\n", err)
		return
	}

	fmt.Printf("Received from server: %s\n", string(buffer[:n]))
}