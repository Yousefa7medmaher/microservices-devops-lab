output "cluster_name" {
  value = module.eks.cluster_name
}

output "region" {
  value = var.region
}

output "vpc_id" {
  value = module.network.vpc_id
}

output "image_registry" {
  value = module.ecr.registry
}

output "secrets_prefix" {
  value = "${var.project}/${var.environment}"
}

output "image_push_role_arn" {
  description = "Set this as the AWS_ROLE_ARN variable in each application repository"
  value       = module.ecr.push_role_arn
}
