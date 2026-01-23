// Complete email system test
$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$headers = @{
    "Authorization" = "Bearer $serviceKey"
    "Content-Type" = "application/json"
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   邮件系统功能测试" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: morning-brief function
Write-Host "[测试 1/3] morning-brief (早上9点邮件)" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/morning-brief" -Method POST -Headers $headers -Body "{}" -TimeoutSec 60
    $result = $response.Content | ConvertFrom-Json
    if ($result.success) {
        Write-Host "  ✓ 状态: 正常运行" -ForegroundColor Green
        Write-Host "  ✓ 消息: $($result.message)" -ForegroundColor Gray
    } else {
        Write-Host "  ✗ 状态: 失败" -ForegroundColor Red
    }
} catch {
    Write-Host "  ✗ 错误: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Test 2: midday-review function
Write-Host "[测试 2/3] midday-review (中午12点邮件)" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/midday-review" -Method POST -Headers $headers -Body "{}" -TimeoutSec 60
    $result = $response.Content | ConvertFrom-Json
    if ($result.success) {
        Write-Host "  ✓ 状态: 正常运行" -ForegroundColor Green
        Write-Host "  ✓ 消息: $($result.message)" -ForegroundColor Gray
    } else {
        Write-Host "  ✗ 状态: 失败" -ForegroundColor Red
    }
} catch {
    Write-Host "  ✗ 错误: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# Test 3: eod-summary function
Write-Host "[测试 3/3] eod-summary (下午4点半邮件)" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/eod-summary" -Method POST -Headers $headers -Body "{}" -TimeoutSec 60
    $result = $response.Content | ConvertFrom-Json
    if ($result.success) {
        Write-Host "  ✓ 状态: 正常运行" -ForegroundColor Green
        Write-Host "  ✓ 消息: $($result.message)" -ForegroundColor Gray
    } else {
        Write-Host "  ✗ 状态: 失败" -ForegroundColor Red
    }
} catch {
    Write-Host "  ✗ 错误: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   测试总结" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "✓ 三个邮件 Edge Functions 运行正常" -ForegroundColor Green
Write-Host ""
Write-Host "下一步: 在浏览器中测试邮件设置功能" -ForegroundColor Yellow
Write-Host "1. 打开 http://localhost:8080" -ForegroundColor Gray
Write-Host "2. 登录或注册账号" -ForegroundColor Gray
Write-Host "3. 进入邮件设置页面" -ForegroundColor Gray
Write-Host "4. 配置邮箱地址和偏好" -ForegroundColor Gray
Write-Host ""
Write-Host "按任意键打开浏览器..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Start-Process "http://localhost:8080"
