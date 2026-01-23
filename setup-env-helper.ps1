# Setup Environment Variables Helper Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Environment Variables Setup Helper" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Define the environment variables
$envVars = @{
    "SUPABASE_URL" = "https://ayjxvejaztusajdntbkh.supabase.co"
    "ANON_KEY" = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0NDgwMTEsImV4cCI6MjA4NDAyNDAxMX0.8783n7KaHesJK9XpluSE6Euxru8lr8Va6PNKfNwlKf0"
    "SERVICE_ROLE_KEY" = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
}

# Dashboard URLs
$urls = @{
    "morning-brief" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/secrets"
    "midday-review" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/secrets"
    "eod-summary" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/secrets"
}

Write-Host "Need to add 3 environment variables for each function" -ForegroundColor Yellow
Write-Host ""

# Display environment variables
Write-Host "========================================" -ForegroundColor Green
Write-Host "   Environment Variable Values" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

foreach ($var in $envVars.GetEnumerator()) {
    Write-Host "Name: " -NoNewline
    Write-Host $var.Name -ForegroundColor Cyan
    Write-Host "Value: " -NoNewline
    Write-Host $var.Value -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Green
Write-Host "   Configuration Steps" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

$step = 1
foreach ($func in $urls.Keys) {
    Write-Host "[$step/3] Configure $func" -ForegroundColor Cyan
    Write-Host "  URL: $($urls[$func])" -ForegroundColor Gray
    Write-Host "  Add the 3 environment variables above" -ForegroundColor Gray
    Write-Host ""

    # Open in browser
    Start-Process $urls[$func]

    $step++
}

Write-Host ""
Write-Host "Press any key to continue to Cron Jobs setup..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Write-Host ""
Write-Host "Next: Setup Cron Jobs (Schedules)..." -ForegroundColor Yellow

# Open cron schedule URLs
$cronUrls = @{
    "morning-brief" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/schedules"
    "midday-review" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/schedules"
    "eod-summary" = "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/schedules"
}

$cronExpressions = @{
    "morning-brief" = "0 9 * * 1-5"
    "midday-review" = "0 12 * * 1-5"
    "eod-summary" = "30 16 * * 1-5"
}

$step = 1
foreach ($func in $cronUrls.Keys) {
    Write-Host "[$step/3] Configure $func Cron Job" -ForegroundColor Cyan
    Write-Host "  Cron Expression: $($cronExpressions[$func])" -ForegroundColor Yellow
    Write-Host "  URL: $($cronUrls[$func])" -ForegroundColor Gray
    Write-Host ""

    Start-Process $cronUrls[$func]

    $step++
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   Cron Jobs Checklist" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "  [ ] morning-brief: 0 9 * * 1-5 (9 AM weekdays)"
Write-Host "  [ ] midday-review: 0 12 * * 1-5 (12 PM weekdays)"
Write-Host "  [ ] eod-summary: 30 16 * * 1-5 (4:30 PM weekdays)"
Write-Host ""

Write-Host "Setup complete! The three daily email system is ready." -ForegroundColor Green
