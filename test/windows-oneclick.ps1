# A normal customer: opens the downloaded installer and touches nothing else. It must install, make its shortcuts and open the app.
$ErrorActionPreference='Stop'; $a=if($env:ARCH){$env:ARCH}else{'x64'}; $exe=(Get-ChildItem "dist\HuntPDF-*-Windows-$a.exe")[0].FullName
$t=Get-Date; $p=Start-Process $exe -PassThru; $titles=@{}; $w=$null
for($i=0;$i -lt 960 -and !$w;$i++){ Start-Sleep -Milliseconds 500; Get-Process | Where-Object {$_.MainWindowTitle -and $_.Path -like '*HuntPDF*'} | ForEach-Object { $titles["$($_.ProcessName): $($_.MainWindowTitle)"]=1 }
  $w=Get-Process HuntPDF -EA SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0 -and $_.Path -like '*\Programs\*'} }
"Windows seen: $($titles.Keys -join ' | ')"; if(!$w){throw 'The app did not open by itself'}
"Installed and open after $([int]((Get-Date)-$t).TotalSeconds) seconds, with no question answered"
$app=$w[0].Path; $pe=[IO.File]::ReadAllBytes($app)[0..1023]; $o=[BitConverter]::ToInt32($pe,60); $m='{0:x}' -f [BitConverter]::ToUInt16($pe,$o+4); "Program type: $m"; if($m -ne $(if($a -eq 'arm64'){'aa64'}else{'8664'})){throw 'Wrong program type'}
if(!(Test-Path "$([Environment]::GetFolderPath('Desktop'))\HuntPDF.lnk")){throw 'No desktop shortcut'}
Get-Process HuntPDF | Stop-Process -Force; Start-Sleep 2; $u=(Get-ChildItem (Split-Path $app) -Filter 'Uninstall*.exe')[0].FullName; Start-Process $u -ArgumentList '/S' -Wait; Start-Sleep 10; 'ONE-CLICK TEST PASSED'
