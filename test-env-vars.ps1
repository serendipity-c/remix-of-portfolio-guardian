# Test Edge Functions Environment Variables

$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$baseUrl = "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Testing Edge Functions Environment Variables" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$functions = @("morning-brief", "midday-review", "eod-summary")
$results = @()

foreach ($func in $functions) {
    Write-Host "Testing: $func" -ForegroundColor Yellow

    $url = "$baseUrl/$func"
    $headers = @{
        "Authorization" = "Bearer $serviceKey"
        "Content-Type" = "application/json"
    }

    try {
        $response = Invoke-WebRequest -Uri $url -Method POST -Headers $headers -Body "{}" -TimeoutSec 60

        $status = $response.StatusCode
        $content = $response.Content

        if ($status -eq 200 -or $status -eq 202) {
            Write-Host "  [OK] Status: $status" -ForegroundColor Green
            $result = "SUCCESS"
        } else {
            Write-Host "  [WARN] Status: $status" -ForegroundColor Yellow
            $result = "WARNING"
        }

        # Check if response contains data
        if ($content) {
            $json = $content | ConvertFrom-Json -ErrorAction SilentlyContinue
            if ($json) {
                Write-Host "  Response: Function executed successfully" -ForegroundColor Gray
            }
        }
    } catch {
        $errorDetails = $_.Exception.Message

        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode.value__
            Write-Host "  [ERROR] Status: $statusCode" -ForegroundColor Red
            Write-Host "  Error: $errorDetails" -ForegroundColor Red
            $result = "ERROR"
        } else {
            Write-Host "  [ERROR] $errorDetails" -ForegroundColor Red
            $result = "ERROR"
        }
    }

    $results += @{
        Function = $func
        Status = $result
    }

    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Test Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$allSuccess = $true
foreach ($result in $results) {
    $color = if ($result.Status -eq "SUCCESS") { "Green" } elseif ($result.Status -eq "WARNING") { "Yellow" } else { "Red" }
    Write-Host "  [$($result.Status)] $($result.Function)" -ForegroundColor $color

    if ($result.Status -ne "SUCCESS") {
        $allSuccess = $false
    }
}

Write-Host ""

if ($allSuccess) {
    Write-Host "All environment variables are configured correctly!" -ForegroundColor Green
} else {
    Write-Host "Some functions may have issues. Check the errors above." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Common issues:" -ForegroundColor Yellow
    Write-Host "  1. Environment variables not set" -ForegroundColor Gray
    Write-Host "  2. Database migration not run" -ForegroundColor Gray
    Write-Host "  3. Function code has errors" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
