package integration

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/SaveAmerica/SaveAmerica/models"
	"github.com/SaveAmerica/SaveAmerica/services/api"
)

func TestVoterVerification_BackEndCompromise(t *testing.T) {
	// Setup the API server
	server := httptest.NewServer(api.NewRouter())
	defer server.Close()

	// Test Case 1: Valid DPOC (REAL ID)
	t.Run("Valid REAL ID", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "valid-real-id-123",
			"dpoc": map[string]interface{}{
				"type": "REAL_ID",
				"details": map[string]interface{}{
					"citizenMarked": true,
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusOK, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.True(t, response.IsVerified)
		assert.Equal(t, "Citizenship verified via REAL ID.", response.Message)
	})

	// Test Case 2: Valid DPOC (US Passport)
	t.Run("Valid US Passport", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "valid-passport-456",
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					"passportNumber": "P123456789",
					"expirationDate": "2030-01-01",
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusOK, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.True(t, response.IsVerified)
		assert.Equal(t, "Citizenship verified via US Passport.", response.Message)
	})

	// Test Case 3: Valid DPOC (Military ID + Birth Record)
	t.Run("Valid Military ID + Birth Record", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "valid-military-789",
			"dpoc": map[string]interface{}{
				"type": "MILITARY_ID_PLUS_BIRTH_RECORD",
				"details": map[string]interface{}{
					"militaryID": "MIL7890",
					"birthRecord": map[string]interface{}{
						"state": "CA",
						"date":  "1990-05-15",
					},
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusOK, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.True(t, response.IsVerified)
		assert.Equal(t, "Citizenship verified via Military ID and Birth Record.", response.Message)
	})

	// Test Case 4: Valid DPOC (KIC American Indian Card)
	t.Run("Valid KIC Card", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "valid-kic-101",
			"dpoc": map[string]interface{}{
				"type": "AMERICAN_INDIAN_CARD_KIC",
				"details": map[string]interface{}{
					"cardID": "KIC98765",
					"nfcScanResult": "success",
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusOK, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.True(t, response.IsVerified)
		assert.Equal(t, "Citizenship verified via KIC Card.", response.Message)
	})

	// Test Case 5: Invalid DPOC (Missing details)
	t.Run("Invalid DPOC - Missing Details", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "invalid-dpoc-missing",
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					// Missing passportNumber and expirationDate
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "missing required details")
	})

	// Test Case 6: Invalid DPOC (Expired Passport)
	t.Run("Invalid DPOC - Expired Passport", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "invalid-dpoc-expired",
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					"passportNumber": "P987654321",
					"expirationDate": "2020-01-01", // Expired date
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "expired")
	})

	// Test Case 7: Invalid DPOC (Unknown Type)
	t.Run("Invalid DPOC - Unknown Type", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "invalid-dpoc-unknown",
			"dpoc": map[string]interface{}{
				"type": "UNKNOWN_DOCUMENT",
				"details": map[string]interface{}{},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "unsupported DPOC type")
	})

	// Test Case 8: Missing Voter ID
	t.Run("Missing Voter ID", func(t *testing.T) {
		payload := map[string]interface{}{
			// Missing voterID
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					"passportNumber": "P111111111",
					"expirationDate": "2030-01-01",
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "voterID is required")
	})

	// Test Case 9: Missing DPOC
	t.Run("Missing DPOC", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "missing-dpoc",
			// Missing dpoc
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "dpoc is required")
	})

	// Test Case 10: Back-end verification success (simulated)
	t.Run("Back-end Verification Success", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "backend-verify-success",
			"dpoc": map[string]interface{}{
				"type": "REAL_ID",
				"details": map[string]interface{}{
					"citizenMarked": true,
				},
			},
			"requestBackEndVerification": true, // Trigger back-end verification
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusOK, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.True(t, response.IsVerified)
		assert.Equal(t, "Citizenship verified via REAL ID and confirmed by back-end databases.", response.Message)
	})

	// Test Case 11: Back-end verification failure (simulated)
	t.Run("Back-end Verification Failure", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "backend-verify-failure",
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					"passportNumber": "P999999999",
					"expirationDate": "2030-01-01",
				},
			},
			"requestBackEndVerification": true, // Trigger back-end verification
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "back-end verification failed")
	})
}

