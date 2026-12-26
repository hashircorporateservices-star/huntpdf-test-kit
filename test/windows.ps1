# Installs the real installer like a customer, checks the right-click menu, tests the program, uninstalls it
$ErrorActionPreference='Stop'; $exe=(Get-ChildItem dist\HuntPDF-*-Windows-$(if($env:ARCH){$env:ARCH}else{"x64"}).exe)[0].FullName
Start-Process $exe -ArgumentList '/S' -Wait; Start-Sleep 5; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2
$k=Get-Item 'HKCU:\Software\Classes\HuntPDF.Document\shell\open\command'; $app=($k.GetValue('') -split '"')[1]; "Installed at $app"
if(!(Test-Path $app)){throw 'Program missing'}
$c=(Get-Item 'HKCU:\Software\Classes\SystemFileAssociations\.pdf\shell\HuntPDF\shell\2merge\command').GetValue(''); "Right-click: $c"; if($c -notmatch '--tool=merge "%1"'){throw 'Right-click menu missing'}
if(!(Test-Path "$([Environment]::GetFolderPath('Desktop'))\HuntPDF.lnk")){throw 'Desktop shortcut missing'}
$env:APP=$app; node test/smoke.mjs; if($LASTEXITCODE){exit 1}; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2; node test/run.mjs; if($LASTEXITCODE){exit 1}; Get-ChildItem dist\HuntPDF-* | ForEach-Object { "SIZE $($_.Name) $([int]($_.Length/1MB)) MB" }
Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2
$u=(Get-ChildItem (Split-Path $app) -Filter 'Uninstall*.exe')[0].FullName; Start-Process $u -ArgumentList '/S' -Wait; Start-Sleep 12
if(Test-Path $app){throw 'Uninstall left the program behind'}; if(Test-Path 'HKCU:\Software\Classes\HuntPDF.Document'){throw 'Uninstall left the menu behind'}; 'Uninstall clean'
