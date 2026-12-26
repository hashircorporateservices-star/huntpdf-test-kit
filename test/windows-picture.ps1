# Opens the installer like a customer and takes a picture of the installing window. The picture is printed as text, so it can be read from the log.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W { [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Rt, B; }
 [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); }
"@
$exe = (Get-ChildItem dist/HuntPDF-*-Windows-x64.exe)[0].FullName; Start-Process $exe
$h = [IntPtr]::Zero; for ($i = 0; $i -lt 300; $i++) { $h = [W]::FindWindow([NullString]::Value, 'HuntPDF Setup'); if ($h -ne [IntPtr]::Zero -and [W]::IsWindowVisible($h)) { break }; Start-Sleep -Milliseconds 100 }
if ($h -eq [IntPtr]::Zero) { throw 'The installing window did not open' }
[void][W]::SetForegroundWindow($h); Start-Sleep -Milliseconds 700
$r = New-Object W+R; [void][W]::GetWindowRect($h, [ref]$r); $w = $r.Rt - $r.L; $t = $r.B - $r.T; if ($w -lt 100) { throw "The window closed too early ($w)" }
$b = New-Object Drawing.Bitmap $w, $t; $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($r.L, $r.T, 0, 0, $b.Size)
$m = New-Object IO.MemoryStream; $b.Save($m, [Drawing.Imaging.ImageFormat]::Png); $s = [Convert]::ToBase64String($m.ToArray())
Write-Output "PICTURE ${w}x$t"; for ($i = 0; $i -lt $s.Length; $i += 4000) { Write-Output ('PIC:' + $s.Substring($i, [Math]::Min(4000, $s.Length - $i))) }
# the app must really be installed after it
for ($i = 0; $i -lt 120; $i++) { if (Get-Process HuntPDF -ErrorAction SilentlyContinue) { Write-Output 'OK the app is installed and opened by itself'; exit 0 }; Start-Sleep 1 }; throw 'The app did not open after installing'
