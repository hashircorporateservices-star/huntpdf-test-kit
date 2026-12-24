# The Store package. The Store signs the real one; here a throw-away certificate stands in for it.
$ErrorActionPreference='Stop'; $pkg=(Get-ChildItem "dist\HuntPDF-*-Store-$(if($env:ARCH){$env:ARCH}else{'x64'}).appx")[0].FullName; Copy-Item $pkg store-test.appx
$cert=New-SelfSignedCertificate -Type Custom -Subject 'CN=HuntPDF-TEST' -KeyUsage DigitalSignature -CertStoreLocation Cert:\CurrentUser\My -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3','2.5.29.19={text}')
Export-Certificate -Cert $cert -FilePath t.cer | Out-Null; Import-Certificate t.cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
$st=(Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" | Sort-Object FullName)[-1].FullName
& $st sign /fd SHA256 /sha1 $cert.Thumbprint store-test.appx; if($LASTEXITCODE){throw 'Could not sign the test copy'}
Add-AppxPackage store-test.appx; $a=Get-AppxPackage HuntPDF.HuntPDF; "Installed: $($a.PackageFullName)"; if(!$a){throw 'Not installed'}; "Architecture: $($a.Architecture)"
Start-Process "shell:AppsFolder\$($a.PackageFamilyName)!HuntPDF"; $w=$null; for($i=0;$i -lt 60 -and !$w;$i++){ Start-Sleep 1; $w=Get-Process HuntPDF -EA SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0} }; if(!$w){throw 'Did not open from the Start menu'}
'Opens from the Start menu'; Get-Process HuntPDF | Stop-Process -Force; Start-Sleep 2
$env:APP=Join-Path $a.InstallLocation 'app\HuntPDF.exe'; $env:EXPECT_MANAGED='1'; node test/smoke.mjs; if($LASTEXITCODE){exit 1}; Get-Process HuntPDF -EA SilentlyContinue | Stop-Process -Force; Start-Sleep 2
Remove-AppxPackage $a.PackageFullName; if(Get-AppxPackage HuntPDF.HuntPDF){throw 'Left behind'}; 'STORE TEST PASSED'
