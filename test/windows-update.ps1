# A customer's old version must become the new one by itself: install old, start, wait for the download, close, check.
$ErrorActionPreference='Stop'; $new=(Get-ChildItem dist\HuntPDF-*-Windows-x64.exe)[0]; $v=$new.Name -replace 'HuntPDF-(.*)-Windows.*','$1'
$k=(node test/feed.mjs key) -split ' '; $env:HUNTPDF_BUILD_KEY=$k[0]; $env:HUNTPDF_UPDATE_KEY=$k[1]  # a throwaway key for this test
$env:HUNTPDF_BUILD_FEED='http://127.0.0.1:8099/latest.json'; node build.mjs; if($LASTEXITCODE){exit 1}
npx electron-builder --win nsis --x64 "-c.extraMetadata.version=1.0.9" "-c.directories.output=old"; if($LASTEXITCODE){exit 1}
$srv=Start-Process node -ArgumentList 'test/feed.mjs',"`"$($new.FullName)`"" -PassThru -NoNewWindow
Start-Process (Get-ChildItem old\HuntPDF-1.0.9-Windows-x64.exe)[0].FullName -ArgumentList '/S' -Wait; Start-Sleep 5; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2
$app=((Get-Item 'HKCU:\Software\Classes\HuntPDF.Document\shell\open\command').GetValue('') -split '"')[1]
function ver { (Get-Item $app).VersionInfo.ProductVersion -replace '^(\d+\.\d+\.\d+).*','$1' }
"Installed: $(ver)"; if((ver) -ne '1.0.9'){throw 'Old version did not install'}
function openIt { Start-Process $app; for($i=0;$i -lt 60;$i++){ Start-Sleep 1; $w=Get-Process HuntPDF -EA SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0}; if($w){return $w} }; throw 'Did not open' }
$w=openIt; $dir=$null; for($i=0;$i -lt 90 -and !$dir;$i++){ Start-Sleep 1; $dir=Get-ChildItem $env:APPDATA -Directory | Where-Object {Test-Path "$($_.FullName)\updates\$($new.Name)"} }
if(!$dir){throw 'The update was not downloaded'}; "Downloaded to $($dir.FullName)"; Start-Sleep 3
if((ver) -ne '1.0.9'){throw 'Installed while the app was open'}
$w | ForEach-Object { [void]$_.CloseMainWindow() }
for($i=0;$i -lt 90;$i++){ Start-Sleep 1; if((Test-Path $app) -and (ver) -eq $v){break} }; Start-Sleep 8
"After closing: $(ver)"; if((ver) -ne $v){throw 'The app did not update itself'}
if(Get-Process HuntPDF -EA SilentlyContinue){throw 'The app opened by itself after a normal close'}
if(!(Test-Path "$($dir.FullName)\settings.json")){throw 'Settings were lost'}
if(!(Test-Path "$([Environment]::GetFolderPath('Desktop'))\HuntPDF.lnk")){throw 'Shortcut lost'}
if(!(Test-Path 'HKCU:\Software\Classes\SystemFileAssociations\.pdf\shell\HuntPDF\shell\2merge\command')){throw 'Right-click menu lost'}
$w=openIt; 'Updated version opens'; Start-Sleep 3; Get-Process HuntPDF | Stop-Process -Force; Stop-Process $srv -Force; Start-Sleep 2
$u=(Get-ChildItem (Split-Path $app) -Filter 'Uninstall*.exe')[0].FullName; Start-Process $u -ArgumentList '/S' -Wait; Start-Sleep 12; if(Test-Path $app){throw 'Uninstall left the program behind'}; 'UPDATE TEST PASSED'
