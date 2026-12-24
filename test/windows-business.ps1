# The MSI as an administrator deploys it: silent, for all users, then silent removal
param($part='all'); $ErrorActionPreference='Stop'
function msi($a,$what) { $log=$a[-1]; "$(Get-Date -f T) $what"; $p=Start-Process msiexec -ArgumentList $a -PassThru; $null=$p.Handle; if(!$p.WaitForExit(180000)){ Get-Content $log -Tail 40; Get-CimInstance Win32_Process | Where-Object {$_.Name -match 'msi|Hunt'} | Format-List Name,CommandLine; throw "$what is stuck" }; "$(Get-Date -f T) exit $($p.ExitCode)"; if($p.ExitCode){ Get-Content $log -Tail 60; throw "$what failed" } }
$msi=(Get-ChildItem dist\HuntPDF-*-Windows-x64.msi)[0].FullName
if($part -in 'all','install'){ msi @('/i',"`"$msi`"",'/qn','/norestart','/l*v','install.log') 'Install' }
$c=(Get-Item 'HKLM:\Software\Classes\SystemFileAssociations\.pdf\shell\HuntPDF\shell\2merge\command').GetValue(''); "Right-click: $c"; $app=($c -split '"')[1]
if($app -notlike "$env:ProgramFiles*"){throw "Not in Program Files: $app"}; if(!(Test-Path $app)){throw 'Program missing'}; if($c -notmatch '--tool=merge "%1"'){throw 'Menu wrong'}
if($part -in 'all','install'){ if(Get-Process HuntPDF -EA SilentlyContinue){throw 'A silent install must not open the app'}
if(!(Test-Path "$env:PUBLIC\Desktop\HuntPDF.lnk")){throw 'Shortcut missing'} }
if($part -in 'all','use'){ $env:APP=$app; $env:EXPECT_MANAGED='1'; node test/smoke.mjs; if($LASTEXITCODE){exit 1}; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2 }
if($part -notin 'all','remove'){ exit 0 }
msi @('/x',"`"$msi`"",'/qn','/norestart','/l*v','remove.log') 'Removal'
if(Test-Path $app){throw 'Program left behind'}; if(Test-Path 'HKLM:\Software\Classes\HuntPDF.Document'){throw 'Menu left behind'}; 'BUSINESS TEST PASSED'
