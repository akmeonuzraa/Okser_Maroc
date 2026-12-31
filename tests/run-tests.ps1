# OKSER Maroc - full E2E test runner.
#
# Builds the app, then runs the suites in tests/ against `next start`.
# The server is restarted once per GROUP (not per suite) because some
# suites share mock-mode state on purpose:
#   - group "legacy step 2/3": test-apply2 expects the rate-limit state
#     that test-apply built with the same email on the same server.
#   - every other group starts from clean seeds (status-new rows, 2
#     message seeds, no offers/images created by earlier suites).
#
#   npm test                 build + run all suites
#   npm test -- -SkipBuild   reuse an existing .next build
#
# Gating:
#   - test-step4/5/messages.ps1 exit non-zero on any failed Ok() check.
#   - the three legacy Step 2/3 suites only print results; this runner also
#     fails them if their output contains a ': False' or '[FAIL]' line.
#
# ASCII-only on purpose: Windows PowerShell 5.1 reads BOM-less files as ANSI.

param(
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$port = 3000

$gating = @('test-step4.ps1', 'test-step5.ps1', 'test-messages.ps1')

$groups = @(
  @{ Name = 'legacy step 2/3'; Suites = @('test-admin-login.ps1', 'test-apply.ps1', 'test-apply2.ps1') },
  @{ Name = 'step 4'; Suites = @('test-step4.ps1') },
  @{ Name = 'step 5'; Suites = @('test-step5.ps1') },
  @{ Name = 'public message forms'; Suites = @('test-messages.ps1') }
)

function Write-Banner($text) {
  Write-Output ''
  Write-Output ('=== ' + $text)
}

# --- 0. refuse to run if something else owns port 3000 -----------------------
$busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($busy) {
  Write-Output ('FATAL: port ' + $port + ' is already in use (PID ' + $busy[0].OwningProcess + ').')
  Write-Output 'Stop that process first so the suites run against a known server.'
  exit 1
}

# --- 1. build ----------------------------------------------------------------
if ($SkipBuild) {
  Write-Banner 'build skipped (-SkipBuild)'
  if (-not (Test-Path (Join-Path $root '.next'))) {
    Write-Output 'FATAL: -SkipBuild given but .next does not exist.'
    exit 1
  }
} else {
  Write-Banner 'npm run build'
  Push-Location $root
  try {
    & npm run build
    if ($LASTEXITCODE -ne 0) {
      Write-Output 'FATAL: build failed.'
      exit 1
    }
  } finally {
    Pop-Location
  }
}

# --- 2. server helpers -------------------------------------------------------
$script:serverProc = $null

function Start-TestServer {
  $script:serverProc = Start-Process -FilePath 'node.exe' `
    -ArgumentList 'node_modules\next\dist\bin\next', 'start' `
    -WorkingDirectory $root -WindowStyle Hidden -PassThru
  for ($i = 0; $i -lt 60; $i++) {
    try {
      $r = Invoke-WebRequest -Uri "http://localhost:$port/" -UseBasicParsing -TimeoutSec 2
      if ($r.StatusCode -eq 200) { return $true }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  return $false
}

function Stop-TestServer {
  if ($script:serverProc -and -not $script:serverProc.HasExited) {
    # /T kills the whole tree (next may fork its server child).
    & taskkill /PID $script:serverProc.Id /T /F 2>&1 | Out-Null
  }
  $script:serverProc = $null
  for ($i = 0; $i -lt 20; $i++) {
    $left = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if (-not $left) { return }
    Start-Sleep -Milliseconds 250
  }
}

# --- 3. run every group ------------------------------------------------------
$results = @()

foreach ($group in $groups) {
  Write-Banner ('group: ' + $group.Name)
  Stop-TestServer
  $ready = Start-TestServer
  if (-not $ready) {
    Write-Output 'FATAL: server did not answer on port ' + $port
    foreach ($suite in $group.Suites) {
      $results += [pscustomobject]@{ Suite = $suite; Passed = $false; Detail = 'server never became ready' }
    }
    continue
  }

  foreach ($suite in $group.Suites) {
    $path = Join-Path $PSScriptRoot $suite
    if (-not (Test-Path $path)) {
      $results += [pscustomobject]@{ Suite = $suite; Passed = $false; Detail = 'script not found' }
      continue
    }

    Write-Banner $suite
    $out = & powershell -NoProfile -ExecutionPolicy Bypass -File $path 2>&1
    $code = $LASTEXITCODE
    $out | ForEach-Object { Write-Output $_ }

    if ($gating -contains $suite) {
      $passed = ($code -eq 0)
      $detail = 'exit code ' + $code
    } else {
      $badLines = @($out | Where-Object { "$_" -match ': False' -or "$_" -match '\[FAIL\]' })
      $passed = ($badLines.Count -eq 0 -and $code -eq 0)
      $detail = $badLines.Count.ToString() + ' failed line(s), exit ' + $code
    }
    $results += [pscustomobject]@{ Suite = $suite; Passed = $passed; Detail = $detail }
  }
}

Stop-TestServer

# --- 4. summary --------------------------------------------------------------
Write-Banner 'SUMMARY'
$failed = 0
foreach ($r in $results) {
  $mark = 'PASS'
  if (-not $r.Passed) { $mark = 'FAIL'; $failed++ }
  Write-Output ('  [' + $mark + '] ' + $r.Suite + '  (' + $r.Detail + ')')
}
Write-Output ''
if ($failed -gt 0) {
  Write-Output ('RESULT: ' + $failed + ' suite(s) failed')
  exit 1
}
Write-Output 'RESULT: all suites passed'
exit 0
