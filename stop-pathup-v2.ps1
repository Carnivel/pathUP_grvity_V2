$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot 'Path_Up/pathup_backend'
Push-Location -LiteralPath $backend
try {
    & python -B v2_lifecycle.py stop
    if ($LASTEXITCODE -ne 0) { throw "PathUp V2 stop failed (exit $LASTEXITCODE)." }
} finally {
    Pop-Location
}
