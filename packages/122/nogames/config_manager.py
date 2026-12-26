import json
import os
import logging
from datetime import datetime
from typing import Dict, Any, Optional

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class ConfigManager:
    """
    Manages application configuration with versioning and audit trails.

    This class provides a centralized way to load, save, and manage
    configuration settings. It supports versioning of configurations
    and maintains an audit log of changes.
    """

    def __init__(self, config_dir: str = "config", audit_log_file: str = "config_audit.log"):
        """
        Initializes the ConfigManager.

        Args:
            config_dir: The directory where configuration files will be stored.
            audit_log_file: The file path for the audit log.
        """
        self.config_dir = config_dir
        self.audit_log_file = audit_log_file
        self.current_config: Dict[str, Any] = {}
        self.config_file_path = os.path.join(self.config_dir, "settings.json")
        self._ensure_config_dir()
        self._load_config()
        self._initialize_audit_log()

    def _ensure_config_dir(self):
        """Ensures the configuration directory exists."""
        if not os.path.exists(self.config_dir):
            os.makedirs(self.config_dir)
            logging.info(f"Created configuration directory: {self.config_dir}")

    def _log_audit_event(self, event_type: str, details: str):
        """Logs an event to the audit trail."""
        timestamp = datetime.now().isoformat()
        log_entry = f"{timestamp} - {event_type} - {details}\n"
        try:
            with open(self.audit_log_file, "a") as f:
                f.write(log_entry)
        except IOError as e:
            logging.error(f"Failed to write to audit log file {self.audit_log_file}: {e}")

    def _initialize_audit_log(self):
        """Initializes the audit log file if it doesn't exist."""
        if not os.path.exists(self.audit_log_file):
            try:
                with open(self.audit_log_file, "w") as f:
                    f.write("Audit Log Initialized\n")
                logging.info(f"Initialized audit log file: {self.audit_log_file}")
            except IOError as e:
                logging.error(f"Failed to create audit log file {self.audit_log_file}: {e}")

    def _load_config(self):
        """Loads the current configuration from the settings file."""
        if os.path.exists(self.config_file_path):
            try:
                with open(self.config_file_path, "r") as f:
                    self.current_config = json.load(f)
                logging.info(f"Configuration loaded from {self.config_file_path}")
            except (IOError, json.JSONDecodeError) as e:
                logging.error(f"Failed to load configuration from {self.config_file_path}: {e}")
                self.current_config = {}  # Reset to empty if loading fails
        else:
            logging.warning(f"Configuration file not found at {self.config_file_path}. Starting with empty configuration.")
            self.current_config = {}

    def get_config(self, key: str, default: Optional[Any] = None) -> Any:
        """
        Retrieves a configuration value by its key.

        Args:
            key: The key of the configuration setting.
            default: The default value to return if the key is not found.

        Returns:
            The configuration value associated with the key, or the default value.
        """
        return self.current_config.get(key, default)

    def set_config(self, key: str, value: Any) -> bool:
        """
        Sets or updates a configuration value.

        Args:
            key: The key of the configuration setting.
            value: The new value for the setting.

        Returns:
            True if the configuration was successfully updated, False otherwise.
        """
        if key in self.current_config and self.current_config[key] == value:
            logging.debug(f"Configuration '{key}' already has value '{value}'. No change made.")
            return True

        old_value = self.current_config.get(key, "N/A")
        self.current_config[key] = value
        self._log_audit_event("SET_CONFIG", f"Key: '{key}', Old Value: '{old_value}', New Value: '{value}'")
        logging.info(f"Configuration '{key}' updated to '{value}'.")
        return True

    def save_config(self) -> bool:
        """
        Saves the current configuration to the settings file.

        Returns:
            True if the configuration was successfully saved, False otherwise.
        """
        try:
            with open(self.config_file_path, "w") as f:
                json.dump(self.current_config, f, indent=4)
            self._log_audit_event("SAVE_CONFIG", f"Configuration saved to {self.config_file_path}")
            logging.info(f"Configuration saved to {self.config_file_path}")
            return True
        except IOError as e:
            logging.error(f"Failed to save configuration to {self.config_file_path}: {e}")
            return False

    def load_config(self) -> bool:
        """
        Reloads the configuration from the settings file.

        Returns:
            True if the configuration was successfully reloaded, False otherwise.
        """
        self._load_config()
        self._log_audit_event("LOAD_CONFIG", f"Configuration reloaded from {self.config_file_path}")
        logging.info(f"Configuration reloaded from {self.config_file_path}")
        return True

    def get_all_config(self) -> Dict[str, Any]:
        """
        Retrieves all current configuration settings.

        Returns:
            A dictionary containing all configuration settings.
        """
        return self.current_config.copy()

    def delete_config(self, key: str) -> bool:
        """
        Deletes a configuration setting by its key.

        Args:
            key: The key of the configuration setting to delete.

        Returns:
            True if the configuration was successfully deleted, False otherwise.
        """
        if key in self.current_config:
            old_value = self.current_config.pop(key)
            self._log_audit_event("DELETE_CONFIG", f"Key: '{key}', Deleted Value: '{old_value}'")
            logging.info(f"Configuration '{key}' deleted.")
            return True
        else:
            logging.warning(f"Attempted to delete non-existent configuration key: '{key}'")
            return False

    def reset_config(self) -> bool:
        """
        Resets the configuration to an empty state.

        Returns:
            True if the configuration was successfully reset, False otherwise.
        """
        self.current_config = {}
        self._log_audit_event("RESET_CONFIG", "All configuration settings cleared.")
        logging.info("Configuration reset to empty.")
        return True

    def get_audit_log(self) -> str:
        """
        Retrieves the content of the audit log file.

        Returns:
            A string containing the audit log content, or an empty string if an error occurs.
        """
        try:
            with open(self.audit_log_file, "r") as f:
                return f.read()
        except IOError as e:
            logging.error(f"Failed to read audit log file {self.audit_log_file}: {e}")
            return ""

