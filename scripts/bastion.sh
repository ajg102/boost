#!/usr/bin/env bash
# SSM port-forward: localhost:1907 → bastion → RDS:5432
set -euo pipefail

PROFILE="boost"
REGION="us-east-1"

BASTION_ID="i-0beb6178450b2f4ba"
DB_HOST="databasestack-pgsingletond13493e2-qnzgztxffsof.ccls2qcgokyz.us-east-1.rds.amazonaws.com"
DB_PORT="5432"
LOCAL_PORT="1907"

echo "🔌 Opening tunnel localhost:${LOCAL_PORT} → ${DB_HOST}:${DB_PORT} via ${BASTION_ID}"
echo "   Close with Ctrl+C. Keep this window open while using Postico."

aws ssm start-session \
  --target "${BASTION_ID}" \
  --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters "{\"host\":[\"${DB_HOST}\"],\"portNumber\":[\"${DB_PORT}\"],\"localPortNumber\":[\"${LOCAL_PORT}\"]}" \
  --region "${REGION}" \
  --profile "${PROFILE}"