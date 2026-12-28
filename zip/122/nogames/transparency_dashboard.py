import json
import logging
from datetime import datetime
from typing import Dict, Any
from flask import Flask, jsonify, Response

app = Flask(__name__)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("TransparencyDashboard")

class SystemMonitor:
    """
    Provides a read-only interface for system operational metrics.
    Ensures compliance with transparency standards by exposing 
    non-sensitive, aggregated system health data.
    """
    def __init__(self):
        self.start_time = datetime.utcnow().isoformat()

    def get_system_status(self) -> Dict[str, Any]:
        return {
            "status": "operational",
            "timestamp": datetime.utcnow().isoformat(),
            "uptime_since": self.start_time,
            "compliance_mode": "active",
            "data_integrity": "verified",
            "governance_protocol": "standard_v1"
        }

monitor = SystemMonitor()

@app.route('/api/v1/status', methods=['GET'])
def get_status() -> Response:
    try:
        data = monitor.get_system_status()
        return jsonify(data), 200
    except Exception as e:
        logger.error(f"Status retrieval error: {str(e)}")
        return jsonify({"error": "Internal system error"}), 500

@app.route('/health', methods=['GET'])
def health_check() -> Response:
    return jsonify({"status": "healthy"}), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080)