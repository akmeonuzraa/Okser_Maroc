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

function Copy-Fields($fields) {
  $c = [ordered]@{}
  foreach ($k in $fields.Keys) { $c[$k] = $fields[$k] }
  return $c
}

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

$anon = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$auth = New-Object Microsoft.PowerShell.Commands.WebRequestSession

# Login once for admin checks.
$loginPage = Get-Status "$base/admin/login" $anon
$lf = Get-ActionFields (Get-FormChunk $loginPage.body 'admin-email')
$lf['email'] = 'admin@okser-maroc.com'
$lf['password'] = 'okser-admin-dev'
$null = Post-Action "$base/admin/login" $lf $auth $null

Write-Output '=== A. the three pages now render real forms'
$contact = Get-Status "$base/contact" $anon
Ok ($contact.code -eq 200) ("GET /contact -> " + $contact.code)
$contactForm = Get-FormChunk $contact.body 'contact-human-row'
Ok ($null -ne $contactForm) 'contact form present with human row'
$cf = Get-ActionFields $contactForm
Ok ($cf.Keys.Count -gt 0) ("contact action fields extracted: " + $cf.Keys.Count)
Ok $contact.body.Contains('name="message"') 'contact message field named'
Ok $contact.body.Contains('name="website"') 'contact honeypot present'
Ok $contactForm.Contains('value="contact"') 'contact form carries kind=contact'

$entreprise = Get-Status "$base/entreprise" $anon
Ok ($entreprise.code -eq 200) ("GET /entreprise -> " + $entreprise.code)
$entForm = Get-FormChunk $entreprise.body 'name="subject"'
Ok ($null -ne $entForm) 'enterprise form present with subject select'
$ef = Get-ActionFields $entForm
Ok ($ef.Keys.Count -gt 0) ("enterprise action fields extracted: " + $ef.Keys.Count)
Ok $entreprise.body.Contains('name="company"') 'enterprise company field named'
Ok $entForm.Contains('value="enterprise"') 'enterprise form carries kind=enterprise'

$candidat = Get-Status "$base/candidat" $anon
Ok ($candidat.code -eq 200) ("GET /candidat -> " + $candidat.code)
$candForm = Get-FormChunk $candidat.body 'name="experience"'
Ok ($null -ne $candForm) 'candidate form present with experience field'
$df = Get-ActionFields $candForm
Ok ($df.Keys.Count -gt 0) ("candidate action fields extracted: " + $df.Keys.Count)
Ok $candidat.body.Contains('name="emailConfirm"') 'candidate email confirm field named'
Ok $candidat.body.Contains('name="cv"') 'candidate cv field named'
Ok $candForm.Contains('value="candidate"') 'candidate form carries kind=candidate'
$pwdTags = [regex]::Matches($candForm, '<input[^>]*type="password"[^>]*>')
$pwdNamed = $false
foreach ($t in $pwdTags) { if ($t.Value.Contains('name=')) { $pwdNamed = $true } }
Ok ($pwdTags.Count -eq 2 -and -not $pwdNamed) 'password inputs rendered but never submitted (no name attr)'
Ok (-not $candForm.Contains('name="password"')) 'no password field name in candidate form'

Write-Output '=== B. baseline + invalid contact submission changes nothing'
$admBase = Get-Status "$base/admin" $auth
$baseMsgs = [regex]::Matches($admBase.body, 'kind-badge').Count
Ok ($baseMsgs -eq 2) ("message baseline (2 seeds): " + $baseMsgs)

$bad = Copy-Fields $cf
$bad['kind'] = 'contact'
$bad['name'] = ''
$bad['email'] = 'not-an-email'
$bad['city'] = ''
$bad['phone'] = ''
$bad['message'] = ''
$bad['human'] = ''
$bad['website'] = ''
$b1 = Post-Action "$base/contact" $bad $anon $null
Ok $b1.body.Contains('Merci de corriger') 'invalid contact -> correction banner'
Ok $b1.body.Contains('Indiquez votre nom.') 'inline error: name'
Ok $b1.body.Contains('Adresse e-mail invalide.') 'inline error: email'
$admAfterBad = Get-Status "$base/admin" $auth
$afterBadMsgs = [regex]::Matches($admAfterBad.body, 'kind-badge').Count
Ok ($afterBadMsgs -eq $baseMsgs) ("invalid stored nothing: " + $afterBadMsgs)

