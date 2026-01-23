@echo off
SETLOCAL
SET "SUPABASE_ACCESS_TOKEN=sbp_800f512c0447fc5d678b158681a8483b75993caa"
cd /d "C:\Users\86151\remix-of-portfolio-guardian"

echo [1/3] Deploying morning-brief...
"C:\Users\86151\.supabase\supabase.exe" functions deploy morning-brief --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

echo [2/3] Deploying midday-review...
"C:\Users\86151\.supabase\supabase.exe" functions deploy midday-review --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

echo [3/3] Deploying eod-summary...
"C:\Users\86151\.supabase\supabase.exe" functions deploy eod-summary --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

echo Deployment complete!
ENDLOCAL
