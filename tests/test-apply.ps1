$base = 'http://localhost:3000'
$ErrorActionPreference = 'Stop'

function Get-ActionFields($html) {
  $idOnly = [regex]::Match($html, 'name="(\$ACTION_ID_[a-f0-9]+)"')
  if ($idOnly.Success) {
    $single = [ordered]@{}
    $single[$idOnly.Groups[1].Value] = ''
    return $single
  }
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

function Post-Multipart($url, $fields, $files, $session) {
  $b = [guid]::NewGuid().ToString()
  $nl = "`r`n"
  $parts = New-Object System.Collections.Generic.List[string]
  foreach ($k in $fields.Keys) {
    $parts.Add("--$b$nl" + 'Content-Disposition: form-data; name="' + $k + '"' + $nl + $nl + [string]$fields[$k])
  }
  foreach ($f in $files) {
    $parts.Add("--$b$nl" + 'Content-Disposition: form-data; name="' + $f.Name + '"; filename="' + $f.FileName + '"' + $nl +
               'Content-Type: ' + $f.ContentType + $nl + $nl + $f.Content)
  }
  $body = ($parts -join $nl) + $nl + "--$b--$nl"
  $ct = 'multipart/form-data; boundary=' + $b
  try {
    $r = Invoke-WebRequest -Uri $url -Method Post -Body $body -Headers @{ 'Content-Type' = $ct } `
        -MaximumRedirection 0 -UseBasicParsing -WebSession $session
    return @{ code = [int]$r.StatusCode; body = [string]$r.Content }
  } catch {
    if ($_.Exception.Response) {
      $resp = $_.Exception.Response
      return @{ code = [int]$resp.StatusCode; body = '' }
    }
    throw
  }
}

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$pdf = '%PDF-1.4' + "`n" + '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj' + "`n" + 'trailer<</Root 1 0 R>>' + "`n" + '%%EOF'

Write-Output '=== 1. /offres list'
$offres = (Invoke-WebRequest "$base/offres" -UseBasicParsing).Content
Write-Output ("  200, offer rendered: " + ($offres -match 'Relations clients'))
Write-Output ("  link to detail     : " + ($offres -match '/offres/1'))

Write-Output '=== 2. /offres/1 detail + apply form'
$detail = (Invoke-WebRequest "$base/offres/1" -UseBasicParsing -WebSession $session).Content
Write-Output ("  200, title         : " + ($detail -match 'Postuler . cette offre'))
Write-Output ("  fields present     : " + (($detail -match 'name="fullName"') -and ($detail -match 'name="email"') -and ($detail -match 'name="cv"')))
Write-Output ("  honeypot present   : " + ($detail -match 'name="website"'))
Write-Output ("  captcha present    : " + ($detail -match 'data:image/svg'))
Write-Output ("  submit button      : " + ($detail -match 'Envoyer ma candidature'))

$fields = Get-ActionFields $detail
$fields['offerId'] = '1'
$fields['fullName'] = 'Test Candidat'
$fields['email'] = 'candidat.test@example.com'
$fields['phone'] = '+212600000000'
$fields['city'] = 'Agadir'
$fields['message'] = "Bonjour, je postule pour ce poste depuis plusieurs annees."
$fields['human'] = 'ABC123'
$fields['website'] = ''

Write-Output '=== 3. INVALID submission (empty name) must be rejected'
$bad = [ordered]@{}
foreach ($k in $fields.Keys) { $bad[$k] = $fields[$k] }
$bad['fullName'] = ''
$r = Post-Multipart "$base/offres/1" $bad @() $session
Write-Output ("  status " + $r.code + "   inline error shown: " + ($r.body -match 'Indiquez votre nom complet'))
Write-Output ("  no success banner : " + (-not ($r.body -match 'form-success')))

$files = @(
  @{ Name = 'cv'; FileName = 'mon_cv.pdf'; ContentType = 'application/pdf'; Content = $pdf }
)

Write-Output '=== 4. VALID submissions x3 (mock storage, quota = 3/hour)'
for ($i = 1; $i -le 3; $i++) {
  $f = [ordered]@{}
  foreach ($k in $fields.Keys) { $f[$k] = $fields[$k] }
  $f['email'] = 'candidat.test@example.com'
  $resp = Post-Multipart "$base/offres/1" $f $files $session
  $ok = $resp.body -match 'form-success'
  $msg = ''
  if ($ok) {
    $m = [regex]::Match($resp.body, 'form-success[^>]*>([^<]*)')
    $msg = $m.Groups[1].Value
  }
  Write-Output ("  submission " + $i + ": status " + $resp.code + "  success: " + $ok + "  msg: " + $msg)
}

Write-Output '=== 5. 4th submission same email must be rate limited'
$f = [ordered]@{}
foreach ($k in $fields.Keys) { $f[$k] = $fields[$k] }
$resp = Post-Multipart "$base/offres/1" $f $files $session
Write-Output ("  status " + $resp.code)
Write-Output ("  rate limit error shown: " + ($resp.body -match 'Trop de'))
Write-Output ("  no success banner     : " + (-not ($resp.body -match 'form-success')))

Write-Output '=== 6. honeypot: bot-filled field pretends success'
$h = [ordered]@{}
foreach ($k in $fields.Keys) { $h[$k] = $fields[$k] }
$h['website'] = 'http://spam.example'
$h['email'] = 'bot.example@example.com'
$resp = Post-Multipart "$base/offres/1" $h @() $session
Write-Output ("  status " + $resp.code + "   pretends success: " + ($resp.body -match 'form-success'))

Write-Output '=== 7. different email still allowed (limit is per email)'
$f = [ordered]@{}
foreach ($k in $fields.Keys) { $f[$k] = $fields[$k] }
$f['email'] = 'autre.candidat@example.com'
$resp = Post-Multipart "$base/offres/1" $f $files $session
Write-Output ("  status " + $resp.code + "   success: " + ($resp.body -match 'form-success'))
