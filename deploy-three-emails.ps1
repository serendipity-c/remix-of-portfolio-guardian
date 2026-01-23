# Deploy three daily email Edge Functions with cron jobs
# 早上9点、中午12点、下午4点半邮件

$env:SUPABASE_ACCESS_TOKEN = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
Set-Location "C:\Users\86151\remix-of-portfolio-guardian"

Write-Host "=== 部署三次邮件定时任务 ===" -ForegroundColor Cyan

# 部署早上9点邮件 (morning-brief)
Write-Host "`n[1/3] 部署早上9点邮件 (morning-brief)..." -ForegroundColor Yellow
& "C:\Users\86151\.supabase\supabase.exe" functions deploy morning-brief --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

# 部署中午12点邮件 (midday-review)
Write-Host "`n[2/3] 部署中午12点邮件 (midday-review)..." -ForegroundColor Yellow
& "C:\Users\86151\.supabase\supabase.exe" functions deploy midday-review --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

# 部署下午4点半邮件 (eod-summary)
Write-Host "`n[3/3] 部署下午4点半邮件 (eod-summary)..." -ForegroundColor Yellow
& "C:\Users\86151\.supabase\supabase.exe" functions deploy eod-summary --project-ref ayjxvejaztusajdntbkh --no-verify-jwt

Write-Host "`n=== 部署完成! ===" -ForegroundColor Green
Write-Host "`n接下来需要在 Supabase Dashboard 中配置 cron jobs:" -ForegroundColor Cyan
Write-Host "1. morning-brief: cron = '0 9 * * 1-5' (工作日早上9点)" -ForegroundColor White
Write-Host "2. midday-review: cron = '0 12 * * 1-5' (工作日中午12点)" -ForegroundColor White
Write-Host "3. eod-summary: cron = '30 16 * * 1-5' (工作日下午4点半)" -ForegroundColor White

Write-Host "`n配置步骤:" -ForegroundColor Cyan
Write-Host "1. 访问 Supabase Dashboard -> Edge Functions" -ForegroundColor White
Write-Host "2. 找到对应的函数 (morning-brief, midday-review, eod-summary)" -ForegroundColor White
Write-Host "3. 点击 'Schedule' 按钮" -ForegroundColor White
Write-Host "4. 设置 cron 表达式" -ForegroundColor White
Write-Host "5. 设置环境变量 (见下方)" -ForegroundColor White

Write-Host "`n环境变量配置:" -ForegroundColor Cyan
Write-Host "morning-brief 需要的环境变量:" -ForegroundColor White
Write-Host "  - MORNING_BRIEF_SUPABASE_URL" -ForegroundColor Gray
Write-Host "  - MORNING_BRIEF_ANON_KEY" -ForegroundColor Gray
Write-Host "  - MORNING_BRIEF_SERVICE_KEY" -ForegroundColor Gray

Write-Host "`nmidday-review 需要的环境变量:" -ForegroundColor White
Write-Host "  - MIDDAY_REVIEW_SUPABASE_URL" -ForegroundColor Gray
Write-Host "  - MIDDAY_REVIEW_ANON_KEY" -ForegroundColor Gray
Write-Host "  - MIDDAY_REVIEW_SERVICE_KEY" -ForegroundColor Gray

Write-Host "`neod-summary 需要的环境变量:" -ForegroundColor White
Write-Host "  - EOD_SUMMARY_SUPABASE_URL" -ForegroundColor Gray
Write-Host "  - EOD_SUMMARY_ANON_KEY" -ForegroundColor Gray
Write-Host "  - EOD_SUMMARY_SERVICE_KEY" -ForegroundColor Gray