Write-Output '=== C. valid contact submission'
$good = Copy-Fields $cf
$good['kind'] = 'contact'
$good['name'] = 'Test Contacteur'
$good['email'] = 'contact.test@example.com'
$good['city'] = 'Agadir'
$good['phone'] = '+212600000010'
$good['message'] = 'Bonjour, ceci est un message de test pour la suite finale.'
$good['human'] = 'H1'
$good['website'] = ''
$c1 = Post-Action "$base/contact" $good $anon $null
Ok $c1.body.Contains('form-success') 'contact submit -> success state'
$admC = Get-Status "$base/admin" $auth
Ok (([regex]::Matches($admC.body, 'kind-badge').Count) -eq ($baseMsgs + 1)) 'contact message stored (+1)'
$rowC = Get-RowContaining $admC.body 'Test Contacteur'
Ok ($null -ne $rowC -and $rowC.Contains('kind-contact')) 'row present with kind-contact badge'

Write-Output '=== D. honeypot gets fake success, stores nothing'
$hp = Copy-Fields $cf
$hp['kind'] = 'contact'
$hp['name'] = 'Bot User'
$hp['email'] = 'bot@example.com'
$hp['city'] = 'Spamville'
$hp['phone'] = '+212600000099'
$hp['message'] = 'Automated spam that must never be stored anywhere.'
$hp['human'] = 'B1'
$hp['website'] = 'http://spam.example'
$h1 = Post-Action "$base/contact" $hp $anon $null
Ok $h1.body.Contains('form-success') 'honeypot -> fake success'
$admH = Get-Status "$base/admin" $auth
Ok (([regex]::Matches($admH.body, 'kind-badge').Count) -eq ($baseMsgs + 1)) 'honeypot stored nothing'

Write-Output '=== E. valid enterprise submission'
$ent = Copy-Fields $ef
$ent['kind'] = 'enterprise'
$ent['subject'] = 'gardiennage'
$ent['name'] = 'Test Entrepriseur'
$ent['company'] = 'Societe Test SARL'
$ent['email'] = 'entreprise.test@example.com'
$ent['phone'] = '+212600000011'
$ent['address'] = 'Zone test 12, Ait Melloul'
$ent['message'] = 'Demande de devis pour un site de test.'
$ent['human'] = 'H2'
$ent['website'] = ''
$e1 = Post-Action "$base/entreprise" $ent $anon $null
Ok $e1.body.Contains('form-success') 'enterprise submit -> success state'
$admE = Get-Status "$base/admin" $auth
$rowE = Get-RowContaining $admE.body 'Societe Test SARL'
Ok ($null -ne $rowE -and $rowE.Contains('kind-enterprise')) 'row present with kind-enterprise badge'
Ok ($rowE -and $rowE.Contains('Gardiennage et Surveillance')) 'subject stored as readable label'

Write-Output '=== F. candidate form: mismatch rejected, valid submission stored'
$cm = Copy-Fields $df
$cm['kind'] = 'candidate'
$cm['email'] = 'candidat.bad@example.com'
$cm['emailConfirm'] = 'other@example.com'
$cm['lastName'] = 'Test'
$cm['firstName'] = 'Candidat'
$cm['sex'] = 'M'
$cm['birthDate'] = '01/01/1990'
$cm['situation'] = 'celibataire'
$cm['city'] = 'Agadir'
$cm['address'] = 'Adresse test 5, Agadir'
$cm['phone'] = '+212600000012'
$cm['phone2'] = ''
$cm['diploma'] = 'bac'
$cm['experience'] = 'Cinq ans d experience en surveillance de sites.'
$cm['skills'] = 'Vigilance, ponctualite, travail en equipe.'
$cm['human'] = 'H3'
$cm['website'] = ''
$f1 = Post-Action "$base/candidat" $cm $anon $null
Ok $f1.body.Contains('ne correspondent pas') 'email mismatch -> inline error'

