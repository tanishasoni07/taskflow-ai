variable "container_name" {
  description = "Name of the MySQL Docker container"
  type        = string
  default     = "taskflow-terraform-db"
}

variable "mysql_image" {
  description = "Docker image for MySQL"
  type        = string
  default     = "mysql:8.0"
}

variable "database_name" {
  description = "Name of the MySQL database to create"
  type        = string
  default     = "taskflow_ai"
}

variable "volume_name" {
  description = "Name of the Docker named volume for persistent MySQL storage"
  type        = string
  default     = "taskflow_terraform_mysql_data"
}

variable "db_password" {
  description = "Root password for MySQL (set via TF_VAR_db_password or terraform.tfvars)"
  type        = string
  sensitive   = true
}
