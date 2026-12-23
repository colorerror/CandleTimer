param([switch]$SkipBuild)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not $SkipBuild) {
  & npm.cmd test
  if ($LASTEXITCODE -ne 0) { throw 'Tests failed; deployment cancelled.' }
  & npm.cmd run dist -- --win
  if ($LASTEXITCODE -ne 0) { throw 'Build failed; deployment cancelled.' }
}
$package = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'package.json') -Raw | ConvertFrom-Json
$installer = Join-Path $PSScriptRoot "dist\Candle Bell Setup $($package.version).exe"
if (-not (Test-Path -LiteralPath $installer)) { throw "Installer missing: $installer" }
$installRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs\candle-bell'))
$executable = Join-Path $installRoot 'Candle Bell.exe'
# Stop only this installation, preserving other Electron applications.
Get-Process -Name 'Candle Bell' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $executable } | Stop-Process -Force
$install = Start-Process -FilePath $installer -ArgumentList @('/S', "/D=$installRoot") -WindowStyle Hidden -Wait -PassThru
if ($install.ExitCode -ne 0) { throw "Installer failed: $($install.ExitCode)" }
if (-not (Test-Path -LiteralPath $executable)) { throw "Installed executable missing: $executable" }
Start-Process -FilePath $executable -WorkingDirectory $installRoot
Start-Sleep -Seconds 3
$running = Get-Process -Name 'Candle Bell' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $executable }
if (-not $running) { throw 'Application did not stay running.' }
Write-Output "Deployed version $($package.version): $executable"
Write-Output 'User settings are preserved in the Electron userData directory.'
