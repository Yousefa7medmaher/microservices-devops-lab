locals {
  name = "${var.project}-${var.environment}"
}

module "network" {
  source = "./modules/network"

  name     = local.name
  vpc_cidr = var.vpc_cidr
}

module "eks" {
  source = "./modules/eks"

  name                 = local.name
  kubernetes_version   = var.kubernetes_version
  subnet_ids           = module.network.private_subnet_ids
  node_instance_types  = var.node_instance_types
  node_count           = var.node_count
  api_allowed_cidrs    = var.api_allowed_cidrs
  admin_principal_arns = var.admin_principal_arns
}

module "secrets" {
  source = "./modules/secrets"

  prefix      = "${var.project}/${var.environment}"
  admin_email = var.admin_email
  cloudinary  = var.cloudinary
}

module "ecr" {
  source = "./modules/ecr"

  project          = var.project
  services         = ["auth-service", "product-service", "cart-service", "order-service", "frontend"]
  github_owner     = var.github_owner
  app_repositories = var.app_repositories
}

# Creates the load balancer when it sees an Ingress
module "load_balancer_controller_identity" {
  source = "./modules/pod-identity"

  name            = "${local.name}-alb-controller"
  cluster_name    = module.eks.cluster_name
  namespace       = "kube-system"
  service_account = "aws-load-balancer-controller"
  policy_json     = file("${path.module}/policies/aws-load-balancer-controller.json")
}

# Copies secrets from AWS Secrets Manager into Kubernetes
module "external_secrets_identity" {
  source = "./modules/pod-identity"

  name            = "${local.name}-external-secrets"
  cluster_name    = module.eks.cluster_name
  namespace       = "external-secrets"
  service_account = "external-secrets"
  policy_json = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"]
      Resource = module.secrets.arns
    }]
  })
}
