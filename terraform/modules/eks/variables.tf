variable "name" {
  type = string
}

variable "kubernetes_version" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "node_instance_types" {
  type = list(string)
}

variable "node_count" {
  type = object({ min = number, desired = number, max = number })
}

variable "api_allowed_cidrs" {
  type = list(string)
}

variable "admin_principal_arns" {
  type = list(string)
}
