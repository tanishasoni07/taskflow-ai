terraform {
  required_version = ">= 1.5.0"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

# Connect to the local Docker Desktop engine
provider "docker" {}

resource "docker_volume" "mysql_data" {
  name = var.volume_name
}

resource "docker_image" "mysql" {
  name         = var.mysql_image
  keep_locally = true
}

resource "docker_container" "mysql" {
  name  = var.container_name
  image = docker_image.mysql.image_id

  restart = "unless-stopped"

  env = [
    "MYSQL_DATABASE=${var.database_name}",
    "MYSQL_ROOT_PASSWORD=${var.db_password}",
  ]

  volumes {
    volume_name    = docker_volume.mysql_data.name
    container_path = "/var/lib/mysql"
  }
}
