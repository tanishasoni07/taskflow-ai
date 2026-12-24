# TaskFlow AI — Local Infrastructure as Code (Terraform)

This folder uses **Terraform** with the `kreuzwerker/docker` provider to provision a local MySQL 8.0 container (`taskflow-terraform-db`) and a dedicated persistent Docker volume (`taskflow_terraform_mysql_data`) without affecting your existing Docker Compose containers.

## Prerequisites
- [Terraform](https://developer.hashicorp.com/terraform/install) (`>= 1.5.0`)
- Docker Desktop running

## Setup
1. Copy the example variables file and set your own password:
   ```powershell
   Copy-Item terraform.tfvars.example terraform.tfvars
   ```
   *(Never commit `terraform.tfvars` or `.terraform/` to Git.)*

## Terraform Workflow Commands

- **`terraform init`**: Downloads the `kreuzwerker/docker` provider plugin and initializes the working directory.
- **`terraform validate`**: Checks `.tf` files for syntax and configuration errors.
- **`terraform plan`**: Previews what Docker resources Terraform will create, update, or destroy without making changes.
- **`terraform apply`**: Creates the `taskflow_terraform_mysql_data` volume and `taskflow-terraform-db` container.
- **`terraform destroy`**: Stops and removes the Terraform-managed container and volume when you are done.
