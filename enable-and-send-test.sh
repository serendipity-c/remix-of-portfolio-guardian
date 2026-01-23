#!/bin/bash

SERVICE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
BASE_URL="https://ayjxvejaztusajdntbkh.supabase.co"

echo "========================================"
echo "   Send Test Email to Registered User"
echo "========================================"
echo ""

# Step 1: Get users via the send-test-email function
echo "[Step 1/3] Getting registered users..."
RESPONSE=$(curl -s -X POST "$BASE_URL/functions/v1/send-test-email" \
  -H "Authorization: Bearer $SERVICE_KEY" \
  -H "Content-Type: application/json" \
  -d "{}")

echo "Response: $RESPONSE"
echo ""

# Check if we got a user
USER_EMAIL=$(echo $RESPONSE | grep -o '"email":"[^"]*"' | cut -d'"' -f4)

if [ -z "$USER_EMAIL" ]; then
    echo "ERROR: No registered users found!"
    echo ""
    echo "Please register a user at http://localhost:8080 first"
    exit 1
fi

echo "Found user: $USER_EMAIL"
echo ""

# Step 2: The send-test-email function should have already enabled the user
# Now trigger the morning-brief
echo "[Step 2/3] Sending morning brief email..."
RESULT=$(curl -s -X POST "$BASE_URL/functions/v1/morning-brief" \
  -H "Authorization: Bearer $SERVICE_KEY" \
  -H "Content-Type: application/json" \
  -d "{}")

echo "Result: $RESULT"
echo ""

echo "========================================"
echo "   Done!"
echo "========================================"
echo ""
echo "Check your inbox at: $USER_EMAIL"
