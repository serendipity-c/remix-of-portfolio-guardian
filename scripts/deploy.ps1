# Portfolio Guardian 自动部署脚本
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "🚀 Portfolio Guardian 云端监控部署" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# 第一步：打开 SQL Editor
Write-Host "📖 第 1/3 步：打开 SQL Editor..." -ForegroundColor Yellow
$projectId = "optqvbbpyclpoogazhcx"
$sqlUrl = "https://supabase.com/dashboard/project/$projectId/sql/new"
Start-Process $sqlUrl
Write-Host "✅ SQL Editor 已在浏览器中打开" -ForegroundColor Green
Write-Host ""

# 第二步：读取 SQL 文件
$sqlPath = "C:\Users\86151\remix-of-portfolio-guardian\supabase\migrations\20250116120000_complete_setup.sql"
$sqlContent = Get-Content $sqlPath -Raw -Encoding UTF8

# 复制到剪贴板
Set-Clipboard $sqlContent
Write-Host "📋 第 2/3 步：SQL 代码已复制到剪贴板" -ForegroundColor Yellow
Write-Host "✅ 代码长度: $($sqlContent.Length) 字符" -ForegroundColor Green
Write-Host ""

# 第三步：显示说明
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "📝 操作步骤：" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. 在浏览器中打开的 SQL Editor 中"
Write-Host "2. 按 Ctrl+V 粘贴 SQL 代码"
Write-Host "3. 点击右下角的 'Run' 按钮"
Write-Host "4. 等待执行完成（应该看到绿色的成功提示）"
Write-Host "5. 完成后按回车键，继续下一步..."
Write-Host ""

Write-Host "⏸️  按回车键继续..." -ForegroundColor Yellow
Read-Host

# 第四步：打开 Edge Functions 页面
Write-Host ""
Write-Host "📦 第 3/3 步：部署 Edge Functions..." -ForegroundColor Yellow
$functionsUrl = "https://supabase.com/dashboard/project/$projectId/functions"
Start-Process $functionsUrl

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "📋 Edge Functions 部署步骤：" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "在打开的 Edge Functions 页面中："
Write-Host ""
Write-Host "1. 点击 'New Function'"
Write-Host "2. Function name 输入: scheduled-monitor"
Write-Host "3. 打开文件: C:\Users\86151\remix-of-portfolio-guardian\supabase\functions\scheduled-monitor\index.ts"
Write-Host "4. 复制文件内容并粘贴"
Write-Host "5. 点击 'Deploy'"
Write-Host ""
Write-Host "6. 重复以上步骤部署 'send-notification'"
Write-Host ""

Write-Host "🔑 环境变量配置：" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. 打开: https://supabase.com/dashboard/project/$projectId/settings/functions"
Write-Host "2. 添加环境变量:"
Write-Host "   Name: RESEND_API_KEY"
Write-Host "   Value: re_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX"
Write-Host "3. 点击 Save"
Write-Host ""

Write-Host "🎉 完成后，您的云端监控就部署成功了！" -ForegroundColor Green
Write-Host ""
Write-Host "详细文档: C:\Users\86151\remix-of-portfolio-guardian\CLOUD_MONITOR_DEPLOY.md"
Write-Host ""
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
