#!/usr/bin/env bash
# =============================================================
# NeonDesk AWS Infrastructure Provisioning Script
# =============================================================
# Provisions all AWS resources needed to deploy NeonDesk at
# laterisgrp.com/neondesk using ECS Fargate, ALB, ECR, etc.
#
# Usage:
#   chmod +x provision-aws.sh
#   ./provision-aws.sh
#
# Prerequisites:
#   - AWS CLI v2 configured with appropriate credentials
#   - Account: 326884876335 (us-east-1)
# =============================================================

set -euo pipefail

# -----------------------------------------------------------------
# Configuration Constants
# -----------------------------------------------------------------
REGION="us-east-1"
VPC_ID="vpc-00e48ec8854f0a550"
PUBLIC_SUBNET_1="subnet-0d35df341363d1d48"   # us-east-1a
PUBLIC_SUBNET_2="subnet-01b67d32a58044d38"   # us-east-1b
PRIVATE_SUBNET_1="subnet-0c66bb8bba2b1c0b2"  # us-east-1a
PRIVATE_SUBNET_2="subnet-07fbe6ccc0b0d55fd"  # us-east-1b
EXISTING_EXECUTION_ROLE="arn:aws:iam::326884876335:role/agent-sprint-team-production-ecs-execution"
RDS_ENDPOINT="agent-sprint-team-production-postgres.cyruasyo86uk.us-east-1.rds.amazonaws.com"
ACCOUNT_ID="326884876335"

# Output file to save all resource IDs
OUTPUT_FILE="$(dirname "$0")/aws-resources.env"
echo "# NeonDesk AWS Resources - Generated $(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$OUTPUT_FILE"
echo "# DO NOT COMMIT THIS FILE" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

log() {
  echo ""
  echo "=============================================="
  echo "  $1"
  echo "=============================================="
}

save() {
  echo "$1=$2" >> "$OUTPUT_FILE"
  echo "  -> $1=$2"
}

# -----------------------------------------------------------------
# 1. Create ECR Repositories
# -----------------------------------------------------------------
log "1. Creating ECR Repositories"

echo "[ECR] Creating neondesk-backend repository..."
BACKEND_ECR=$(aws ecr create-repository \
  --repository-name neondesk-backend \
  --image-scanning-configuration scanOnPush=true \
  --region "$REGION" \
  --query 'repository.repositoryUri' \
  --output text 2>&1) || {
    if echo "$BACKEND_ECR" | grep -q "RepositoryAlreadyExistsException"; then
      echo "[ECR] neondesk-backend already exists, fetching URI..."
      BACKEND_ECR=$(aws ecr describe-repositories \
        --repository-names neondesk-backend \
        --region "$REGION" \
        --query 'repositories[0].repositoryUri' \
        --output text)
    else
      echo "[ECR] ERROR: $BACKEND_ECR"
      exit 1
    fi
  }
save "BACKEND_ECR_URI" "$BACKEND_ECR"

echo "[ECR] Creating neondesk-frontend repository..."
FRONTEND_ECR=$(aws ecr create-repository \
  --repository-name neondesk-frontend \
  --image-scanning-configuration scanOnPush=true \
  --region "$REGION" \
  --query 'repository.repositoryUri' \
  --output text 2>&1) || {
    if echo "$FRONTEND_ECR" | grep -q "RepositoryAlreadyExistsException"; then
      echo "[ECR] neondesk-frontend already exists, fetching URI..."
      FRONTEND_ECR=$(aws ecr describe-repositories \
        --repository-names neondesk-frontend \
        --region "$REGION" \
        --query 'repositories[0].repositoryUri' \
        --output text)
    else
      echo "[ECR] ERROR: $FRONTEND_ECR"
      exit 1
    fi
  }
save "FRONTEND_ECR_URI" "$FRONTEND_ECR"

# -----------------------------------------------------------------
# 2. Create Security Groups
# -----------------------------------------------------------------
log "2. Creating Security Groups"

