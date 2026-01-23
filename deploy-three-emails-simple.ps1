# Deploy three daily email Edge Functions
$env:SUPABASE_ACCESS_TOKEN = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
Set-Location "C:\Users\86151\remix-of-portfolio-guardian"

Write-Host "Deploying morning-brief..." -ForegroundColor Cyan
& "C:\Users\86151\.supabase\supabase.exe" functions deploy morning-brief --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

Write-Host "Deploying midday-review..." -ForegroundColor Cyan
& "C:\Users\86151\.supabase\supabase.exe" functions deploy midday-review --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

Write-Host "Deploying eod-summary..." -ForegroundColor Cyan
& "C:\Users\86151\.supabase\supabase.exe" functions deploy eod-summary --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

Write-Host "Deployment complete!" -ForegroundColor Green
