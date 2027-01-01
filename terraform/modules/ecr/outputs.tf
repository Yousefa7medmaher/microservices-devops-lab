output "registry" {
  value = "${data.aws_caller_identity.current.account_id}.dkr.ecr.${data.aws_region.current.region}.amazonaws.com/${var.project}"
}

output "push_role_arn" {
  value = aws_iam_role.push.arn
}
