variable "project" {
  type = string
}

variable "services" {
  type = list(string)
}

variable "github_owner" {
  type = string
}

variable "app_repositories" {
  type = list(string)
}
