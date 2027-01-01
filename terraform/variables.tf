variable "project" {
  description = "Prefix for every name. The Terraform role may only touch names that start with it."
  type        = string
  default     = "devops-lab"
}

variable "environment" {
  type    = string
  default = "dev"
}

variable "region" {
  type    = string
  default = "us-east-1"
}

variable "vpc_cidr" {
  type    = string
  default = "10.20.0.0/16"
}

variable "kubernetes_version" {
  type    = string
  default = "1.37"
}

variable "node_instance_types" {
  description = "t3.large holds 35 pods. t3.medium holds 17, which is too few for Argo CD plus Prometheus plus the shop."
  type        = list(string)
  default     = ["t3.large"]
}

variable "node_count" {
  type = object({ min = number, desired = number, max = number })
  default = {
    min     = 2
    desired = 2
    max     = 3
  }
}

variable "api_allowed_cidrs" {
  description = "Who can reach the Kubernetes API address. Everyone still has to sign in with IAM. GitHub runners have no fixed IP, so it is open by default."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "admin_principal_arns" {
  description = "IAM users or roles that get kubectl admin access. The account root user cannot be used here."
  type        = list(string)
  default     = []
}

variable "github_owner" {
  type    = string
  default = "Yousefa7medmaher"
}

variable "app_repositories" {
  description = "GitHub repositories that may push images to ECR"
  type        = list(string)
  default     = ["auth-service", "product-service", "cart-service", "order-service", "microservices-devops-lab"]
}

variable "admin_email" {
  description = "Email of the first shop admin"
  type        = string
  default     = "admin@shop.local"
}

variable "cloudinary" {
  description = "Optional, for photo uploads: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET"
  type        = map(string)
  default     = {}
  sensitive   = true
}
