$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$url = "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/morning-brief"

Write-Host "Sending test morning brief email..." -ForegroundColor Cyan
Write-Host ""

try {
    $headers = @{
        "Authorization" = "Bearer $serviceKey"
        "Content-Type" = "application/json"
    }
    $body = "{}"

    $response = Invoke-WebRequest -Uri $url -Method POST -Headers $headers -Body $body -TimeoutSec 90
    $result = $response.Content | ConvertFrom-Json

    Write-Host "Success!" -ForegroundColor Green
    Write-Host "Result:" -ForegroundColor Gray
    Write-Host ($result | ConvertTo-Json -Depth 10)

    if ($result.success) {
        Write-Host ""
        Write-Host "Email sent to:" -ForegroundColor Yellow
        foreach ($r in $result.results) {
            Write-Host "  - $($r.email) : $($r.status)" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails) {
        Write-Host "Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
