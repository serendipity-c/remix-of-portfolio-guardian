# Complete System Test Script
$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$baseUrl = "https://ayjxvejaztusajdntbkh.supabase.co"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Complete System Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: AI Analysis Function
Write-Host "[Test 1/4] AI Analysis Function" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/functions/v1/ai-analysis" -Method POST -Headers @{
        "Authorization" = "Bearer $serviceKey"
        "Content-Type" = "application/json"
    } -Body '{"type":"pre_market","data":{"test":"test"}}' -TimeoutSec 30

    if ($response.analysis) {
        Write-Host "  [OK] AI Analysis is working" -ForegroundColor Green
        Write-Host "  Analysis: $($response.analysis.Substring(0,[Math]::Min(100, $response.analysis.Length)))..." -ForegroundColor Gray
    } else {
        Write-Host "  [WARNING] AI Analysis returned unexpected response" -ForegroundColor Yellow
        Write-Host "  Response: $($response | ConvertTo-Json)" -ForegroundColor Gray
    }
} catch {
    Write-Host "  [ERROR] AI Analysis test failed: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails) {
        Write-Host "  Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}

Write-Host ""

# Test 2: Market Data Function
Write-Host "[Test 2/4] Market Data Function" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/functions/v1/market-data" -Method POST -Headers @{
        "Authorization" = "Bearer $serviceKey"
        "Content-Type" = "application/json"
    } -Body '{"action":"finance_flash"}' -TimeoutSec 30

    if ($response.code -eq 0) {
        Write-Host "  [OK] Market Data is working" -ForegroundColor Green
        Write-Host "  Source: $($response.source)" -ForegroundColor Gray
        Write-Host "  Count: $($response.data.Count)" -ForegroundColor Gray
    } else {
        Write-Host "  [WARNING] Market Data returned code: $($response.code)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [ERROR] Market Data test failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Test 3: Morning Brief Function
Write-Host "[Test 3/4] Morning Brief Function" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/functions/v1/morning-brief" -Method POST -Headers @{
        "Authorization" = "Bearer $serviceKey"
        "Content-Type" = "application/json"
    } -Body '{}' -TimeoutSec 60

    if ($response.success) {
        Write-Host "  [OK] Morning Brief is working" -ForegroundColor Green
        Write-Host "  Sent: $($response.sent)" -ForegroundColor Gray
        Write-Host "  Message: $($response.message)" -ForegroundColor Gray
    } else {
        Write-Host "  [WARNING] Morning Brief returned: $($response.message)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  [ERROR] Morning Brief test failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Test 4: Check Email Delivery
Write-Host "[Test 4/4] Email Delivery Status" -ForegroundColor Yellow
Write-Host "  Please check your email inbox for test emails:" -ForegroundColor Gray
Write-Host "  - 2283161526@qq.com" -ForegroundColor Gray
Write-Host "  - caijing666@gmail.com" -ForegroundColor Gray

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Test Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "The system will send 3 emails every weekday:" -ForegroundColor Green
Write-Host "  9:00  - Morning Brief (News + AI Prediction)" -ForegroundColor Gray
Write-Host "  12:00 - Midday Review (Morning Performance)" -ForegroundColor Gray
Write-Host "  16:30 - EOD Summary (Full Day Recap)" -ForegroundColor Gray
Write-Host ""
Write-Host "All emails contain real market data and AI analysis." -ForegroundColor Green
Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
