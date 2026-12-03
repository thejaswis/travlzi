variable "aws_region" {
  description = "Primary AWS region for Travlzi resources."
  type        = string
  default     = "ap-southeast-2"
}

variable "environment" {
  description = "Deployment environment. Use dev for the first isolated deployment."
  type        = string
  default     = "dev"

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.environment))
    error_message = "environment may contain only lowercase letters, numbers, and hyphens."
  }
}

variable "domain_aliases" {
  description = "Production CloudFront aliases. They are attached only after an ACM certificate is supplied."
  type        = list(string)
  default     = ["travlzi.com", "www.travlzi.com"]
}

variable "acm_certificate_arn" {
  description = "Optional ACM certificate ARN in us-east-1 covering every domain_alias. Leave empty for the initial CloudFront-generated hostname."
  type        = string
  default     = ""

  validation {
    condition     = var.acm_certificate_arn == "" || can(regex("^arn:aws:acm:us-east-1:[0-9]{12}:certificate/[0-9a-fA-F-]+$", var.acm_certificate_arn))
    error_message = "The certificate must be an ACM certificate ARN in us-east-1."
  }
}

variable "frontend_bucket_name_override" {
  description = "Optional globally unique frontend bucket name. Leave empty to generate a name from the account ID and environment."
  type        = string
  default     = ""
}

variable "photos_bucket_name_override" {
  description = "Optional globally unique private photo bucket name. Leave empty to generate a name from the account ID and environment."
  type        = string
  default     = ""
}
