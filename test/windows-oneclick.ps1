# A normal customer: opens the downloaded installer and touches nothing else. It must install, make its shortcuts and open the app.
$ErrorActionPreference='Stop'; $a=if($env:ARCH){$env:ARCH}else{'x64'}; $exe=(Get-ChildItem "dist\HuntPDF-*-Windows-$a.exe")[0].FullName
$t=Get-Date; $p=Start-Process $exe -PassThru; $titles=@{}; $w=$null
for($i=0;$i -lt 960 -and !$w;$i++){ Start-Sleep -Milliseconds 500; Get-Process | Where-Object {$_.MainWindowTitle -and $_.Path -like '*HuntPDF*'} | ForEach-Object { $titles["$($_.ProcessName): $($_.MainWindowTitle)"]=1 }
  $w=Get-Process HuntPDF -EA SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0 -and $_.Path -like '*\Programs\*'} }
"Windows seen: $($titles.Keys -join ' | ')"; if(!$w){throw 'The app did not open by itself'}
"Installed and open after $([int]((Get-Date)-$t).TotalSeconds) seconds, with no question answered"
$app=$w[0].Path; $pe=[IO.File]::ReadAllBytes($app)[0..1023]; $o=[BitConverter]::ToInt32($pe,60); $m='{0:x}' -f [BitConverter]::ToUInt16($pe,$o+4); "Program type: $m"; if($m -ne $(if($a -eq 'arm64'){'aa64'}else{'8664'})){throw 'Wrong program type'}
if(!(Test-Path "$([Environment]::GetFolderPath('Desktop'))\HuntPDF.lnk")){throw 'No desktop shortcut'}
# Opened again: must open the app at once and not install again
Get-Process HuntPDF | Stop-Process -Force; Start-Sleep 3; $stamp=(Get-Item $app).CreationTimeUtc; $mark=Join-Path (Split-Path $app) 'mark.txt'; 'x' | Set-Content $mark
$t=Get-Date; $p=Start-Process $exe -PassThru; $w=$null; for($i=0;$i -lt 240 -and !$w;$i++){ Start-Sleep -Milliseconds 500; $w=Get-Process HuntPDF -EA SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0 -and $_.Path -eq $app} }
if(!$w){throw 'Opening the installer again did not open the app'}; if(!$p.WaitForExit(30000)){throw 'The installer stayed open'}
if(!(Test-Path $mark) -or (Get-Item $app).CreationTimeUtc -ne $stamp){throw 'It installed again'}; "Opened again: the app opened after $([int]((Get-Date)-$t).TotalSeconds) seconds, nothing was installed"
# A silent run still installs (updates and companies use it)
Get-Process HuntPDF | Stop-Process -Force; Start-Sleep 2; Start-Process $exe -ArgumentList '/S' -Wait; Start-Sleep 5; if(Test-Path $mark){throw 'A silent install did nothing'}; 'Silent install still installs'
Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2; $u=(Get-ChildItem (Split-Path $app) -Filter 'Uninstall*.exe')[0].FullName; Start-Process $u -ArgumentList '/S' -Wait; Start-Sleep 10; 'ONE-CLICK TEST PASSED'
