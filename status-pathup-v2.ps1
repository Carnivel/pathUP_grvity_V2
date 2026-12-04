$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot 'Path_Up/pathup_backend'
Push-Location -LiteralPath $backend
try {
    & python -B v2_lifecycle.py status
    if ($LASTEXITCODE -ne 0) { throw "PathUp V2 status failed (exit $LASTEXITCODE)." }
} finally {
    Pop-Location
}
