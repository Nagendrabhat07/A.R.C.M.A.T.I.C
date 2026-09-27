# Run-LiveTest.ps1
# Run from your PowerShell terminal where ARCMATIC_API_KEY and ARCMATIC_PROJECT_ID are set.
# Example:
#   $env:ARCMATIC_API_KEY="arc_live_..."
#   $env:ARCMATIC_PROJECT_ID="arc-proj-..."
#   .\Run-LiveTest.ps1

Set-Location -Path $PSScriptRoot

if (-not $env:ARCMATIC_API_KEY -or -not $env:ARCMATIC_PROJECT_ID) {
    Write-Error "ERROR: ARCMATIC_API_KEY and ARCMATIC_PROJECT_ID must be set in your current PowerShell session."
    exit 1
}

Write-Host "`n[Run-LiveTest] API_KEY and PROJECT_ID found. Starting live test..." -ForegroundColor Cyan
node tests/live-backend-integration.mjs
exit $LASTEXITCODE
