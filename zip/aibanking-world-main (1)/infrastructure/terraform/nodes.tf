resource "azurerm_resource_group" "sovereign_nodes" {
  name     = "rg-sovereign-nodes-${var.environment}"
  location = var.location
}

resource "azurerm_virtual_network" "sovereign_vnet" {
  name                = "vnet-sovereign-${var.environment}"
  location            = azurerm_resource_group.sovereign_nodes.location
  resource_group_name = azurerm_resource_group.sovereign_nodes.name
  address_space       = ["10.0.0.0/16"]
}

resource "azurerm_subnet" "sovereign_subnet" {
  name                 = "snet-sovereign-${var.environment}"
  resource_group_name  = azurerm_resource_group.sovereign_nodes.name
  virtual_network_name = azurerm_virtual_network.sovereign_vnet.name
  address_prefixes     = ["10.0.1.0/24"]
}

resource "azurerm_public_ip" "sovereign_pip" {
  count               = 1200
  name                = "pip-sovereign-node-${count.index}-${var.environment}"
  location            = azurerm_resource_group.sovereign_nodes.location
  resource_group_name = azurerm_resource_group.sovereign_nodes.name
  allocation_method   = "Static"
  sku                 = "Standard"
}

resource "azurerm_network_interface" "sovereign_nic" {
  count               = 1200
  name                = "nic-sovereign-node-${count.index}-${var.environment}"
  location            = azurerm_resource_group.sovereign_nodes.location
  resource_group_name = azurerm_resource_group.sovereign_nodes.name

  ip_configuration {
    name                          = "primary"
    subnet_id                     = azurerm_subnet.sovereign_subnet.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.sovereign_pip[count.index].id
  }
}

resource "azurerm_linux_virtual_machine" "sovereign_node" {
  count               = 1200
  name                = "vm-sovereign-node-${count.index}-${var.environment}"
  location            = azurerm_resource_group.sovereign_nodes.location
  resource_group_name = azurerm_resource_group.sovereign_nodes.name
  size                = "Standard_D16s_v5" # High-compute instance
  admin_username      = "azureuser"
  network_interface_ids = [
    azurerm_network_interface.sovereign_nic[count.index].id
  ]

  admin_ssh_key {
    username   = "azureuser"
    public_key = file("~/.ssh/id_rsa.pub") # Ensure this path is correct and the key exists
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Premium_LRS"
    disk_size_gb         = 256 # Sufficient disk for OS and applications
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts-gen2"
    version   = "latest"
  }

  # Ensure mTLS 1.3 is enforced via network security group or OS configuration
  # This example assumes OS-level configuration or a custom image handles mTLS setup.
  # For production, consider using Azure VM extensions or custom data for bootstrapping.

  tags = {
    environment = var.environment
    role        = "sovereign-node"
  }

  lifecycle {
    ignore_changes = [
      # Ignore changes to os_profile.custom_data if it's managed externally
      # or if it's intended to be updated without recreating the VM.
      # Be cautious with this, as it can hide important configuration changes.
      # os_profile.custom_data
    ]
  }
}

resource "azurerm_network_security_group" "sovereign_nsg" {
  name                = "nsg-sovereign-${var.environment}"
  location            = azurerm_resource_group.sovereign_nodes.location
  resource_group_name = azurerm_resource_group.sovereign_nodes.name

  security_rule {
    name                       = "AllowSSH"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = "*" # Restrict this in production to trusted IPs
    destination_address_prefix = "*"
  }

  # Add rules to enforce mTLS for specific application ports
  # Example: Allow mTLS traffic on port 443 for application services
  security_rule {
    name                       = "AllowAppMTLS"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443" # Port where applications listen for mTLS
    source_address_prefix      = "*" # Restrict this in production
    destination_address_prefix = "*"
  }

  # Add rules for outbound traffic as needed
  security_rule {
    name                       = "AllowOutbound"
    priority                   = 4096
    direction                  = "Outbound"
    access                     = "Allow"
    protocol                   = "*"
    source_port_range          = "*"
    destination_port_range     = "*"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_network_interface_security_group_association" "sovereign_nsg_assoc" {
  count                 = 1200
  network_interface_id  = azurerm_network_interface.sovereign_nic[count.index].id
  security_group_id     = azurerm_network_security_group.sovereign_nsg.id
}

# Output the public IP addresses of the Sovereign Nodes
output "sovereign_node_public_ips" {
  description = "Public IP addresses of the Sovereign Nodes."
  value       = azurerm_public_ip.sovereign_pip[*].ip_address
}

# Output the private IP addresses of the Sovereign Nodes
output "sovereign_node_private_ips" {
  description = "Private IP addresses of the Sovereign Nodes."
  value       = azurerm_network_interface.sovereign_nic[*].private_ip_address
}