$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This script is Windows-only.' }
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
& node (Join-Path $repo 'scripts/stop-preview.mjs')
Write-Output 'Windows Tarara preview stopped; WorkBuddy installation and normal profile were not modified.'
