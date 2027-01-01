output "vpc_id" {
  value = aws_vpc.this.id
}

output "private_subnet_ids" {
  # Waits for the routes, so nothing starts in a subnet without internet access
  value      = aws_subnet.private[*].id
  depends_on = [aws_route_table_association.private]
}
