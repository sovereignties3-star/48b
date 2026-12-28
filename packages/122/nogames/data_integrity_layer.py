import hashlib
import hmac
import json
import logging
import secrets
from typing import Any, Dict, Optional
from datetime import datetime, timezone

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("DataIntegrityLayer")

class DataIntegrityLayer:
    """
    Ensures all data inputs are verified, authenticated, and compliant with 
    regulatory standards to prevent misinformation and unauthorized manipulation.
    """

    def __init__(self, secret_key: str):
        if not secret_key or len(secret_key) < 32:
            raise ValueError("A cryptographically secure key is required.")
        self._secret_key = secret_key.encode('utf-8')

    def _generate_signature(self, data: str) -> str:
        return hmac.new(self._secret_key, data.encode('utf-8'), hashlib.sha256).hexdigest()

    def verify_payload(self, payload: Dict[str, Any], signature: str) -> bool:
        """
        Verifies the integrity and authenticity of the incoming data payload.
        """
        try:
            serialized_data = json.dumps(payload, sort_keys=True)
            expected_signature = self._generate_signature(serialized_data)
            return hmac.compare_digest(expected_signature, signature)
        except (TypeError, ValueError) as e:
            logger.error(f"Integrity verification failed: {e}")
            return False

    def sanitize_input(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sanitizes input to prevent injection and ensures data conforms to 
        expected schema constraints.
        """
        sanitized = {}
        for key, value in data.items():
            if isinstance(value, str):
                sanitized[key] = value.strip()[:1024]
            elif isinstance(value, (int, float, bool)):
                sanitized[key] = value
            else:
                continue
        return sanitized

    def process_authenticated_data(self, raw_data: Dict[str, Any], signature: str) -> Optional[Dict[str, Any]]:
        """
        Main entry point for processing data. Validates signature and sanitizes content.
        """
        if not self.verify_payload(raw_data, signature):
            logger.warning("Unauthorized or corrupted data detected.")
            return None
        
        processed_data = self.sanitize_input(raw_data)
        processed_data["_verified_at"] = datetime.now(timezone.utc).isoformat()
        
        return processed_data

    @staticmethod
    def generate_nonce() -> str:
        """
        Generates a secure nonce to prevent replay attacks.
        """
        return secrets.token_hex(16)

    def validate_compliance(self, data: Dict[str, Any]) -> bool:
        """
        Ensures data does not contain prohibited content or violate 
        defined operational constraints.
        """
        prohibited_keywords = {"unauthorized_access", "system_override", "economic_manipulation"}
        for value in data.values():
            if isinstance(value, str):
                if any(keyword in value.lower() for keyword in prohibited_keywords):
                    return False
        return True