# --- ALB Security Group ---
echo "[SG] Creating ALB security group..."
ALB_SG_ID=$(aws ec2 create-security-group \
  --group-name neondesk-alb-sg \
  --description "NeonDesk ALB security group" \
  --vpc-id "$VPC_ID" \
  --region "$REGION" \
  --query 'GroupId' \
  --output text 2>&1) || {
    if echo "$ALB_SG_ID" | grep -q "InvalidGroup.Duplicate"; then
      echo "[SG] neondesk-alb-sg already exists, fetching ID..."
      ALB_SG_ID=$(aws ec2 describe-security-groups \
        --filters "Name=group-name,Values=neondesk-alb-sg" "Name=vpc-id,Values=$VPC_ID" \
        --region "$REGION" \
        --query 'SecurityGroups[0].GroupId' \
        --output text)
    else
      echo "[SG] ERROR: $ALB_SG_ID"
      exit 1
    fi
  }
save "ALB_SG_ID" "$ALB_SG_ID"

echo "[SG] Adding ALB inbound rules (HTTP 80, HTTPS 443 from anywhere)..."
aws ec2 authorize-security-group-ingress \
  --group-id "$ALB_SG_ID" \
  --protocol tcp --port 80 --cidr 0.0.0.0/0 \
  --region "$REGION" 2>/dev/null || echo "  (Rule for port 80 may already exist)"

aws ec2 authorize-security-group-ingress \
  --group-id "$ALB_SG_ID" \
  --protocol tcp --port 443 --cidr 0.0.0.0/0 \
  --region "$REGION" 2>/dev/null || echo "  (Rule for port 443 may already exist)"

# --- ECS Security Group ---
echo "[SG] Creating ECS tasks security group..."
ECS_SG_ID=$(aws ec2 create-security-group \
  --group-name neondesk-ecs-sg \
  --description "NeonDesk ECS tasks security group" \
  --vpc-id "$VPC_ID" \
  --region "$REGION" \
  --query 'GroupId' \
  --output text 2>&1) || {
    if echo "$ECS_SG_ID" | grep -q "InvalidGroup.Duplicate"; then
      echo "[SG] neondesk-ecs-sg already exists, fetching ID..."
      ECS_SG_ID=$(aws ec2 describe-security-groups \
        --filters "Name=group-name,Values=neondesk-ecs-sg" "Name=vpc-id,Values=$VPC_ID" \
        --region "$REGION" \
        --query 'SecurityGroups[0].GroupId' \
        --output text)
    else
      echo "[SG] ERROR: $ECS_SG_ID"
      exit 1
    fi
  }
save "ECS_SG_ID" "$ECS_SG_ID"

echo "[SG] Adding ECS inbound rules (TCP 3000, 3001 from ALB SG only)..."
aws ec2 authorize-security-group-ingress \
  --group-id "$ECS_SG_ID" \
  --protocol tcp --port 3000 \
  --source-group "$ALB_SG_ID" \
  --region "$REGION" 2>/dev/null || echo "  (Rule for port 3000 may already exist)"

aws ec2 authorize-security-group-ingress \
  --group-id "$ECS_SG_ID" \
  --protocol tcp --port 3001 \
  --source-group "$ALB_SG_ID" \
  --region "$REGION" 2>/dev/null || echo "  (Rule for port 3001 may already exist)"

# --- RDS Security Group: Allow ECS tasks to connect on port 5432 ---
echo "[SG] Finding RDS security group..."
RDS_SG_ID=$(aws rds describe-db-instances \
  --db-instance-identifier agent-sprint-team-production-postgres \
  --region "$REGION" \
  --query 'DBInstances[0].VpcSecurityGroups[0].VpcSecurityGroupId' \
  --output text)
save "RDS_SG_ID" "$RDS_SG_ID"

echo "[SG] Adding inbound rule to RDS SG: TCP 5432 from ECS SG ($ECS_SG_ID)..."
aws ec2 authorize-security-group-ingress \
  --group-id "$RDS_SG_ID" \
  --protocol tcp --port 5432 \
  --source-group "$ECS_SG_ID" \
  --region "$REGION" 2>/dev/null || echo "  (Rule for port 5432 from ECS SG may already exist)"

