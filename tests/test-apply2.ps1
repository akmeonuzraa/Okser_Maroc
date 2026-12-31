$base = 'http://localhost:3000'
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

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
$pdf = '%PDF-1.4' + "`n" + 'test cv content' + "`n" + '%%EOF'

Write-Output '=== A. detail page (ASCII-safe checks)'
$detail = (Invoke-WebRequest "$base/offres/1" -UseBasicParsing -WebSession $session).Content
Write-Output ("  heading 'Postuler'      : " + ($detail -match 'Postuler'))
Write-Output ("  offer title rendered    : " + ($detail -match 'Relations clients'))
Write-Output ("  offer description       : " + ($detail -match 'OKSER MAROC'))
Write-Output ("  date badge 29/07/2019   : " + ($detail -match '29/07/2019'))
Write-Output ("  sidebars present        : " + (($detail -match 'Derniers Offres') -and ($detail -match 'Nos Services')))
Write-Output ("  back link               : " + ($detail -match 'Retour aux offres'))

Write-Output '=== B. unknown offer id -> 404'
try {
  $r404 = Invoke-WebRequest "$base/offres/does-not-exist" -UseBasicParsing -MaximumRedirection 0
  Write-Output ("  status " + [int]$r404.StatusCode + "   (expected 404)")
} catch {
  if ($_.Exception.Response) {
    Write-Output ("  status " + [int]$_.Exception.Response.StatusCode + "   (expected 404)")
  } else { Write-Output ("  ERR " + $_.Exception.Message) }
}

Write-Output '=== C. rate limit is per email (fresh email must pass)'
$fields = Get-ActionFields $detail
$fields['offerId'] = '1'
$fields['fullName'] = 'Autre Candidat'
$fields['email'] = 'nouveau.candidat@example.com'
$fields['phone'] = '+212611111111'
$fields['city'] = 'Inezgane'
$fields['message'] = "Je souhaite postuler a ce poste, j'ai l'experience requise."
$fields['human'] = 'XYZ789'
$fields['website'] = ''
$files = @(@{ Name = 'cv'; FileName = 'cv.pdf'; ContentType = 'application/pdf'; Content = $pdf })
$resp = Post-Multipart "$base/offres/1" $fields $files $session
Write-Output ("  status " + $resp.code + "   success: " + ($resp.body -match 'form-success'))

Write-Output '=== D. 4th submission from SAME email still blocked'
$fields2 = Get-ActionFields (Invoke-WebRequest "$base/offres/1" -UseBasicParsing -WebSession $session).Content
$fields2['offerId'] = '1'
$fields2['fullName'] = 'Test Candidat'
$fields2['email'] = 'candidat.test@example.com'
$fields2['phone'] = '+212600000000'
$fields2['city'] = 'Agadir'
$fields2['message'] = "Encore une tentative de candidature pour ce poste similaire."
$fields2['human'] = 'ABC123'
$fields2['website'] = ''
$resp2 = Post-Multipart "$base/offres/1" $fields2 $files $session
Write-Output ("  status " + $resp2.code + "   rate limited: " + ($resp2.body -match 'Trop de'))

Write-Output '=== E. CV file missing -> inline error'
$fields3 = Get-ActionFields (Invoke-WebRequest "$base/offres/1" -UseBasicParsing -WebSession $session).Content
$fields3['offerId'] = '1'
$fields3['fullName'] = 'Sans CV'
$fields3['email'] = 'sans.cv@example.com'
$fields3['phone'] = '+212622222222'
$fields3['city'] = 'Agadir'
$fields3['message'] = "Je postule sans joindre de fichier pour verifier la validation."
$fields3['human'] = 'QQQ111'
$fields3['website'] = ''
$resp3 = Post-Multipart "$base/offres/1" $fields3 @() $session
Write-Output ("  status " + $resp3.code + "   CV error shown: " + ($resp3.body -match 'Joignez votre CV'))
Write-Output ("  no success banner: " + (-not ($resp3.body -match 'form-success')))
