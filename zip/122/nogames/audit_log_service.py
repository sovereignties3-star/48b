import hashlib
import json
import datetime
import threading
import os
from typing import Any, Dict, Optional

class AuditLogService:
    """
    Provides an immutable, transparent, and compliant audit trail for system decisions.
    Ensures accountability by hashing entries and maintaining a sequential log.
    """

    def __init__(self, log_file_path: str = "nogames/system_audit.log"):
        self.log_file_path = log_file_path
        self._lock = threading.Lock()
        self._ensure_log_file()

    def _ensure_log_file(self) -> None:
        if not os.path.exists(os.path.dirname(self.log_file_path)):
            os.makedirs(os.path.dirname(self.log_file_path), exist_ok=True)
        if not os.path.exists(self.log_file_path):
            with open(self.log_file_path, 'w') as f:
                f.write("")

    def _get_last_hash(self) -> str:
        try:
            with open(self.log_file_path, 'rb') as f:
                lines = f.readlines()
                if not lines:
                    return "0" * 64
                return json.loads(lines[-1].decode('utf-8'))['hash']
        except (IOError, json.JSONDecodeError, IndexError):
            return "0" * 64

    def log_decision(self, actor: str, action: str, details: Dict[str, Any]) -> str:
        """
        Records a system decision with a cryptographic link to the previous entry.
        """
        with self._lock:
            prev_hash = self._get_last_hash()
            timestamp = datetime.datetime.utcnow().isoformat()
            
            entry = {
                "timestamp": timestamp,
                "actor": actor,
                "action": action,
                "details": details,
                "prev_hash": prev_hash
            }
            
            entry_json = json.dumps(entry, sort_keys=True)
            current_hash = hashlib.sha256(entry_json.encode('utf-8')).hexdigest()
            
            final_entry = {
                "hash": current_hash,
                "data": entry
            }
            
            with open(self.log_file_path, 'a') as f:
                f.write(json.dumps(final_entry) + "\n")
            
            return current_hash

    def verify_integrity(self) -> bool:
        """
        Validates the chain of hashes to ensure no tampering has occurred.
        """
        with self._lock:
            try:
                with open(self.log_file_path, 'r') as f:
                    expected_prev_hash = "0" * 64
                    for line in f:
                        record = json.loads(line)
                        current_hash = record['hash']
                        data = record['data']
                        
                        if data['prev_hash'] != expected_prev_hash:
                            return False
                        
                        recalculated = hashlib.sha256(json.dumps(data, sort_keys=True).encode('utf-8')).hexdigest()
                        if recalculated != current_hash:
                            return False
                        
                        expected_prev_hash = current_hash
                return True
            except (IOError, json.JSONDecodeError):
                return False

    def get_audit_trail(self) -> list:
        """
        Retrieves the full audit trail for transparency.
        """
        with self._lock:
            try:
                with open(self.log_file_path, 'r') as f:
                    return [json.loads(line) for line in f]
            except (IOError, json.JSONDecodeError):
                return []