# -----------------------------------------------------------------
# 3. RDS Database Note
# -----------------------------------------------------------------
log "3. RDS Database"
echo "[RDS] The existing RDS instance is in private subnets."
echo "[RDS] The 'neondesk' database will be created by the ECS backend task"
echo "[RDS] on first startup (migrations run automatically in server.js)."
echo "[RDS] The backend needs PGDATABASE=neondesk set in its environment."
echo "[RDS] NOTE: The database itself must exist before migrations can run."
echo "[RDS]       You may need to create it via a bastion host or Lambda."
save "RDS_ENDPOINT" "$RDS_ENDPOINT"

# -----------------------------------------------------------------
# 4. Create Application Load Balancer
# -----------------------------------------------------------------
log "4. Creating Application Load Balancer"

echo "[ALB] Creating internet-facing ALB..."
ALB_ARN=$(aws elbv2 create-load-balancer \
  --name neondesk-alb \
  --subnets "$PUBLIC_SUBNET_1" "$PUBLIC_SUBNET_2" \
  --security-groups "$ALB_SG_ID" \
  --scheme internet-facing \
  --type application \
  --region "$REGION" \
  --query 'LoadBalancers[0].LoadBalancerArn' \
  --output text 2>&1) || {
    if echo "$ALB_ARN" | grep -q "DuplicateLoadBalancerName"; then
      echo "[ALB] neondesk-alb already exists, fetching ARN..."
      ALB_ARN=$(aws elbv2 describe-load-balancers \
        --names neondesk-alb \
        --region "$REGION" \
        --query 'LoadBalancers[0].LoadBalancerArn' \
        --output text)
    else
      echo "[ALB] ERROR: $ALB_ARN"
      exit 1
    fi
  }
save "ALB_ARN" "$ALB_ARN"

ALB_DNS=$(aws elbv2 describe-load-balancers \
  --load-balancer-arns "$ALB_ARN" \
  --region "$REGION" \
  --query 'LoadBalancers[0].DNSName' \
  --output text)
save "ALB_DNS" "$ALB_DNS"

ALB_HOSTED_ZONE=$(aws elbv2 describe-load-balancers \
  --load-balancer-arns "$ALB_ARN" \
  --region "$REGION" \
  --query 'LoadBalancers[0].CanonicalHostedZoneId' \
  --output text)
save "ALB_HOSTED_ZONE_ID" "$ALB_HOSTED_ZONE"

# -----------------------------------------------------------------
# 5. Create Target Groups
# -----------------------------------------------------------------
log "5. Creating Target Groups"

echo "[TG] Creating backend target group (port 3001)..."
BACKEND_TG_ARN=$(aws elbv2 create-target-group \
  --name neondesk-backend-tg \
  --protocol HTTP --port 3001 \
  --vpc-id "$VPC_ID" \
  --target-type ip \
  --health-check-path /api/health \
  --health-check-interval-seconds 30 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --health-check-timeout-seconds 10 \
  --region "$REGION" \
  --query 'TargetGroups[0].TargetGroupArn' \
  --output text 2>&1) || {
    if echo "$BACKEND_TG_ARN" | grep -q "DuplicateTargetGroupName"; then
      echo "[TG] neondesk-backend-tg already exists, fetching ARN..."
      BACKEND_TG_ARN=$(aws elbv2 describe-target-groups \
        --names neondesk-backend-tg \
        --region "$REGION" \
        --query 'TargetGroups[0].TargetGroupArn' \
        --output text)
    else
      echo "[TG] ERROR: $BACKEND_TG_ARN"
      exit 1
    fi
  }
save "BACKEND_TG_ARN" "$BACKEND_TG_ARN"

