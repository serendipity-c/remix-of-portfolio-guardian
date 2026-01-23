# Setup environment variables for Edge Functions via API
$token = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
$projectRef = "ayjxvejaztusajdntbkh"

# Supabase URL
$sbaseUrl = "https://ayjxvejaztusajdntbkh.supabase.co"

# Get API keys
$apiKeys = Invoke-RestMethod -Uri "https://api.supabase.com/v1/projects/$projectRef/api-keys" `
    -Headers @{ "Authorization" = "Bearer $token" }

$anonKey = ($apiKeys | Where-Object { $_.name -eq "default" -and $_.type -eq "publishable" }).api_key
$serviceKey = ($apiKeys | Where-Object { $_.name -eq "default" -and $_.type -eq "secret" }).api_key

Write-Host "Anon Key: $anonKey" -ForegroundColor Cyan
Write-Host "Service Key: $serviceKey" -ForegroundColor Cyan

# Environment variables to set for each function
$envVars = @{
    "SUPABASE_URL" = $sbaseUrl
    "ANON_KEY" = $anonKey
    "SERVICE_ROLE_KEY" = $serviceKey
}

$functions = @("morning-brief", "midday-review", "eod-summary")

foreach ($funcName in $functions) {
    Write-Host "`n=== Setting env vars for: $funcName ===" -ForegroundColor Yellow

    foreach ($varName in $envVars.Keys) {
        $varValue = $envVars[$varName]

        Write-Host "  Setting $varName..." -ForegroundColor Gray

        try {
            $body = @{
                name = $varName
                value = $varValue
            } | ConvertTo-Json

            $response = Invoke-RestMethod -Uri "https://api.supabase.com/v1/projects/$projectRef/functions/$funcName/secrets" `
                -Method POST `
                -Headers @{
                    "Authorization" = "Bearer $token"
                    "Content-Type" = "application/json"
                } `
                -Body $body

            Write-Host "    Success!" -ForegroundColor Green
        } catch {
            Write-Host "    Error: $_" -ForegroundColor Red
        }
    }
}

Write-Host "`n=== Done! ===" -ForegroundColor Green
