$ErrorActionPreference = 'Continue'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir

$paths = @(
  "$root\\.m2repo",
  "$root\\.tool",
  "$root\\temp",
  "$root\\server\\node_modules",
  "$root\\client\\node_modules",
  "$root\\server\\logs",
  "$root\\server\\uploads",
  "$root\\server-spring\\target"
)

foreach ($p in $paths) {
  if (Test-Path $p) {
    try {
      Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction Stop
      Write-Host "Removed: $p"
    } catch {
      $msg = $_.Exception.Message
      Write-Warning ("Failed to remove {0}: {1}" -f $p, $msg)
    }
  } else {
    Write-Host "Not found: $p"
  }
}

# Remove maven build logs if present
$files = @(
  "$root\\server-spring\\maven-build-log-utf8.txt",
  "$root\\server-spring\\maven-build-log.txt"
)
foreach ($f in $files) {
  if (Test-Path $f) { Remove-Item -Force $f -ErrorAction SilentlyContinue; Write-Host "Removed: $f" }
}

Write-Host 'Cleanup complete.'
