output "container_id" {
  description = "ID of the created MySQL Docker container"
  value       = docker_container.mysql.id
}

output "container_name" {
  description = "Name of the created MySQL Docker container"
  value       = docker_container.mysql.name
}
