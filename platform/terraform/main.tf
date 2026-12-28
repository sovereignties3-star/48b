terraform {
  required_version = ">= 1.7.0"
  required_providers {
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.35"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 2.17"
    }
  }
}

variable "namespace" {
  type        = string
  default     = "kronos-mcp-markets"
  description = "Target Kubernetes / OpenShift namespace for MCP & agentic services."
}

variable "environment" {
  type    = string
  default = "sandbox"
}

variable "replica_count" {
  type    = number
  default = 3
}

resource "kubernetes_namespace" "mcp" {
  metadata {
    name = var.namespace
    labels = {
      environment = var.environment
      managed_by  = "terraform"
    }
  }
}

resource "helm_release" "kronos_mcp_stack" {
  name       = "kronos-mcp-stack"
  chart      = "${path.module}/../helm"
  namespace  = kubernetes_namespace.mcp.metadata[0].name
  atomic     = true
  wait       = true
  timeout    = 300

  set {
    name  = "pythonAgents.replicas"
    value = var.replica_count
  }

  set {
    name  = "observability.prometheusScrape"
    value = "true"
  }
}

output "deployed_namespace" {
  value = kubernetes_namespace.mcp.metadata[0].name
}

output "helm_release_status" {
  value = helm_release.kronos_mcp_stack.status
}