echo "[TG] Creating frontend target group (port 3000)..."
FRONTEND_TG_ARN=$(aws elbv2 create-target-group \
  --name neondesk-frontend-tg \
  --protocol HTTP --port 3000 \
  --vpc-id "$VPC_ID" \
  --target-type ip \
  --health-check-path /neondesk \
  --health-check-interval-seconds 30 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --health-check-timeout-seconds 10 \
  --region "$REGION" \
  --query 'TargetGroups[0].TargetGroupArn' \
  --output text 2>&1) || {
    if echo "$FRONTEND_TG_ARN" | grep -q "DuplicateTargetGroupName"; then
      echo "[TG] neondesk-frontend-tg already exists, fetching ARN..."
      FRONTEND_TG_ARN=$(aws elbv2 describe-target-groups \
        --names neondesk-frontend-tg \
        --region "$REGION" \
        --query 'TargetGroups[0].TargetGroupArn' \
        --output text)
    else
      echo "[TG] ERROR: $FRONTEND_TG_ARN"
      exit 1
    fi
  }
save "FRONTEND_TG_ARN" "$FRONTEND_TG_ARN"

# -----------------------------------------------------------------
# 6. Create ALB Listener + Rules
# -----------------------------------------------------------------
log "6. Creating ALB Listener and Routing Rules"

echo "[LISTENER] Creating HTTP listener on port 80..."
LISTENER_ARN=$(aws elbv2 create-listener \
  --load-balancer-arn "$ALB_ARN" \
  --protocol HTTP --port 80 \
  --default-action 'Type=fixed-response,FixedResponseConfig={StatusCode=404,ContentType="text/plain",MessageBody="Not Found"}' \
  --region "$REGION" \
  --query 'Listeners[0].ListenerArn' \
  --output text 2>&1) || {
    if echo "$LISTENER_ARN" | grep -q "DuplicateListener"; then
      echo "[LISTENER] Listener on port 80 already exists, fetching ARN..."
      LISTENER_ARN=$(aws elbv2 describe-listeners \
        --load-balancer-arn "$ALB_ARN" \
        --region "$REGION" \
        --query 'Listeners[?Port==`80`].ListenerArn | [0]' \
        --output text)
    else
      echo "[LISTENER] ERROR: $LISTENER_ARN"
      exit 1
    fi
  }
save "LISTENER_ARN" "$LISTENER_ARN"

echo "[RULES] Creating Rule 1: /neondesk/api/* -> backend target group (priority 10)..."
aws elbv2 create-rule \
  --listener-arn "$LISTENER_ARN" \
  --priority 10 \
  --conditions '[{"Field":"path-pattern","Values":["/neondesk/api/*"]}]' \
  --actions "[{\"Type\":\"forward\",\"TargetGroupArn\":\"$BACKEND_TG_ARN\"}]" \
  --region "$REGION" 2>/dev/null || echo "  (Rule at priority 10 may already exist)"

echo "[RULES] Creating Rule 2: /neondesk* -> frontend target group (priority 20)..."
aws elbv2 create-rule \
  --listener-arn "$LISTENER_ARN" \
  --priority 20 \
  --conditions '[{"Field":"path-pattern","Values":["/neondesk*"]}]' \
  --actions "[{\"Type\":\"forward\",\"TargetGroupArn\":\"$FRONTEND_TG_ARN\"}]" \
  --region "$REGION" 2>/dev/null || echo "  (Rule at priority 20 may already exist)"

# -----------------------------------------------------------------
# 7. Create ECS Cluster
# -----------------------------------------------------------------
log "7. Creating ECS Cluster"

echo "[ECS] Creating cluster 'neondesk'..."
ECS_CLUSTER_ARN=$(aws ecs create-cluster \
  --cluster-name neondesk \
  --region "$REGION" \
  --query 'cluster.clusterArn' \
  --output text 2>&1)
save "ECS_CLUSTER_ARN" "$ECS_CLUSTER_ARN"
save "ECS_CLUSTER_NAME" "neondesk"

# -----------------------------------------------------------------
# 8. IAM Roles
# -----------------------------------------------------------------
log "8. Verifying/Creating IAM Roles"