func TestVoterVerification_DPOCProcessing(t *testing.T) {
	// Setup the API server
	server := httptest.NewServer(api.NewRouter())
	defer server.Close()

	// Test Case 1: DPOC processing for REAL ID with missing details
	t.Run("DPOC Processing - REAL ID Missing Details", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-realid-missing",
			"dpoc": map[string]interface{}{
				"type": "REAL_ID",
				"details": map[string]interface{}{
					// citizenMarked is missing
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "citizenMarked is required for REAL_ID")
	})

	// Test Case 2: DPOC processing for US Passport with invalid expiration date
	t.Run("DPOC Processing - US Passport Invalid Expiration", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-passport-invalid-exp",
			"dpoc": map[string]interface{}{
				"type": "US_PASSPORT",
				"details": map[string]interface{}{
					"passportNumber": "P11223344",
					"expirationDate": "invalid-date", // Invalid date format
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "invalid expiration date format")
	})

	// Test Case 3: DPOC processing for Military ID + Birth Record with missing birth record details
	t.Run("DPOC Processing - Military ID Missing Birth Record", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-military-missing-birth",
			"dpoc": map[string]interface{}{
				"type": "MILITARY_ID_PLUS_BIRTH_RECORD",
				"details": map[string]interface{}{
					"militaryID": "MIL12345",
					// birthRecord details are missing
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "birthRecord details are required for MILITARY_ID_PLUS_BIRTH_RECORD")
	})

	// Test Case 4: DPOC processing for KIC Card with failed NFC scan
	t.Run("DPOC Processing - KIC Card NFC Failure", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-kic-nfc-fail",
			"dpoc": map[string]interface{}{
				"type": "AMERICAN_INDIAN_CARD_KIC",
				"details": map[string]interface{}{
					"cardID": "KIC11223",
					"nfcScanResult": "failed", // Simulate NFC scan failure
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "KIC Card NFC scan failed")
	})

	// Test Case 5: DPOC processing for Military ID + Birth Record with missing birth record state
	t.Run("DPOC Processing - Military ID Missing Birth Record State", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-military-missing-state",
			"dpoc": map[string]interface{}{
				"type": "MILITARY_ID_PLUS_BIRTH_RECORD",
				"details": map[string]interface{}{
					"militaryID": "MIL67890",
					"birthRecord": map[string]interface{}{
						// state is missing
						"date": "1995-10-20",
					},
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "state is required for birthRecord")
	})

	// Test Case 6: DPOC processing for REAL ID with citizenMarked as false
	t.Run("DPOC Processing - REAL ID Citizen Marked False", func(t *testing.T) {
		payload := map[string]interface{}{
			"voterID": "dpoc-realid-false",
			"dpoc": map[string]interface{}{
				"type": "REAL_ID",
				"details": map[string]interface{}{
					"citizenMarked": false, // Citizen mark is false
				},
			},
		}
		requestBody, err := json.Marshal(payload)
		require.NoError(t, err)

		req, err := http.NewRequest("POST", server.URL+"/api/voter/verify", bytes.NewBuffer(requestBody))
		require.NoError(t, err)
		req.Header.Set("Content-Type", "application/json")

		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()

		assert.Equal(t, http.StatusBadRequest, resp.StatusCode)

		var response models.VerificationResponse
		err = json.NewDecoder(resp.Body).Decode(&response)
		require.NoError(t, err)
		assert.False(t, response.IsVerified)
		assert.Contains(t, response.Message, "REAL_ID must have citizenMarked as true")
	})
}