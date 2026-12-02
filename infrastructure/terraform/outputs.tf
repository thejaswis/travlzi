output "aws_account_id" {
  description = "AWS account used by this Terraform deployment."
  value       = data.aws_caller_identity.current.account_id
}

output "aws_region" {
  description = "Primary deployment region."
  value       = data.aws_region.current.name
}

output "frontend_bucket_name" {
  description = "Private S3 bucket for the static website assets."
  value       = aws_s3_bucket.frontend.bucket
}

output "photos_bucket_name" {
  description = "Private S3 bucket reserved for user travel photos."
  value       = aws_s3_bucket.photos.bucket
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID for cache invalidations."
  value       = aws_cloudfront_distribution.frontend.id
}

output "cloudfront_domain_name" {
  description = "CloudFront hostname. Use this for smoke testing before custom DNS is enabled."
  value       = aws_cloudfront_distribution.frontend.domain_name
}

output "custom_domain_enabled" {
  description = "True when an ACM certificate and custom aliases were supplied."
  value       = var.acm_certificate_arn != ""
}
