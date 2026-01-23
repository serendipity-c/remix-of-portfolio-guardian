# Check and diagnose issues

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Diagnosing Issues" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check 1: Test database connection
Write-Host "[1/3] Testing database connection..." -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "https://ayjxvejaztusajdntbkh.supabase.co/rest/v1/" -Method GET -TimeoutSec 10
    Write-Host "  [OK] Database is accessible" -ForegroundColor Green
} catch {
    Write-Host "  [ERROR] Cannot connect to database" -ForegroundColor Red
}

Write-Host ""

# Check 2: Test if the new columns exist
Write-Host "[2/3] Checking database migration..." -ForegroundColor Yellow

$anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0NDgwMTEsImV4cCI6MjA4NDAyNDAxMX0.8783n7KaHesJK9XpluSE6Euxru8lr8Va6PNKfNwlKf0"

try {
    $headers = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $anonKey"
    }

    # Try to select from user_email_preferences with new columns
    $response = Invoke-RestMethod -Uri "https://ayjxvejaztusajdntbkh.supabase.co/rest/v1/user_email_preferences?select=morning_brief,midday_review,eod_summary" -Method GET -Headers $headers

    Write-Host "  [OK] Database migration completed" -ForegroundColor Green
    Write-Host "  New columns exist in database" -ForegroundColor Gray
} catch {
    $errorMsg = $_.Exception.Message

    if ($errorMsg -match "column.*does not exist" -or $errorMsg -match "42703") {
        Write-Host "  [ERROR] Database migration NOT run" -ForegroundColor Red
        Write-Host "  The new columns (morning_brief, midday_review, eod_summary) do not exist" -ForegroundColor Red
    } else {
        Write-Host "  [WARN] Could not verify migration: $errorMsg" -ForegroundColor Yellow
    }
}

Write-Host ""

# Check 3: Provide direct links to configure
Write-Host "[3/3] Configuration Links" -ForegroundColor Yellow
Write-Host ""

Write-Host "Environment Variables (Secrets) Configuration:" -ForegroundColor Cyan
Write-Host "  morning-brief: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/secrets" -ForegroundColor Gray
Write-Host "  midday-review: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/secrets" -ForegroundColor Gray
Write-Host "  eod-summary:   https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/secrets" -ForegroundColor Gray
Write-Host ""

Write-Host "Database Migration:" -ForegroundColor Cyan
Write-Host "  https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/sql/new" -ForegroundColor Gray
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Required Actions" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. Configure environment variables for each function" -ForegroundColor Yellow
Write-Host "   Each function needs 3 environment variables:" -ForegroundColor Gray
Write-Host "   - SUPABASE_URL" -ForegroundColor Gray
Write-Host "   - ANON_KEY" -ForegroundColor Gray
Write-Host "   - SERVICE_ROLE_KEY" -ForegroundColor Gray
Write-Host ""

Write-Host "2. Run database migration" -ForegroundColor Yellow
Write-Host "   See SETUP_GUIDE.md for the SQL script" -ForegroundColor Gray
Write-Host ""

Write-Host "3. Configure Cron Jobs (optional)" -ForegroundColor Yellow
Write-Host "   morning-brief: 0 9 * * 1-5" -ForegroundColor Gray
Write-Host "   midday-review: 0 12 * * 1-5" -ForegroundColor Gray
Write-Host "   eod-summary:   30 16 * * 1-5" -ForegroundColor Gray
Write-Host ""

Write-Host "Press any key to open Dashboard links..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Open the configuration pages
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/secrets"
Start-Process "https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/sql/new"
