variable "node_count" {
  description = "The total number of Sovereign Nodes to be deployed across the nation."
  type        = number
  default     = 1200
}

variable "deployment_region" {
  description = "The primary geographic region for the initial deployment of Sovereign Nodes."
  type        = string
  default     = "us-east-1"
}

variable "strategic_partner_integrations" {
  description = "Configuration for strategic partner integrations, including compute resources."
  type = map(object({
    provider_name = string
    compute_units = number
    service_focus = string
  }))
  default = {
    "nvidia_compute" = {
      provider_name = "NVIDIA"
      compute_units = 100000 # Example: Represents allocation of GPU compute resources
      service_focus = "AI Infrastructure and Supercomputing"
    }
    "aws_infrastructure" = {
      provider_name = "Amazon Web Services"
      compute_units = 50000 # Example: Represents allocation of general compute resources
      service_focus = "Cloud Expansion and Data Centers"
    }
    "azure_infrastructure" = {
      provider_name = "Microsoft Azure"
      compute_units = 50000 # Example: Represents allocation of general compute resources
      service_focus = "Cloud Expansion and Data Centers"
    }
    "google_cloud_infrastructure" = {
      provider_name = "Google Cloud Platform"
      compute_units = 40000 # Example: Represents allocation of general compute resources
      service_focus = "Cloud Expansion and Data Centers"
    }
  }
}

variable "security_compliance_level" {
  description = "The minimum security compliance level required for Sovereign Node hardware."
  type        = string
  default     = "FIPS 140-2 Level 3"
}

variable "network_latency_target_ms" {
  description = "The target maximum latency in milliseconds for inter-node communication."
  type        = number
  default     = 5
}

variable "storage_capacity_per_node_tb" {
  description = "The minimum storage capacity in Terabytes allocated per Sovereign Node."
  type        = number
  default     = 10
}

variable "data_sovereignty_region_policy" {
  description = "Policy dictating where citizen data can be stored and processed."
  type        = string
  default     = "National Jurisdiction Only"
}

variable "application_manifest_source" {
  description = "The source location or reference for the Encrypted Execution Manifest of the 1,200 applications."
  type        = string
  default     = "Sovereign Vault Reference: EncryptedExecutionManifest_v1.0.enc"
}

variable "technical_arbitrator_contact" {
  description = "Contact information or identifier for the Technical Arbitrator."
  type        = string
  default     = "technical.arbitrator@sovereign.gov"
}

variable "sovereign_lead_contact" {
  description = "Contact information or identifier for the Sovereign Lead."
  type        = string
  default     = "sovereign.lead@sovereign.gov"
}

variable "architect_contact" {
  description = "Contact information or identifier for The Architect."
  type        = string
  default     = "the.architect@sovereign.gov"
}

variable "sovereign_ledger_authority_contact" {
  description = "Contact information or identifier for the Sovereign Ledger Authority (SLA)."
  type        = string
  default     = "sla.operations@sovereign.gov"
}

variable "ai_banking_fund_contact" {
  description = "Contact information or identifier for the AI Banking Fund."
  type        = string
  default     = "ai.banking.fund@treasury.gov"
}

variable "debt_jubilee_duration_months" {
  description = "The minimum duration in months for Debt Jubilee eligibility participation."
  type        = number
  default     = 12
}

variable "debt_jubilee_percentage_threshold" {
  description = "The minimum percentage threshold for debt forgiveness in the jubilee program."
  type        = number
  default     = 80
}

variable "debt_jubilee_fiscal_years" {
  description = "The number of fiscal years for debt conversion eligibility."
  type        = number
  default     = 3
}

variable "hour_of_peace_month" {
  description = "The month during which the Hour of Peace is observed."
  type        = string
  default     = "every month"
}

variable "hour_of_peace_start_time_utc" {
  description = "The start time for the Hour of Peace in UTC."
  type        = string
  default     = "12:00 PM UTC"
}

variable "year_of_independence_reference" {
  description = "Reference for the year of independence for temporal calculations."
  type        = string
  default     = "two hundred and fiftieth" # Corresponds to the year 2026
}

variable "real_id_citizen_mark_requirement" {
  description = "Requirement for REAL ID to explicitly indicate U.S. citizenship."
  type        = bool
  default     = true
}

variable "kic_card_verification_regulation" {
  description = "The Code of Federal Regulations governing KIC card verification."
  type        = string
  default     = "8 C.F.R. 235.1"
}

variable "performance_bond_shares" {
  description = "The number of shares constituting the Performance Bond."
  type        = number
  default     = 100000
}

variable "election_modernization_fund_name" {
  description = "The name of the fund established for election modernization grants."
  type        = string
  default     = "Election Modernization Fund (HAVA 2.0)"
}