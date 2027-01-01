# Terraform makes the passwords, so nobody has to type or share one.
# They exist in two places only: Secrets Manager and the encrypted state file.

locals {
  databases = {
    auth-service    = { host = "mongo-auth", uri_key = "MONGO_URI" }
    product-service = { host = "mongo-product", uri_key = "MONGO_URI" }
    cart-service    = { host = "mongo-cart", uri_key = "MONGODB_URI" }
    order-service   = { host = "mongo-order", uri_key = "MONGODB_URI" }
  }

  service_settings = {
    auth-service = {
      JWT_SECRET     = random_password.this["jwt"].result
      ADMIN_EMAIL    = var.admin_email
      ADMIN_PASSWORD = random_password.this["shop-admin"].result
    }
    # The same key on both sides: order-service uses it to change stock
    product-service = merge({ INTERNAL_SERVICE_KEY = random_password.this["internal"].result }, var.cloudinary)
    cart-service    = {}
    order-service   = { INTERNAL_SERVICE_KEY = random_password.this["internal"].result }
  }

  mongo_secrets = {
    for service, db in local.databases : db.host => {
      MONGO_INITDB_ROOT_USERNAME = "root"
      MONGO_INITDB_ROOT_PASSWORD = random_password.mongo[service].result
    }
  }

  service_secrets = {
    for service, db in local.databases : service => merge(local.service_settings[service], {
      (db.uri_key) = "mongodb://root:${random_password.mongo[service].result}@${db.host}:27017/${service}?authSource=admin"
    })
  }

  grafana = {
    grafana = {
      admin-user     = "admin"
      admin-password = random_password.this["grafana"].result
    }
  }

  names = toset(concat(keys(local.databases), [for db in local.databases : db.host], ["grafana"]))
}

resource "random_password" "this" {
  for_each = toset(["jwt", "internal", "shop-admin", "grafana"])

  length  = 40
  special = false
}

resource "random_password" "mongo" {
  for_each = local.databases

  length  = 32
  special = false # the password is part of a URL
}

resource "aws_secretsmanager_secret" "this" {
  for_each = local.names

  name                    = "${var.prefix}/${each.value}"
  recovery_window_in_days = 0 # a lab is destroyed and created again with the same names
}

resource "aws_secretsmanager_secret_version" "this" {
  for_each = local.names

  secret_id     = aws_secretsmanager_secret.this[each.value].id
  secret_string = jsonencode(merge(local.service_secrets, local.mongo_secrets, local.grafana)[each.value])
}
