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
    return @{ code = [int]$r.StatusCode; location = "$($r.Headers.Location)"; body = [string]$r.Content }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; location = "$($resp.Headers['Location'])"; body = '' }
    }
    throw
  }
}

# First <form>...</form> chunk containing the literal marker.
function Get-FormChunk($html, $marker) {
  foreach ($f in [regex]::Matches($html, '(?s)<form\b.*?</form>')) {
    if ($f.Value.Contains($marker)) { return $f.Value }
  }
  return $null
}

# All $ACTION_* hidden inputs of one form (HTML-decoded), ordered.
function Get-ActionFields($formHtml) {
  $f = [ordered]@{}
  foreach ($m in [regex]::Matches($formHtml, 'name="(\$ACTION[^"]*)"(?:[^>]*?value="([^"]*)")?')) {
    $name = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
    $value = [System.Net.WebUtility]::HtmlDecode($m.Groups[2].Value)
    $f[$name] = $value
  }
  return $f
}

# The <tr> that contains a literal needle (row-level assertions).
function Get-RowContaining($html, $needle) {
  $i = $html.IndexOf($needle)
  if ($i -lt 0) { return $null }
  $start = $html.LastIndexOf('<tr', $i)
  $end = $html.IndexOf('</tr>', $i)
  if ($start -lt 0 -or $end -lt 0) { return $null }
  return $html.Substring($start, $end - $start + 5)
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

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Write-Output '=== 0. public pages still render (regression)'
foreach ($p in @('/', '/offres', '/offres/1', '/presentation', '/candidat', '/entreprise', '/contact', '/gard/gardiennage', '/admin/login')) {
  $r = Get-Status "$base$p" $session
  Ok ($r.code -eq 200) ("GET " + $p + " -> " + $r.code)
}
$detail = (Get-Status "$base/offres/1" $session).body
Ok $detail.Contains('Postuler') 'apply form still on /offres/1'

Write-Output '=== 0b. non-published offers are not publicly viewable'
foreach ($p in @('/offres/2', '/offres/3', '/offres/does-not-exist')) {
  $r = Get-Status "$base$p" $session
  Ok ($r.code -eq 404) ("GET " + $p + " -> " + $r.code + " (expect 404)")
}

Write-Output '=== 1. anonymous guard on the three admin pages'
foreach ($p in @('/admin', '/admin/offres', '/admin/images')) {
  $r = Get-Status "$base$p" $session
  Ok (($r.code -eq 307 -or $r.code -eq 303) -and $r.location.Contains('/admin/login')) ("GET " + $p + " -> " + $r.code + " " + $r.location)
}

Write-Output '=== 2. login'
$login = Get-Status "$base/admin/login" $session
$lf = Get-ActionFields (Get-FormChunk $login.body 'admin-email')
Ok ($lf.Count -gt 0) ("login action fields found: " + $lf.Count)
$lf['email'] = 'admin@okser-maroc.com'
$lf['password'] = 'okser-admin-dev'
$lg = Post-Action "$base/admin/login" $lf $session $null
Ok (($lg.code -eq 303 -or $lg.code -eq 307) -and $lg.location.Contains('/admin')) ("login -> " + $lg.code + " " + $lg.location)

Write-Output '=== 3. dashboard content'
$d = Get-Status "$base/admin" $session
Ok ($d.code -eq 200) ("GET /admin -> " + $d.code)
Ok $d.body.Contains('admin-bar') 'admin bar rendered'
Ok $d.body.Contains('admin-nav') 'admin nav rendered'
Ok $d.body.Contains('stat-chip') 'stats chips rendered'
Ok $d.body.Contains('Yassine El Amrani') 'seeded application row 1'
Ok $d.body.Contains('status-new') 'row 1 has status-new badge'
Ok $d.body.Contains('Accepter') 'accept button present'
Ok $d.body.Contains('Relations clients') 'offer title mapped onto application row'
$spont = $d.body.Contains('Spontan')
Ok $spont 'spontaneous application labelled'

Write-Output '=== 4. offers: list all statuses'
$ao = Get-Status "$base/admin/offres" $session
Ok ($ao.code -eq 200) ("GET /admin/offres -> " + $ao.code)
Ok $ao.body.Contains('status-open') 'seeded open offer listed'
Ok $ao.body.Contains('status-draft') 'seeded draft offer listed'
Ok $ao.body.Contains('status-closed') 'seeded closed offer listed'
Ok $ao.body.Contains('id="offer-title"') 'create form present in server HTML'
Ok $ao.body.Contains('stat-chip') 'status stats rendered'

Write-Output '=== 5. offers: create'
$cf = Get-FormChunk $ao.body 'id="offer-title"'
$af = Get-ActionFields $cf
Ok ($af.Count -gt 0) ("save action fields found: " + $af.Count)
$af['title'] = 'E2E Test Offer'
$af['location'] = 'Agadir'
$af['description'] = 'Created by the step 4 end to end test suite for the admin dashboard.'
$af['status'] = 'open'
$cr = Post-Action "$base/admin/offres" $af $session $null
Ok ($cr.code -eq 200) ("create POST -> " + $cr.code)
Ok $cr.body.Contains('E2E Test Offer') 'create response re-renders the new offer'
$pub = Get-Status "$base/offres" $session
Ok $pub.body.Contains('E2E Test Offer') 'new offer visible on public /offres'
$m = [regex]::Match($pub.body, 'href="/offres/(mock_[^"]+)"')
Ok $m.Success 'new offer id extracted from public list'
$newId = $m.Groups[1].Value
Write-Output ("  new offer id: " + $newId)

Write-Output '=== 6. offers: edit -> draft (unpublish)'
$ao2 = Get-Status "$base/admin/offres" $session
$ef = Get-FormChunk $ao2.body 'id="offer-title"'
$ef2 = Get-ActionFields $ef
$ef2['id'] = $newId
$ef2['title'] = 'E2E Test Offer'
$ef2['location'] = 'Agadir'
$ef2['description'] = 'Created by the step 4 end to end test suite for the admin dashboard.'
$ef2['status'] = 'draft'
$er = Post-Action "$base/admin/offres" $ef2 $session $null
Ok ($er.code -eq 200) ("edit POST -> " + $er.code)
$pub2 = Get-Status "$base/offres" $session
Ok (-not $pub2.body.Contains('E2E Test Offer')) 'draft offer hidden from /offres'
$det = Get-Status "$base/offres/$newId" $session
Ok ($det.code -eq 404) ("draft offer detail -> " + $det.code + " (expect 404)")
$ao3 = Get-Status "$base/admin/offres" $session
$row = Get-RowContaining $ao3.body 'E2E Test Offer'
Ok ($row -and $row.Contains('status-draft')) 'admin row shows draft badge'

Write-Output '=== 7. offers: delete'
$ao4 = Get-Status "$base/admin/offres" $session
$df = Get-FormChunk $ao4.body ('value="' + $newId + '"')
Ok ($null -ne $df) 'delete form found for the created offer'
$df2 = Get-ActionFields $df
$df2['id'] = $newId
$dr = Post-Action "$base/admin/offres" $df2 $session $null
Ok ($dr.code -eq 200) ("delete POST -> " + $dr.code)
Ok (-not $dr.body.Contains('E2E Test Offer')) 'delete response no longer lists the offer'
$ao5 = Get-Status "$base/admin/offres" $session
Ok (-not $ao5.body.Contains('E2E Test Offer')) 'offer removed from admin list'
$pub3 = Get-Status "$base/offres" $session
Ok (-not $pub3.body.Contains('E2E Test Offer')) 'offer removed from public list'

Write-Output '=== 8. applications: accept row 1, decline row 2'
$d1 = Get-Status "$base/admin" $session
$accForm = Get-FormChunk $d1.body ('value="mock_app_1"')
Ok ($null -ne $accForm) 'row 1 decision form found'
$acc = Get-ActionFields $accForm
$acc['id'] = 'mock_app_1'
$acc['status'] = 'accepted'
$ar = Post-Action "$base/admin" $acc $session $null
Ok ($ar.code -eq 200) ("accept POST -> " + $ar.code)
$d2 = Get-Status "$base/admin" $session
$r1 = Get-RowContaining $d2.body 'Yassine El Amrani'
Ok ($r1 -and $r1.Contains('status-accepted')) 'row 1 now accepted'

$decForm = Get-FormChunk $d2.body ('value="mock_app_2"')
Ok ($null -ne $decForm) 'row 2 decision form found'
$dec = Get-ActionFields $decForm
$dec['id'] = 'mock_app_2'
$dec['status'] = 'declined'
$dr2 = Post-Action "$base/admin" $dec $session $null
Ok ($dr2.code -eq 200) ("decline POST -> " + $dr2.code)
$d3 = Get-Status "$base/admin" $session
$r2 = Get-RowContaining $d3.body 'Fatima Zahra Bennis'
Ok ($r2 -and $r2.Contains('status-declined')) 'row 2 now declined'
$r3 = Get-RowContaining $d3.body 'Mohamed Ouhssaine'
Ok ($r3 -and $r3.Contains('status-declined')) 'row 3 untouched (still declined)'

Write-Output '=== 9. images: upload banner override'
$im = Get-Status "$base/admin/images" $session
Ok ($im.code -eq 200) ("GET /admin/images -> " + $im.code)
Ok $im.body.Contains('id="image-file"') 'upload form present'
$uf = Get-FormChunk $im.body 'id="image-file"'
$ua = Get-ActionFields $uf
Ok ($ua.Count -gt 0) ("upload action fields found: " + $ua.Count)
$svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="red"/></svg>'
$files = @(@{ Name = 'image'; FileName = 'banner-contact.svg'; ContentType = 'image/svg+xml'; Content = $svg })
$up = Post-Action "$base/admin/images" $ua $session $files
Ok ($up.code -eq 200) ("upload POST -> " + $up.code)
Ok $up.body.Contains('banner-contact.svg') 'upload response mentions the file'
$im2 = Get-Status "$base/admin/images" $session
Ok $im2.body.Contains('banner-contact.svg') 'image listed in manager'
Ok $im2.body.Contains('banner-tag') 'banner override badge shown'
$contact = Get-Status "$base/contact" $session
Ok $contact.body.Contains('background-image') 'contact banner uses the uploaded override'
$pres = Get-Status "$base/presentation" $session
Ok (-not $pres.body.Contains('background-image')) 'other banners untouched (no inline override)'

Write-Output '=== 10. images: delete (override reverts)'
$im3 = Get-Status "$base/admin/images" $session
$delImg = Get-FormChunk $im3.body 'name="name"'
Ok ($null -ne $delImg) 'image delete form found'
$da = Get-ActionFields $delImg
$da['name'] = 'banner-contact.svg'
$dd = Post-Action "$base/admin/images" $da $session $null
Ok ($dd.code -eq 200) ("delete POST -> " + $dd.code)
$ddThumbs = [regex]::Matches($dd.body, 'admin-thumb-card').Count
Ok ($ddThumbs -eq 0) ("delete response image tiles: " + $ddThumbs + " (expect 0)")
$im4 = Get-Status "$base/admin/images" $session
$thumbs = [regex]::Matches($im4.body, 'admin-thumb-card').Count
Ok ($thumbs -eq 0) ("image tiles after delete: " + $thumbs + " (expect 0)")
$contact2 = Get-Status "$base/contact" $session
Ok (-not $contact2.body.Contains('background-image')) 'contact banner reverted to CSS background'

Write-Output '=== 11. unauthenticated action POST is rejected'
$ao6 = Get-Status "$base/admin/offres" $session
$anonFields = Get-ActionFields (Get-FormChunk $ao6.body 'id="offer-title"')
$anonFields['title'] = 'Anon Attack Offer'
$anonFields['location'] = 'Nowhere'
$anonFields['description'] = 'This offer must never be created without an admin session.'
$anonFields['status'] = 'open'
$anonSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$an = Post-Action "$base/admin/offres" $anonFields $anonSession $null
Ok (($an.code -eq 303 -or $an.code -eq 307) -and $an.location.Contains('/admin/login')) ("anon POST -> " + $an.code + " " + $an.location + " (expect redirect to login)")
$ao7 = Get-Status "$base/admin/offres" $session
Ok (-not $ao7.body.Contains('Anon Attack Offer')) 'no offer created by the anonymous POST'

Write-Output '=== 12. logout'
$adm = Get-Status "$base/admin" $session
$logoutForm = Get-FormChunk $adm.body '$ACTION_ID_'
Ok ($null -ne $logoutForm) 'logout form found'
$lo = Get-ActionFields $logoutForm
$lr = Post-Action "$base/admin" $lo $session $null
Ok (($lr.code -eq 303 -or $lr.code -eq 307) -and $lr.location.Contains('/admin/login')) ("logout -> " + $lr.code + " " + $lr.location)
$after = Get-Status "$base/admin" $session
Ok (($after.code -eq 307 -or $after.code -eq 303) -and $after.location.Contains('/admin/login')) ("guard re-engaged -> " + $after.code)

Write-Output ''
Write-Output ("RESULT: " + $script:pass + " passed, " + $script:fail + " failed")
if ($script:fail -gt 0) { exit 1 }
