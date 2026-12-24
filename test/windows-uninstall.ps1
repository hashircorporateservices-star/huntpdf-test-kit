# Uninstalling: silent and update never delete private data; by hand it is asked, and "No" is the ready answer
$ErrorActionPreference='Stop'; $a=if($env:ARCH){$env:ARCH}else{'x64'}; $exe=(Get-ChildItem "dist\HuntPDF-*-Windows-$a.exe")[0].FullName
$data="$env:APPDATA\HuntPDF"; $mine="$([Environment]::GetFolderPath('MyDocuments'))\mine.txt"; 'mine' | Set-Content $mine; $sh=New-Object -ComObject WScript.Shell
function Inst { Start-Process $exe -ArgumentList '/S' -Wait; Start-Sleep 3; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2; mkdir $data -Force | Out-Null; '{}' | Set-Content "$data\settings.json"; $script:un=(Get-ChildItem "$env:LOCALAPPDATA\Programs\*\Uninstall HuntPDF.exe")[0].FullName }
function Check($n,$kept) { for($i=0;$i -lt 60 -and (Test-Path $un);$i++){Start-Sleep 1}; Start-Sleep 3; $k=Test-Path "$data\settings.json"; "$n : program left $(Test-Path $un), private data left $k"; if((Test-Path $un) -or $k -ne $kept -or !(Test-Path $mine)){throw "$n failed"} }
Inst; Start-Process $un -ArgumentList '/S' -Wait; Check 'silent' $true
Inst; Start-Process $un -ArgumentList '/S','--updated' -Wait; Check 'update' $true
function Ask($key) { Start-Process $un; for($i=0;$i -lt 30 -and !$sh.AppActivate('HuntPDF');$i++){Start-Sleep 1}; Start-Sleep 1; $sh.SendKeys('{ENTER}'); Start-Sleep 4; $sh.AppActivate('HuntPDF') | Out-Null; Start-Sleep 1; $sh.SendKeys($key) }
Inst; Ask '{ENTER}'; Check 'by hand, ready answer' $true
Inst; Ask '%y'; Check 'by hand, Yes' $false
Remove-Item $mine; 'UNINSTALL TEST PASSED'
