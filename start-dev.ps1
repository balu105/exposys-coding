$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverDir = Join-Path $root 'server'
$clientDir = Join-Path $root 'client'
$logDir = Join-Path $root 'temp'
$serverLog = Join-Path $logDir 'server-dev.out.log'
$serverErr = Join-Path $logDir 'server-dev.err.log'
$clientLog = Join-Path $logDir 'client-dev.out.log'
$clientErr = Join-Path $logDir 'client-dev.err.log'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null
Remove-Item -Force -ErrorAction SilentlyContinue $serverLog, $serverErr, $clientLog, $clientErr

function Stop-DevProcesses {
  if ($script:serverJob) { Stop-Job $script:serverJob -ErrorAction SilentlyContinue; Remove-Job $script:serverJob -Force -ErrorAction SilentlyContinue }
  if ($script:clientJob) { Stop-Job $script:clientJob -ErrorAction SilentlyContinue; Remove-Job $script:clientJob -Force -ErrorAction SilentlyContinue }
}

Register-EngineEvent PowerShell.Exiting -Action { Stop-DevProcesses } | Out-Null

Write-Host 'Starting Exposys SecureCode backend on http://localhost:5000 ...'
$script:serverJob = Start-Job -Name exposys-backend -ArgumentList $serverDir,$serverLog,$serverErr -ScriptBlock {
  param($serverDir, $serverLog, $serverErr)
  $env:PATH = "d:\EXPOSYS CODING\temp\node-bin;" + $env:PATH
  Set-Location $serverDir
  node index.js 1>> $serverLog 2>> $serverErr
}

Write-Host 'Starting Exposys SecureCode frontend on http://localhost:5173 ...'
$script:clientJob = Start-Job -Name exposys-frontend -ArgumentList $clientDir,$clientLog,$clientErr -ScriptBlock {
  param($clientDir, $clientLog, $clientErr)
  $env:PATH = "d:\EXPOSYS CODING\temp\node-bin;" + $env:PATH
  Set-Location $clientDir
  npm.cmd run dev -- --host 127.0.0.1 --port 5173 1>> $clientLog 2>> $clientErr
}

Start-Sleep -Seconds 8

$backendOk = $false
$frontendOk = $false

try {
  $backend = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:5000/health' -TimeoutSec 10
  $backendOk = $backend.StatusCode -eq 200
} catch {}

try {
  $frontend = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:5173' -TimeoutSec 10
  $frontendOk = $frontend.StatusCode -eq 200
} catch {}

Write-Host ''
Write-Host "Backend:  $(if ($backendOk) { 'running' } else { 'not responding' })"
Write-Host "Frontend: $(if ($frontendOk) { 'running' } else { 'not responding' })"
Write-Host ''
Write-Host "Backend log:  $serverLog"
Write-Host "Backend err:  $serverErr"
Write-Host "Frontend log: $clientLog"
Write-Host "Frontend err: $clientErr"
Write-Host ''
Write-Host 'Open http://localhost:5173'
Write-Host 'Keep this terminal open. Press Ctrl+C to stop both services.'

try {
  while ($true) {
    Start-Sleep -Seconds 2
    if ((Get-Job -Id $script:serverJob.Id).State -ne 'Running') {
      Write-Host 'Backend stopped. Check temp/server-dev.err.log'
      break
    }
    if ((Get-Job -Id $script:clientJob.Id).State -ne 'Running') {
      Write-Host 'Frontend stopped. Check temp/client-dev.err.log'
      break
    }
  }
} finally {
  Stop-DevProcesses
}
