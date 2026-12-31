$base = 'http://localhost:3000'
$ErrorActionPreference = 'Stop'

function Get-Status($url, $session) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -MaximumRedirection 0 -WebSession $session
    return @{ code = [int]$r.StatusCode; location = "$($r.Headers.Location)"; body = [string]$r.Content }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; location = "$($resp.Headers['Location'])"; body = '' }
    }
    throw
  }
}

function Post-Action($url, $fields, $session) {
  $boundary = [guid]::NewGuid().ToString()
  $nl = "`r`n"
  $chunks = New-Object System.Collections.Generic.List[string]
  foreach ($k in $fields.Keys) {
    $v = [string]$fields[$k]
    $chunks.Add("--$boundary$nl" +
                'Content-Disposition: form-data; name="' + $k + '"' + $nl +
                $nl + $v)
  }
  $body = ($chunks -join $nl) + $nl + "--$boundary--$nl"
  try {
    $r = Invoke-WebRequest -Uri $url -Method Post -Body $body `
        -Headers @{ 'Content-Type' = 'multipart/form-data; boundary=' + $boundary } `
        -MaximumRedirection 0 -UseBasicParsing -WebSession $session
    return @{ code = [int]$r.StatusCode; location = "$($r.Headers.Location)"; body = [string]$r.Content }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; location = "$($resp.Headers['Location'])"; body = '' }
    }
    throw
  }
}

function Get-ActionFields($html) {
  # No-argument actions (e.g. logout) encode as a single $ACTION_ID_ input.
  $idOnly = [regex]::Match($html, 'name="(\$ACTION_ID_[a-f0-9]+)"')
  if ($idOnly.Success) {
    $single = [ordered]@{}
    $single[$idOnly.Groups[1].Value] = ''
    return $single
  }
  # Actions with bound state (e.g. login + useActionState) use $ACTION_REF.
  $ref = [regex]::Match($html, 'name="(\$ACTION_REF_\d+)"').Groups[1].Value
  $a0  = [System.Net.WebUtility]::HtmlDecode([regex]::Match($html, 'name="(\$ACTION_\d:0)" value="([^"]*)"').Groups[2].Value)
  $a1  = [System.Net.WebUtility]::HtmlDecode([regex]::Match($html, 'name="(\$ACTION_\d:1)" value="([^"]*)"').Groups[2].Value)
  $key = [regex]::Match($html, 'name="\$ACTION_KEY" value="([^"]*)"').Groups[1].Value
  $f = [ordered]@{}
  $f[$ref] = ''
  $f['$ACTION_1:0'] = $a0
  $f['$ACTION_1:1'] = $a1
  $f['$ACTION_KEY'] = $key
  return $f
}

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Write-Output '=== A. /admin without session'
$a = Get-Status "$base/admin" $session
Write-Output ("  " + $a.code + " -> " + $a.location + "   (expect 307 /admin/login)")

Write-Output '=== B. /admin/login reachable'
$b = Get-Status "$base/admin/login" $session
Write-Output ("  " + $b.code + "   (expect 200)")

Write-Output '=== C. LOGIN (correct password) via server action'
$fields = Get-ActionFields $b.body
$fields['email'] = 'admin@okser-maroc.com'
$fields['password'] = 'okser-admin-dev'
$c = Post-Action "$base/admin/login" $fields $session
Write-Output ("  " + $c.code + " -> " + $c.location + "   (expect 303 /admin)")

Write-Output '=== D. /admin WITH the session cookie'
$d = Get-Status "$base/admin" $session
Write-Output ("  " + $d.code + "   (expect 200)")
Write-Output ("  admin-bar rendered : " + ($d.body -match 'admin-bar'))
Write-Output ("  email rendered     : " + ($d.body -match 'admin@okser-maroc.com'))
Write-Output ("  demo badge         : " + ($d.body -match 'mode d'))

Write-Output '=== E. sibling protected pages'
foreach ($p in @('/admin/offres', '/admin/images')) {
  $r = Get-Status "$base$p" $session
  Write-Output ("  " + $r.code + "  " + $p + "   (expect 200)")
}

Write-Output '=== F. /admin/login now bounces away from an active session'
$f = Get-Status "$base/admin/login" $session
Write-Output ("  " + $f.code + " -> " + $f.location + "   (expect 303/307 -> /admin)")

Write-Output '=== G. LOGOUT'
$adminBody = (Get-Status "$base/admin" $session).body
$lf = Get-ActionFields $adminBody
$g = Post-Action "$base/admin" $lf $session
Write-Output ("  " + $g.code + " -> " + $g.location + "   (expect 303 /admin/login)")

Write-Output '=== H. /admin after logout (cookie should be gone)'
$h = Get-Status "$base/admin" $session
Write-Output ("  " + $h.code + " -> " + $h.location + "   (expect 307 /admin/login)")

Write-Output '=== I. wrong password must not authenticate'
$session2 = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$p1 = Get-Status "$base/admin/login" $session2
$bad = Get-ActionFields $p1.body
$bad['email'] = 'admin@okser-maroc.com'
$bad['password'] = 'definitely-wrong'
$i = Post-Action "$base/admin/login" $bad $session2
Write-Output ("  post status: " + $i.code + "  (expect 200 = form re-rendered)")
Write-Output ("  error message shown: " + ($i.body -match 'Email ou mot de passe incorrect'))
$p2 = Get-Status "$base/admin" $session2
Write-Output ("  /admin afterwards: " + $p2.code + " -> " + $p2.location + "   (expect 307)")
