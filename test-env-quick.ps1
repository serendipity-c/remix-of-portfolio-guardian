$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
$headers = @{
    "Authorization" = "Bearer $serviceKey"
    "Content-Type" = "application/json"
}

try {
    $response = Invoke-WebRequest -Uri "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/test-env" -Method GET -Headers $headers -TimeoutSec 30
    Write-Host $response.Content
} catch {
    Write-Host "Error: $($_.Exception.Message)"
}
