$base = 'http://localhost:3000'
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$script:fail = 0
$script:pass = 0

function Ok($cond, $msg) {
  if ($cond) { $script:pass++; Write-Output ("  [PASS] " + $msg) }
  else { $script:fail++; Write-Output ("  [FAIL] " + $msg) }
}

function Get-Status($url, $session) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -MaximumRedirection 0 -WebSession $session -TimeoutSec 15
    return @{ code = [int]$r.StatusCode; location = "$($r.Headers.Location)"; body = [string]$r.Content }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; location = "$($resp.Headers['Location'])"; body = '' }
    }
    throw
  }
}

function Post-Action($url, $fields, $session, $files) {
  $b = [guid]::NewGuid().ToString()
  $nl = "`r`n"
  $parts = New-Object System.Collections.Generic.List[string]
  foreach ($k in $fields.Keys) {
    $v = [string]$fields[$k]
    $parts.Add("--$b$nl" + 'Content-Disposition: form-data; name="' + $k + '"' + $nl + $nl + $v)
  }
  if ($files) {
    foreach ($f in $files) {
      $parts.Add("--$b$nl" + 'Content-Disposition: form-data; name="' + $f.Name + '"; filename="' + $f.FileName + '"' + $nl +
                 'Content-Type: ' + $f.ContentType + $nl + $nl + $f.Content)
    }
  }
  $body = ($parts -join $nl) + $nl + "--$b--$nl"
  $ct = 'multipart/form-data; boundary=' + $b
  try {
    $r = Invoke-WebRequest -Uri $url -Method Post -Body $body -Headers @{ 'Content-Type' = $ct } `
        -MaximumRedirection 0 -UseBasicParsing -WebSession $session -TimeoutSec 20
    return @{ code = [int]$r.StatusCode; location = "$($r.Headers.Location)"; body = [string]$r.Content; headers = $r.Headers }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; location = "$($resp.Headers['Location'])"; body = ''; headers = $resp.Headers }
    }
    throw
  }
}

function Get-FormChunk($html, $marker) {
  foreach ($f in [regex]::Matches($html, '(?s)<form\b.*?</form>')) {
    if ($f.Value.Contains($marker)) { return $f.Value }
  }
  return $null
}

function Get-ActionFields($formHtml) {
  $f = [ordered]@{}
  foreach ($m in [regex]::Matches($formHtml, 'name="(\$ACTION[^"]*)"(?:[^>]*?value="([^"]*)")?')) {
    $name = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
    $value = [System.Net.WebUtility]::HtmlDecode($m.Groups[2].Value)
    $f[$name] = $value
  }
  return $f
}

function Get-RowContaining($html, $needle) {
  $i = $html.IndexOf($needle)
  if ($i -lt 0) { return $null }
  $start = $html.LastIndexOf('<tr', $i)
  $end = $html.IndexOf('</tr>', $i)
  if ($start -lt 0 -or $end -lt 0) { return $null }
  return $html.Substring($start, $end - $start + 5)
}

function Copy-Fields($fields) {
  $c = [ordered]@{}
  foreach ($k in $fields.Keys) { $c[$k] = $fields[$k] }
  return $c
}

# ---- wait for the server --------------------------------------------------
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $r = Invoke-WebRequest "$base/" -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $ready = $true; break }
  } catch { Start-Sleep -Milliseconds 500 }
}
if (-not $ready) { Write-Output 'SERVER NOT READY'; exit 1 }

$anon = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$auth = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Write-Output '=== A. public routes without any session'
foreach ($p in @('/', '/presentation', '/candidat', '/entreprise', '/gard/gardiennage', '/gard/recrutement', '/gard/externalisation', '/contact', '/offres', '/offres/1', '/admin/login')) {
  $r = Get-Status "$base$p" $anon
  Ok ($r.code -eq 200) ("GET " + $p + " -> " + $r.code)
}

Write-Output '=== A2. legacy /gard?id= URLs permanently redirect to the slug URLs'
foreach ($x in @(@('1', 'gardiennage'), @('2', 'recrutement'), @('3', 'externalisation'))) {
  $r = Get-Status ("$base/gard?id=" + $x[0]) $anon
  Ok (($r.code -eq 308) -and $r.location.EndsWith('/gard/' + $x[1])) ("GET /gard?id=" + $x[0] + " -> " + $r.code + " " + $r.location)
}
$r = Get-Status "$base/gard/nope" $anon
Ok ($r.code -eq 404) ("GET /gard/nope -> " + $r.code)

Write-Output '=== B. admin routes without a session -> login, and noindex'
foreach ($p in @('/admin', '/admin/offres', '/admin/images')) {
  $r = Get-Status "$base$p" $anon
  Ok (($r.code -eq 307 -or $r.code -eq 303) -and $r.location.Contains('/admin/login')) ("GET " + $p + " -> " + $r.code + " " + $r.location)
}
$loginPage = Get-Status "$base/admin/login" $anon
Ok ($loginPage.code -eq 200) ("GET /admin/login -> " + $loginPage.code)
Ok $loginPage.body.Contains('noindex') 'login page is noindex'
Ok $loginPage.body.Contains('admin-email') 'login form rendered'

Write-Output '=== C. unpublished / unknown offers -> 404'
foreach ($p in @('/offres/2', '/offres/3', '/offres/zzz-not-a-real-id')) {
  $r = Get-Status "$base$p" $anon
  Ok ($r.code -eq 404) ("GET " + $p + " -> " + $r.code)
}

Write-Output '=== D. login: session cookie must be HttpOnly'
$lf = Get-ActionFields (Get-FormChunk $loginPage.body 'admin-email')
$lf['email'] = 'admin@okser-maroc.com'
$lf['password'] = 'okser-admin-dev'
$lg = Post-Action "$base/admin/login" $lf $auth $null
Ok (($lg.code -eq 303 -or $lg.code -eq 307) -and $lg.location.Contains('/admin')) ("login -> " + $lg.code + " " + $lg.location)
$setCookie = ''
try { $setCookie = [string]$lg.headers['Set-Cookie'] } catch { $setCookie = '' }
Ok $setCookie.Contains('HttpOnly') 'Set-Cookie carries HttpOnly'
Ok $lg.location -ne '' 'redirect after login present'

Write-Output '=== E. authenticated baseline (no mutations yet)'
$adm0 = Get-Status "$base/admin" $auth
Ok ($adm0.code -eq 200) ("GET /admin -> " + $adm0.code)
Ok $adm0.body.Contains('noindex') 'admin dashboard is noindex'
$r0 = Get-RowContaining $adm0.body 'Yassine El Amrani'
Ok ($r0 -and $r0.Contains('status-new')) 'row 1 baseline: status-new'
$ao0 = Get-Status "$base/admin/offres" $auth
Ok $ao0.body.Contains('id="offer-title"') 'offer create form present'
$im0 = Get-Status "$base/admin/images" $auth
$im0Thumbs = [regex]::Matches($im0.body, 'admin-thumb-card').Count
Ok ($im0Thumbs -eq 0) ("image tiles baseline: " + $im0Thumbs)

Write-Output '=== F. extract action references, then replay them ANONYMOUSLY'
$saveFields = Copy-Fields (Get-ActionFields (Get-FormChunk $ao0.body 'id="offer-title"'))
$saveFields['title'] = 'Anon Attack Offer'
$saveFields['location'] = 'Nowhere'
$saveFields['description'] = 'Must never be created without an admin session present.'
$saveFields['status'] = 'open'

$delOfferFields = Copy-Fields (Get-ActionFields (Get-FormChunk $ao0.body 'value="1"'))
$delOfferFields['id'] = '1'

$appFields = Copy-Fields (Get-ActionFields (Get-FormChunk $adm0.body 'value="mock_app_1"'))
$appFields['id'] = 'mock_app_1'
$appFields['status'] = 'accepted'

$uploadFields = Copy-Fields (Get-ActionFields (Get-FormChunk $im0.body 'id="image-file"'))
$svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="blue"/></svg>'
$uploadFiles = @(@{ Name = 'image'; FileName = 'anon-attack.svg'; ContentType = 'image/svg+xml'; Content = $svg })

$a1 = Post-Action "$base/admin/offres" $saveFields $anon $null
Ok (($a1.code -eq 303 -or $a1.code -eq 307) -and $a1.location.Contains('/admin/login')) ("saveOfferAction anon -> " + $a1.code + " " + $a1.location)
$a2 = Post-Action "$base/admin/offres" $delOfferFields $anon $null
Ok (($a2.code -eq 303 -or $a2.code -eq 307) -and $a2.location.Contains('/admin/login')) ("deleteOfferAction anon -> " + $a2.code + " " + $a2.location)
$a3 = Post-Action "$base/admin" $appFields $anon $null
Ok (($a3.code -eq 303 -or $a3.code -eq 307) -and $a3.location.Contains('/admin/login')) ("setApplicationStatusAction anon -> " + $a3.code + " " + $a3.location)
$a4 = Post-Action "$base/admin/images" $uploadFields $anon $uploadFiles
Ok (($a4.code -eq 303 -or $a4.code -eq 307) -and $a4.location.Contains('/admin/login')) ("uploadImageAction anon -> " + $a4.code + " " + $a4.location)

Write-Output '=== G. the rejected calls changed nothing'
$g1 = Get-Status "$base/offres/1" $auth
Ok ($g1.code -eq 200) ("seed offer 1 survived: /offres/1 -> " + $g1.code)
$g2 = Get-Status "$base/admin/offres" $auth
Ok (-not $g2.body.Contains('Anon Attack Offer')) 'no offer created anonymously'
$g3 = Get-Status "$base/admin" $auth
$g3row = Get-RowContaining $g3.body 'Yassine El Amrani'
Ok ($g3row -and $g3row.Contains('status-new')) 'application status unchanged'
$g4 = Get-Status "$base/admin/images" $auth
$g4Thumbs = [regex]::Matches($g4.body, 'admin-thumb-card').Count
Ok ($g4Thumbs -eq 0) ("no image uploaded anonymously: tiles = " + $g4Thumbs)
$g5 = Get-Status "$base/offres" $auth
Ok $g5.body.Contains('Relations clients') 'public offer list intact'

Write-Output '=== H. deleteImageAction rejected anonymously (real image this time)'
$up = Post-Action "$base/admin/images" $uploadFields $auth $uploadFiles
Ok ($up.code -eq 200) ("authed upload -> " + $up.code)
$im1 = Get-Status "$base/admin/images" $auth
$im1Thumbs = [regex]::Matches($im1.body, 'admin-thumb-card').Count
Ok ($im1Thumbs -eq 1) ("tiles after authed upload: " + $im1Thumbs)
$delImgFields = Copy-Fields (Get-ActionFields (Get-FormChunk $im1.body 'name="name"'))
$delImgFields['name'] = 'anon-attack.svg'
$d1 = Post-Action "$base/admin/images" $delImgFields $anon $null
Ok (($d1.code -eq 303 -or $d1.code -eq 307) -and $d1.location.Contains('/admin/login')) ("deleteImageAction anon -> " + $d1.code + " " + $d1.location)
$im2 = Get-Status "$base/admin/images" $auth
$im2Thumbs = [regex]::Matches($im2.body, 'admin-thumb-card').Count
Ok ($im2Thumbs -eq 1) ("image survived anonymous delete: tiles = " + $im2Thumbs)
$d2 = Post-Action "$base/admin/images" $delImgFields $auth $null
Ok ($d2.code -eq 200) ("authed delete -> " + $d2.code)
$im3 = Get-Status "$base/admin/images" $auth
$im3Thumbs = [regex]::Matches($im3.body, 'admin-thumb-card').Count
Ok ($im3Thumbs -eq 0) ("tiles after authed delete: " + $im3Thumbs)

Write-Output '=== I. step 3 protections still hold'
$badgesBefore = [regex]::Matches((Get-Status "$base/admin" $auth).body, 'status-badge').Count
$detail = Get-Status "$base/offres/1" $anon
$hp = Get-ActionFields (Get-FormChunk $detail.body 'name="cv"')
$hp['offerId'] = '1'
$hp['fullName'] = 'Bot User'
$hp['email'] = 'bot@example.com'
$hp['phone'] = '+212600000001'
$hp['city'] = 'Agadir'
$hp['message'] = 'Automated submission that should never be stored anywhere.'
$hp['human'] = 'BOT123'
$hp['website'] = 'http://spam.example'
$cvFile = @(@{ Name = 'cv'; FileName = 'cv.pdf'; ContentType = 'application/pdf'; Content = '%PDF-1.4 fake' })
$hpResp = Post-Action "$base/offres/1" $hp $anon $cvFile
Ok $hpResp.body.Contains('form-success') 'honeypot gets fake success'
$badgesAfterHoney = [regex]::Matches((Get-Status "$base/admin" $auth).body, 'status-badge').Count
Ok ($badgesAfterHoney -eq $badgesBefore) ("honeypot stored nothing: badges " + $badgesBefore + " -> " + $badgesAfterHoney)

$rateOk = $true
$rateBlocked = $false
for ($i = 1; $i -le 4; $i++) {
  $d = Get-Status "$base/offres/1" $anon
  $f = Get-ActionFields (Get-FormChunk $d.body 'name="cv"')
  $f['offerId'] = '1'
  $f['fullName'] = 'Rate Test User'
  $f['email'] = 'rate.final@example.com'
  $f['phone'] = '+212600000002'
  $f['city'] = 'Agadir'
  $f['message'] = 'Rate limit regression number ' + $i + ' for the final suite.'
  $f['human'] = 'RT' + $i
  $f['website'] = ''
  $rf = @(@{ Name = 'cv'; FileName = 'cv.pdf'; ContentType = 'application/pdf'; Content = '%PDF-1.4 fake' })
  $rr = Post-Action "$base/offres/1" $f $anon $rf
  if ($i -le 3) { if (-not $rr.body.Contains('form-success')) { $rateOk = $false } }
  else { if ($rr.body.Contains('Trop de')) { $rateBlocked = $true } }
}
Ok $rateOk '3 valid submissions accepted'
Ok $rateBlocked '4th submission same email rate-limited'

Write-Output '=== J. logout and guard re-engagement'
$admL = Get-Status "$base/admin" $auth
$lo = Get-ActionFields (Get-FormChunk $admL.body '$ACTION_ID_')
$lr = Post-Action "$base/admin" $lo $auth $null
Ok (($lr.code -eq 303 -or $lr.code -eq 307) -and $lr.location.Contains('/admin/login')) ("logout -> " + $lr.code + " " + $lr.location)
$after = Get-Status "$base/admin" $auth
Ok (($after.code -eq 307 -or $after.code -eq 303) -and $after.location.Contains('/admin/login')) ("guard re-engaged -> " + $after.code)

Write-Output ''
Write-Output ("RESULT: " + $script:pass + " passed, " + $script:fail + " failed")
if ($script:fail -gt 0) { exit 1 }
