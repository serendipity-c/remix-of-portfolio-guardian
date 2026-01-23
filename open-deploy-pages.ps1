# Open Deployment Pages

Write-Host "Opening Supabase Dashboard..." -ForegroundColor Cyan
Write-Host ""

Write-Host "1. Opening Functions page..." -ForegroundColor Yellow
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions"

Write-Host "2. Opening ai-analysis function page..." -ForegroundColor Yellow
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/ai-analysis"

Write-Host "3. Opening secrets configuration page..." -ForegroundColor Yellow
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/ai-analysis/secrets"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Manual Deployment Steps" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Deploy ai-analysis Function" -ForegroundColor Yellow
Write-Host "  - In the Functions page, click 'Create a new function'" -ForegroundColor Gray
Write-Host "  - Function name: ai-analysis" -ForegroundColor Gray
Write-Host "  - Copy the content from: supabase\functions\ai-analysis\index.ts" -ForegroundColor Gray
Write-Host "  - Click 'Deploy'" -ForegroundColor Gray
Write-Host ""

Write-Host "Step 2: Configure DASHSCOPE_API_KEY" -ForegroundColor Yellow
Write-Host "  - In the secrets page, click 'Add secret'" -ForegroundColor Gray
Write-Host "  - Name: DASHSCOPE_API_KEY" -ForegroundColor Gray
Write-Host "  - Value: Your Alibaba Cloud Qwen API Key" -ForegroundColor Gray
Write-Host "  - Click 'Encrypt secret'" -ForegroundColor Gray
Write-Host ""

Write-Host "Press any key to open Alibaba Cloud to get API Key..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Start-Process "https://dashscope.console.aliyun.com/apiKey"

Write-Host ""
Write-Host "After completing all steps, run: .\test-complete-system.ps1" -ForegroundColor Yellow
