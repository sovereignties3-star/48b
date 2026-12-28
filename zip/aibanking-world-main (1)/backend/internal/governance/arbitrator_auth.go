package governance

import (
	"context"
	"fmt"
	"net/http"
	"strings"

	"github.com/golang-jwt/jwt/v5"
)

// Define custom error types for clarity
var (
	ErrMissingAuthHeader = fmt.Errorf("missing Authorization header")
	ErrInvalidAuthHeader = fmt.Errorf("invalid Authorization header format")
	ErrInvalidToken      = fmt.Errorf("invalid or expired token")
	ErrUnauthorizedRole  = fmt.Errorf("user does not have the required role")
)

// contextKey is a private type to prevent collisions with context keys defined in other packages.
type contextKey string

const (
	// UserContextKey is the key used to store user information in the context.
	UserContextKey contextKey = "user"
)

// User represents the authenticated user with their roles.
type User struct {
	Username string
	Roles    []string
}

// ArbitratorAuthMiddleware creates middleware to authenticate and authorize requests for The Sovereign Technical Arbitrator.
// It expects a JWT token in the Authorization header with the format "Bearer <token>".
// The token must contain a "roles" claim which is a slice of strings.
// The middleware checks if the "roles" claim includes "sovereign_technical_arbitrator".
func ArbitratorAuthMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, ErrMissingAuthHeader.Error(), http.StatusUnauthorized)
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			http.Error(w, ErrInvalidAuthHeader.Error(), http.StatusUnauthorized)
			return
		}

		tokenString := parts[1]

		// TODO: Replace with actual JWT validation logic, including signature verification,
		// issuer validation, expiration check, and audience validation.
		// For demonstration purposes, we'll parse the claims assuming a valid token structure.
		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			// In a real application, you would use a secret key or public key to verify the signature.
			// For this example, we'll assume the signature is valid and just parse the claims.
			// Example: return []byte("your-secret-key"), nil
			return jwt.Unverifiable, nil // Do not verify signature in this mock example
		})

		if err != nil {
			// Handle parsing errors, which might indicate an invalid token format or structure.
			// Note: jwt.Parse can return errors for invalid signatures if a verification key is provided.
			// Since we are not verifying the signature here, this error might be less common unless
			// the token string itself is malformed.
			http.Error(w, fmt.Sprintf("%s: %v", ErrInvalidToken.Error(), err), http.StatusUnauthorized)
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			http.Error(w, ErrInvalidToken.Error(), http.StatusUnauthorized)
			return
		}

		// Check for the "roles" claim
		rolesClaim, ok := claims["roles"].([]interface{})
		if !ok {
			http.Error(w, fmt.Sprintf("%s: 'roles' claim missing or not an array", ErrInvalidToken.Error()), http.StatusUnauthorized)
			return
		}

		var userRoles []string
		for _, role := range rolesClaim {
			if roleStr, ok := role.(string); ok {
				userRoles = append(userRoles, roleStr)
			}
		}

		// Check if the user has the required role
		hasArbitratorRole := false
		for _, role := range userRoles {
			if role == "sovereign_technical_arbitrator" {
				hasArbitratorRole = true
				break
			}
		}

		if !hasArbitratorRole {
			http.Error(w, ErrUnauthorizedRole.Error(), http.StatusForbidden)
			return
		}

		// Attach user information to the request context
		user := &User{
			Username: claims["sub"].(string), // Assuming 'sub' claim holds the username
			Roles:    userRoles,
		}
		ctx := context.WithValue(r.Context(), UserContextKey, user)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// GetUserFromContext retrieves the User object from the request context.
// It should be called after the ArbitratorAuthMiddleware has run.
func GetUserFromContext(ctx context.Context) (*User, bool) {
	user, ok := ctx.Value(UserContextKey).(*User)
	return user, ok
}