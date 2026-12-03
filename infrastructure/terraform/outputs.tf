
output "aws_account_id" {
  description = "AWS account used by this Terraform deployment."
  value       = data.aws_caller_identity.current.account_id
}

output "aws_region" {
  description = "Primary deployment region."
  value       = data.aws_region.current.region
}

output "frontend_bucket_name" {
  description = "Private S3 bucket for the static website assets."
  value       = aws_s3_bucket.frontend.bucket
}

output "photos_bucket_name" {
  description = "Private S3 bucket reserved for user travel photos."
  value       = aws_s3_bucket.photos.bucket
}