# Example Usage (optional, for demonstration purposes)
if __name__ == "__main__":
    # Create a ConfigManager instance
    config_manager = ConfigManager(config_dir="app_config", audit_log_file="app_audit.log")

    # Set some configuration values
    config_manager.set_config("database_url", "postgresql://user:password@host:port/dbname")
    config_manager.set_config("api_key", "your_secret_api_key_123")
    config_manager.set_config("timeout_seconds", 30)

    # Save the configuration
    config_manager.save_config()

    # Retrieve a configuration value
    db_url = config_manager.get_config("database_url")
    print(f"Database URL: {db_url}")

    # Retrieve a non-existent value with a default
    default_value = config_manager.get_config("non_existent_key", "default_setting")
    print(f"Non-existent key value: {default_value}")

    # Update a configuration value
    config_manager.set_config("timeout_seconds", 60)
    config_manager.save_config()

    # Get all configurations
    all_settings = config_manager.get_all_config()
    print("\nAll current configurations:")
    for key, value in all_settings.items():
        print(f"  {key}: {value}")

    # Delete a configuration
    config_manager.delete_config("api_key")
    config_manager.save_config()

    # Reload configuration (simulating a restart)
    print("\nReloading configuration...")
    new_config_manager = ConfigManager(config_dir="app_config", audit_log_file="app_audit.log")
    print(f"Database URL after reload: {new_config_manager.get_config('database_url')}")
    print(f"API Key after reload: {new_config_manager.get_config('api_key', 'Not Found')}") # Should be Not Found

    # View audit log
    print("\n--- Audit Log ---")
    print(config_manager.get_audit_log())
    print("-----------------")

    # Reset configuration
    print("\nResetting configuration...")
    config_manager.reset_config()
    config_manager.save_config()
    print(f"Configuration after reset: {config_manager.get_all_config()}")
    print("\n--- Audit Log after Reset ---")
    print(config_manager.get_audit_log())
    print("-----------------------------")

    # Clean up example files (optional)
    # import shutil
    # if os.path.exists("app_config"):
    #     shutil.rmtree("app_config")
    # if os.path.exists("app_audit.log"):
    #     os.remove("app_audit.log")