# Cron Jobs Configuration Helper

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Cron Jobs Configuration Helper" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$schedules = @{
    "morning-brief" = @{
        cron = "0 9 * * 1-5"
        description = "工作日早上 9:00 发送新闻摘要+预测"
        url = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/schedules"
    }
    "midday-review" = @{
        cron = "0 12 * * 1-5"
        description = "工作日中午 12:00 发送上午行情回顾"
        url = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/schedules"
    }
    "eod-summary" = @{
        cron = "30 16 * * 1-5"
        description = "工作日下午 4:30 发送全天复盘"
        url = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/schedules"
    }
}

Write-Host "需要配置 3 个定时任务:" -ForegroundColor Yellow
Write-Host ""

$step = 1
foreach ($func in $schedules.Keys) {
    $config = $schedules[$func]

    Write-Host "[$step/3] $func" -ForegroundColor Cyan
    Write-Host "  Cron 表达式: $($config.cron)" -ForegroundColor Yellow
    Write-Host "  说明: $($config.description)" -ForegroundColor Gray
    Write-Host "  配置页面: $($config.url)" -ForegroundColor Gray
    Write-Host ""

    # Open the configuration page
    Start-Process $config.url

    $step++
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   配置步骤" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. 在每个打开的页面中，找到 'Schedule' 或 'Cron' 设置" -ForegroundColor Yellow
Write-Host "2. 输入对应的 Cron 表达式" -ForegroundColor Yellow
Write-Host "3. 保存设置" -ForegroundColor Yellow
Write-Host ""

Write-Host "Cron 表达式说明:" -ForegroundColor Green
Write-Host "  格式: 分 时 日 月 星期" -ForegroundColor Gray
Write-Host "  0 9 * * 1-5  = 每天 9:00 (周一到周五)" -ForegroundColor Gray
Write-Host "  0 12 * * 1-5 = 每天 12:00 (周一到周五)" -ForegroundColor Gray
Write-Host "  30 16 * * 1-5 = 每天 16:30 (周一到周五)" -ForegroundColor Gray
Write-Host ""

Write-Host "配置完成后按任意键继续..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   配置检查清单" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "请确认以下 Cron Jobs 已配置:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  [ ] morning-brief: 0 9 * * 1-5" -ForegroundColor White
Write-Host "  [ ] midday-review: 0 12 * * 1-5" -ForegroundColor White
Write-Host "  [ ] eod-summary: 30 16 * * 1-5" -ForegroundColor White
Write-Host ""

Write-Host "配置完成后，三次每日邮件系统将自动运行！" -ForegroundColor Green
Write-Host ""
Write-Host "注意事项:" -ForegroundColor Yellow
Write-Host "  - 邮件只发送给启用了对应功能的用户" -ForegroundColor Gray
Write-Host "  - 目前没有启用的用户，所以不会发送邮件" -ForegroundColor Gray
Write-Host "  - 用户需要在应用中启用邮件通知功能" -ForegroundColor Gray
