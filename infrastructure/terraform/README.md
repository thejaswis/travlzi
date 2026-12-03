# Travlzi AWS foundation (Phase 1)

This Terraform stack creates the first isolated AWS foundation for Travlzi in **Sydney** (`ap-southeast-2`):

- A private S3 bucket for the existing static frontend.
- A private S3 bucket reserved for user travel photos.
- S3 Block Public Access, bucket-owner-enforced object ownership, versioning and default SSE-S3 encryption.
- A CloudFront distribution using Origin Access Control (OAC) to read the frontend bucket privately.
- A bucket policy that grants the CloudFront service principal read access only for this distribution and denies non-TLS S3 requests.

It does **not** create Cognito, API Gateway, Lambda, DynamoDB, CodePipeline or CodeBuild yet. Those belong to later migration phases.

## Safety and deployment boundaries

- This stack uses the `dev` environment by default.
- It does not modify GitHub Pages, production DNS, or the live `travlzi.com` site.
- The initial CloudFront distribution uses its generated hostname. The custom domain is deliberately not attached until the ACM certificate and GoDaddy DNS validation are complete.
- The photo bucket has no public-read policy. Later backend work must issue short-lived presigned URLs or otherwise authorise access.
- `force_destroy = false` prevents Terraform from automatically emptying either bucket during deletion.
- No AWS credentials, account IDs, state files, or secrets belong in Git.

## Prerequisites

1. Terraform CLI >= 1.6.
2. AWS CLI v2.
3. An AWS IAM Identity Center / assumed role session with narrowly scoped permissions to create and manage S3 buckets, bucket policies, CloudFront distributions and OAC, and read the caller identity.
4. Access to the target AWS account.

Do not use root-user access keys. Prefer AWS IAM Identity Center or an assumed deployment role with MFA.

## Initialise and review

Run from this directory after configuring your AWS CLI profile:

```bash
aws sts get-caller-identity --profile travlzi-dev
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform fmt -check
terraform validate
terraform plan -var-file=terraform.tfvars -out=tfplan
```

Review the account ID, region, bucket names, and every planned resource before applying. The initial plan should show only the two S3 buckets and their security/configuration resources plus CloudFront/OAC and policies.

**Do not run `terraform apply` until the remote Terraform state backend and the deployment role have been reviewed and configured.** Local state is not suitable for a shared or production workflow. The state-backend bootstrap is a separately reviewed step so that the state bucket is not managed by the state it stores.

Never commit `terraform.tfvars`, `.terraform/`, `*.tfstate*`, plan files, or credentials.

## Domain and GoDaddy

The first deployment intentionally uses the CloudFront-generated hostname.

For production custom-domain cutover:

1. Request/validate an ACM public certificate in **us-east-1** for `travlzi.com` and `www.travlzi.com`.
2. Complete ACM DNS validation by adding the exact CNAME records ACM provides in GoDaddy. Do not guess or substitute these values.
3. Set `acm_certificate_arn` to the issued certificate ARN.
4. Apply the reviewed CloudFront alias change in a later, explicitly approved production step.
5. In GoDaddy, create the DNS records ACM/CloudFront setup requires. For the apex domain, use GoDaddy's supported ALIAS/ANAME or forwarding/DNS arrangement if a standard CNAME is not supported at the zone apex. Confirm the final record design before changing existing records.
6. Keep existing production records unchanged until the new distribution has passed smoke tests and a cutover/rollback window is agreed.

Do not change nameservers or existing A/CNAME records as part of this foundation phase.

## Frontend upload and smoke test

After a reviewed apply, upload the static site assets to the private frontend bucket (excluding repository metadata, Terraform files and local secrets), then invalidate CloudFront:

```bash
aws s3 sync ../../ s3://<frontend-bucket-name> \
  --exclude ".git/*" \
  --exclude "infrastructure/*" \
  --exclude "site-upload/*"
```

Replace `<frontend-bucket-name>` with the `frontend_bucket_name` Terraform output. Run the command from this directory and review the source and destination before execution. Do not add `--delete` during initial validation. The CI/CD pipeline in a later phase will replace this manual process.

## Next phase

- Configure CodeCommit and migrate the Git history from GitHub.
- Configure CodeBuild and CodePipeline with least-privilege service roles.
- Add automated static checks and deployment to the private frontend bucket.
- Add a CloudFront invalidation step after successful deployment.
