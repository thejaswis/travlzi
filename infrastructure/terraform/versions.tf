terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Application = "Travlzi"
      Environment = var.environment
      ManagedBy   = "Terraform"
      Project     = "travlzi-aws-migration"
    }
  }
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
