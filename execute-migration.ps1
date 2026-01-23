# Execute database migration via API
$token = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
$projectRef = "ayjxvejaztusajdntbkh"
$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"

# Read SQL from file
$sql = Get-Content "C:\Users\86151\remix-of-portfolio-guardian\migrate.sql" -Raw

Write-Host "Executing database migration..." -ForegroundColor Cyan

# Try to execute via Supabase Management API
$body = @{
    sql = $sql
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "https://api.supabase.com/v1/projects/$projectRef/database/query" `
        -Method POST `
        -Headers @{
            "Authorization" = "Bearer $token"
            "Content-Type" = "application/json"
        } `
        -Body $body

    Write-Host "Migration executed successfully!" -ForegroundColor Green
    Write-Host $response
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}

Write-Host "`nMigration SQL:" -ForegroundColor Gray
Write-Host $sql
