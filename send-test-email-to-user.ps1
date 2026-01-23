# Send Test Email to Registered User
# This script will enable email preferences for the first user and send a test email

$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$baseUrl = "https://ayjxvejaztusajdntbkh.supabase.co"
$headers = @{
    "Authorization" = "Bearer $serviceKey"
    "Content-Type" = "application/json"
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   发送测试邮件" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Get all users
Write-Host "[步骤 1/3] 获取注册用户..." -ForegroundColor Yellow
try {
    $usersResponse = Invoke-RestMethod -Uri "$baseUrl/functions/v1/get-users" -Method GET -Headers $headers
    $users = $usersResponse.users

    if ($users.Count -eq 0) {
        Write-Host "  ✗ 没有找到注册用户" -ForegroundColor Red
        Write-Host ""
        Write-Host "请先在 http://localhost:8080 注册一个账号" -ForegroundColor Yellow
        exit
    }

    $user = $users[0]
    Write-Host "  ✓ 找到用户: $($user.email)" -ForegroundColor Green
    Write-Host "  ✓ 用户ID: $($user.id)" -ForegroundColor Gray
} catch {
    Write-Host "  ✗ 获取用户失败: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "尝试直接使用 send-test-email 函数..." -ForegroundColor Yellow

    # Fallback: Use send-test-email function
    try {
        $testResponse = Invoke-RestMethod -Uri "$baseUrl/functions/v1/send-test-email" -Method POST -Headers $headers -Body "{}"
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "   测试邮件已发送" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "✓ 发送到: $($testResponse.user.email)" -ForegroundColor Green
        Write-Host "✓ 早上简报: $($testResponse.morningBrief.success)" -ForegroundColor Gray
        Write-Host ""
        Write-Host "请检查邮箱是否收到测试邮件" -ForegroundColor Yellow
        exit
    } catch {
        Write-Host "  ✗ 失败: $($_.Exception.Message)" -ForegroundColor Red
        exit
    }
}

Write-Host ""

# Step 2: Enable email preferences
Write-Host "[步骤 2/3] 启用邮件偏好..." -ForegroundColor Yellow
$emailPrefs = @{
    user_id = $user.id
    enabled = $true
    email = $user.email
    morning_brief = @{
        enabled = $true
        time = "09:00"
        timezone = "Asia/Shanghai"
        include_content = @{
            company_news = $true
            industry_news = $true
            us_market_news = $true
            ai_prediction = $true
        }
    }
    midday_review = @{
        enabled = $true
        time = "12:00"
        timezone = "Asia/Shanghai"
        include_content = @{
            morning_performance = $true
            watchlist_trends = $true
            afternoon_outlook = $true
        }
    }
    eod_summary = @{
        enabled = $true
        time = "16:30"
        timezone = "Asia/Shanghai"
        include_content = @{
            full_day_recap = $true
            watchlist_summary = $true
            top_gainers_losers = $true
            trading_volume_analysis = $true
            tomorrow_outlook = $true
        }
    }
}

try {
    $prefsBody = $emailPrefs | ConvertTo-Json -Depth 10
    $upsertResponse = Invoke-RestMethod `
        -Uri "$baseUrl/rest/v1/user_email_preferences?user_id=eq.$($user.id)" `
        -Method POST `
        -Headers @{
            "Authorization" = "Bearer $serviceKey"
            "Content-Type" = "application/json"
            "Prefer" = "resolution=ignore-duplicates"
        } `
        -Body $prefsBody

    Write-Host "  ✓ 邮件偏好已启用" -ForegroundColor Green
} catch {
    # Try update instead
    try {
        $upsertResponse = Invoke-RestMethod `
            -Uri "$baseUrl/rest/v1/user_email_preferences?user_id=eq.$($user.id)" `
            -Method PATCH `
            -Headers @{
                "Authorization" = "Bearer $serviceKey"
                "Content-Type" = "application/json"
            } `
            -Body $prefsBody
        Write-Host "  ✓ 邮件偏好已更新" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ 更新失败: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""

# Step 3: Send test email (morning-brief)
Write-Host "[步骤 3/3] 发送测试邮件..." -ForegroundColor Yellow
try {
    $emailResponse = Invoke-RestMethod -Uri "$baseUrl/functions/v1/morning-brief" -Method POST -Headers $headers -Body "{}"

    if ($emailResponse.success) {
        Write-Host "  ✓ 邮件发送成功" -ForegroundColor Green
        Write-Host "  ✓ 发送到: $($user.email)" -ForegroundColor Gray
        Write-Host "  ✓ 发送数量: $($emailResponse.sent)" -ForegroundColor Gray
    } else {
        Write-Host "  ⚠ 发送结果: $($emailResponse.message)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ✗ 发送失败: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   完成" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "✓ 如果启用了邮件，请检查邮箱" -ForegroundColor Green
Write-Host ""
Write-Host "按任意键退出..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