$cv = Copy-Fields $cm
$cv['email'] = 'candidat.test@example.com'
$cv['emailConfirm'] = 'candidat.test@example.com'
$cvFile = @(@{ Name = 'cv'; FileName = 'cv.pdf'; ContentType = 'application/pdf'; Content = '%PDF-1.4 fake' })
$f2 = Post-Action "$base/candidat" $cv $anon $cvFile
Ok $f2.body.Contains('form-success') 'candidate submit -> success state'
$admF = Get-Status "$base/admin" $auth
$rowF = Get-RowContaining $admF.body 'Test Candidat'
Ok ($null -ne $rowF -and $rowF.Contains('kind-candidate')) 'row present with kind-candidate badge'
$expected = $baseMsgs + 3
Ok (([regex]::Matches($admF.body, 'kind-badge').Count) -eq $expected) ("total after C+E+F: " + $expected)

Write-Output '=== G. admin status change: anonymous rejected, authed works'
$admG = Get-Status "$base/admin" $auth
$rowG = Get-RowContaining $admG.body 'value="mock_msg_2"'
Ok ($null -ne $rowG -and $rowG.Contains('status-new')) 'seed msg_2 baseline: status-new'
$stFields = Copy-Fields (Get-ActionFields (Get-FormChunk $admG.body 'value="mock_msg_2"'))
$stFields['id'] = 'mock_msg_2'
$stFields['status'] = 'handled'
$g1 = Post-Action "$base/admin" $stFields $anon $null
Ok (($g1.code -eq 303 -or $g1.code -eq 307) -and $g1.location.Contains('/admin/login')) ("anon status change -> " + $g1.code + " " + $g1.location)
$admG2 = Get-Status "$base/admin" $auth
$rowG2 = Get-RowContaining $admG2.body 'value="mock_msg_2"'
Ok ($rowG2 -and $rowG2.Contains('status-new')) 'anonymous change stored nothing'
$g2 = Post-Action "$base/admin" $stFields $auth $null
Ok ($g2.code -eq 200) ("authed status change -> " + $g2.code)
$admG3 = Get-Status "$base/admin" $auth
$rowG3 = Get-RowContaining $admG3.body 'value="mock_msg_2"'
Ok ($rowG3 -and $rowG3.Contains('status-handled')) 'authed change applied: status-handled'

Write-Output '=== H. message rate limit: 3 per email per hour'
$rateOk = $true
$rateBlocked = $false
for ($i = 1; $i -le 4; $i++) {
  $rf = Copy-Fields $cf
  $rf['kind'] = 'contact'
  $rf['name'] = 'Rate Test ' + $i
  $rf['email'] = 'rate.msg@example.com'
  $rf['city'] = 'Agadir'
  $rf['phone'] = '+212600000020'
  $rf['message'] = 'Rate limit regression number ' + $i + ' for the message forms.'
  $rf['human'] = 'R' + $i
  $rf['website'] = ''
  $rr = Post-Action "$base/contact" $rf $anon $null
  if ($i -le 3) { if (-not $rr.body.Contains('form-success')) { $rateOk = $false } }
  else { if ($rr.body.Contains('Trop de')) { $rateBlocked = $true } }
}
Ok $rateOk '3 valid messages accepted'
Ok $rateBlocked '4th message same email rate-limited'
$admH2 = Get-Status "$base/admin" $auth
$finalMsgs = [regex]::Matches($admH2.body, 'kind-badge').Count
Ok ($finalMsgs -eq ($expected + 3)) ("final message count: " + $finalMsgs + " (expected " + ($expected + 3) + ")")

Write-Output ''
Write-Output ("RESULT: " + $script:pass + " passed, " + $script:fail + " failed")
if ($script:fail -gt 0) { exit 1 }