# Check if the existing execution role works
echo "[IAM] Checking existing execution role..."
EXECUTION_ROLE_ARN=$(aws iam get-role \
  --role-name agent-sprint-team-production-ecs-execution \
  --query 'Role.Arn' \
  --output text 2>&1) || {
    echo "[IAM] Existing role not found. Creating neondesk-ecs-execution role..."

    # Create trust policy
    TRUST_POLICY='{
      "Version": "2012-10-17",
      "Statement": [
        {
          "Effect": "Allow",
          "Principal": {
            "Service": "ecs-tasks.amazonaws.com"
          },
          "Action": "sts:AssumeRole"
        }
      ]
    }'

    EXECUTION_ROLE_ARN=$(aws iam create-role \
      --role-name neondesk-ecs-execution \
      --assume-role-policy-document "$TRUST_POLICY" \
      --query 'Role.Arn' \
      --output text)

    aws iam attach-role-policy \
      --role-name neondesk-ecs-execution \
      --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

    echo "[IAM] Created and configured neondesk-ecs-execution role."
  }
save "ECS_EXECUTION_ROLE_ARN" "$EXECUTION_ROLE_ARN"

# Create a task role for the ECS tasks (allows the app to make AWS API calls if needed)
echo "[IAM] Creating ECS task role..."
TASK_TRUST_POLICY='{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "ecs-tasks.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}'

TASK_ROLE_ARN=$(aws iam create-role \
  --role-name neondesk-ecs-task \
  --assume-role-policy-document "$TASK_TRUST_POLICY" \
  --query 'Role.Arn' \
  --output text 2>&1) || {
    if echo "$TASK_ROLE_ARN" | grep -q "EntityAlreadyExists"; then
      echo "[IAM] neondesk-ecs-task role already exists, fetching ARN..."
      TASK_ROLE_ARN=$(aws iam get-role \
        --role-name neondesk-ecs-task \
        --query 'Role.Arn' \
        --output text)
    else
      echo "[IAM] ERROR: $TASK_ROLE_ARN"
      exit 1
    fi
  }
save "ECS_TASK_ROLE_ARN" "$TASK_ROLE_ARN"

# -----------------------------------------------------------------
# 9. Create CloudWatch Log Groups
# -----------------------------------------------------------------
log "9. Creating CloudWatch Log Groups"

echo "[LOGS] Creating /ecs/neondesk-backend..."
aws logs create-log-group \
  --log-group-name /ecs/neondesk-backend \
  --region "$REGION" 2>/dev/null || echo "  (Log group /ecs/neondesk-backend may already exist)"

echo "[LOGS] Creating /ecs/neondesk-frontend..."
aws logs create-log-group \
  --log-group-name /ecs/neondesk-frontend \
  --region "$REGION" 2>/dev/null || echo "  (Log group /ecs/neondesk-frontend may already exist)"

# Set retention to 30 days to control costs
echo "[LOGS] Setting log retention to 30 days..."
aws logs put-retention-policy \
  --log-group-name /ecs/neondesk-backend \
  --retention-in-days 30 \
  --region "$REGION" 2>/dev/null || true

aws logs put-retention-policy \
  --log-group-name /ecs/neondesk-frontend \
  --retention-in-days 30 \
  --region "$REGION" 2>/dev/null || true

# -----------------------------------------------------------------
# Summary
# -----------------------------------------------------------------
log "PROVISIONING COMPLETE"

echo ""
echo "All resource IDs have been saved to: $OUTPUT_FILE"
echo ""
echo "--- Resource Summary ---"
echo ""
cat "$OUTPUT_FILE"
echo ""
echo "--- Next Steps ---"
echo "1. Build and push Docker images to ECR"
echo "2. Create ECS task definitions for backend and frontend"
echo "3. Create ECS services"
echo "4. Configure CloudFront origin for the ALB (laterisgrp.com/neondesk)"
echo "5. Create the 'neondesk' database on RDS (via bastion or Lambda)"
echo ""
echo "--- Important Notes ---"
echo "  - Backend container port: 3001"
echo "  - Frontend container port: 3000"
echo "  - Backend API_PREFIX should be set to: /neondesk/api"
echo "  - Backend PGDATABASE should be set to: neondesk"
echo "  - Backend PGHOST should be set to: $RDS_ENDPOINT"
echo "  - ALB DNS Name: $ALB_DNS"
echo "  - Use private subnets for ECS tasks: $PRIVATE_SUBNET_1, $PRIVATE_SUBNET_2"
echo "  - Use ECS security group: $ECS_SG_ID"
echo ""
