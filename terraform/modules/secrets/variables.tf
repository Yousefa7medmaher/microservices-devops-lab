variable "prefix" {
  type = string
}

variable "admin_email" {
  type = string
}

variable "cloudinary" {
  type      = map(string)
  sensitive = true
}
