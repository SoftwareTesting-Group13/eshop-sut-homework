$ErrorActionPreference = 'Stop'
$Kit = Split-Path -Parent $MyInvocation.MyCommand.Path
$Collection = Join-Path $Kit 'EShop_HW06.postman_collection.json'
$Environment = Join-Path $Kit 'EShop_HW06.postman_environment.local.json'
$ReportDir = Join-Path $Kit 'reports'
$Report = Join-Path $ReportDir 'newman-report.html'

if (-not (Get-Command newman -ErrorAction SilentlyContinue)) {
  throw "Newman is missing. Install with: npm install --global newman newman-reporter-htmlextra"
}
if (-not (Test-Path -LiteralPath $Environment)) {
  throw "Create $Environment by copying EShop_HW06.postman_environment.json and filling local values. Do not commit the local file."
}
$envData = Get-Content -LiteralPath $Environment -Raw | ConvertFrom-Json
$values = @{}
foreach ($v in $envData.values) { if ($v.enabled) { $values[$v.key] = [string]$v.value } }
$required = @('baseUrl','studentId','userAToken','userBToken','adminToken','noOrdersToken','userBOrderId','userBId')
$missing = @($required | Where-Object { -not $values.ContainsKey($_) -or [string]::IsNullOrWhiteSpace($values[$_]) })
if ($missing.Count) { throw "Fill these environment fields before running: $($missing -join ', ')" }
if ($values.baseUrl -match 'localhost|127\.0\.0\.1') {
  try { Invoke-WebRequest -Uri ($values.baseUrl.TrimEnd('/') + '/api/products') -Method Get -TimeoutSec 5 -UseBasicParsing | Out-Null }
  catch { if ($_.Exception.Response -eq $null) { throw "Cannot reach backend at $($values.baseUrl). Start the local API, then retry." } }
}
New-Item -ItemType Directory -Force -Path $ReportDir | Out-Null
& newman run $Collection --environment $Environment '--reporters=cli,htmlextra' --reporter-htmlextra-export $Report --reporter-htmlextra-omitHeaders --reporter-htmlextra-omitRequestBodies --reporter-htmlextra-omitResponseBodies
$exitCode = $LASTEXITCODE
Write-Host "HTML report: $Report"
exit $exitCode
