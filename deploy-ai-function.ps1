# Deploy AI Analysis Function

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Deploy AI Analysis Edge Function" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check login status
Write-Host "[Step 1/3] Check Supabase login status..." -ForegroundColor Yellow
$checkResult = npx supabase status 2>&1
if ($checkResult -match "Logged in") {
    Write-Host "  [OK] Already logged in" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Need to login to Supabase CLI:" -ForegroundColor Yellow
    Write-Host "1. Visit: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/settings/api" -ForegroundColor Gray
    Write-Host "2. Copy 'access token'" -ForegroundColor Gray
    Write-Host "3. Run: npx supabase login --token YOUR_ACCESS_TOKEN" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Press any key to open browser..." -ForegroundColor Gray
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/settings/api"
    Write-Host ""
    $token = Read-Host "Enter Access Token"
    npx supabase login --token $token
}

Write-Host ""

# Deploy ai-analysis function
Write-Host "[Step 2/3] Deploy ai-analysis Edge Function..." -ForegroundColor Yellow
Write-Host "  Deploying..." -ForegroundColor Gray
$deployResult = npx supabase functions deploy ai-analysis --no-verify-jwt 2>&1
Write-Host $deployResult

if ($LASTEXITCODE -eq 0) {
    Write-Host "  [OK] Deployed successfully" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] Deployment failed" -ForegroundColor Red
    Write-Host ""
    Write-Host "Press any key to exit..." -ForegroundColor Gray
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit
}

Write-Host ""

# Configure environment variables
Write-Host "[Step 3/3] Configure DASHSCOPE_API_KEY..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Need to configure environment variable for ai-analysis function:" -ForegroundColor Yellow
Write-Host "1. Get API Key from Alibaba Cloud: https://dashscope.console.aliyun.com/apiKey" -ForegroundColor Gray
Write-Host "2. Add secret in Supabase Dashboard" -ForegroundColor Gray
Write-Host ""

Write-Host "Press any key to open configuration page..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/ai-analysis/secrets"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   Next Steps" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "1. Click 'Add secret' button" -ForegroundColor Yellow
Write-Host "2. Name: DASHSCOPE_API_KEY" -ForegroundColor Gray
Write-Host "3. Value: Your Alibaba Cloud Qwen API Key" -ForegroundColor Gray
Write-Host "4. Click 'Encrypt secret' to save" -ForegroundColor Gray
Write-Host ""
Write-Host "After configuration, run test script to verify..." -ForegroundColor Yellow
