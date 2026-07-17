param(
  [ValidateSet('auto', 'taptap-maker-paper', 'taptap-maker-pixel')]
  [string]$Theme = 'auto'
)

$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This installer is Windows-only.' }

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$node = (Get-Command node.exe -ErrorAction Stop).Source
$target = Join-Path $env:LOCALAPPDATA 'TararaWorkBuddySkin'
New-Item -ItemType Directory -Force -Path $target | Out-Null

# The launcher always uses the repository scripts and an isolated preview profile.
# It never edits WorkBuddy.exe, app.asar, or the normal WorkBuddy profile.
$launcher = Join-Path $target 'start-preview.cmd'
@"
@echo off
set "WORKBUDDY_SKIN_THEME=$Theme"
"$node" "$repo\scripts\start-preview.mjs" --theme %WORKBUDDY_SKIN_THEME%
"@ | Set-Content -LiteralPath $launcher -Encoding ASCII

$restore = Join-Path $target 'restore.cmd'
@"
@echo off
"$node" "$repo\scripts\stop-preview.mjs"
"@ | Set-Content -LiteralPath $restore -Encoding ASCII

Write-Output (ConvertTo-Json @{ installed = $true; launcher = $launcher; restore = $restore; theme = $Theme } -Compress)
