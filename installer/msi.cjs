// The business MSI installs for every user of the computer (Program Files), so its menus go in HKEY_LOCAL_MACHINE.
// Same entries as installer/windows.nsh. The computer's default PDF program is never changed.
const fs = require('fs');
const exe = '[APPLICATIONFOLDER]HuntPDF.exe', C = 'Software\\Classes\\', S = C + 'SystemFileAssociations\\';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const reg = [];
const add = (key, name, value) => reg.push(`<RegistryValue Root="HKLM" Key="${esc(key)}" ${name ? `Name="${esc(name)}" ` : ''}Value="${esc(value)}" Type="string"${reg.length ? '' : ' KeyPath="yes"'}/>`);
add(C + 'HuntPDF.Document', '', 'PDF Document'); add(C + 'HuntPDF.Document\\DefaultIcon', '', exe + ',0'); add(C + 'HuntPDF.Document\\shell\\open\\command', '', `"${exe}" "%1"`);
add(C + '.pdf\\OpenWithProgids', 'HuntPDF.Document', '');
add('Software\\HuntPDF\\Capabilities', 'ApplicationName', 'HuntPDF'); add('Software\\HuntPDF\\Capabilities', 'ApplicationDescription', 'PDF reader and tools'); add('Software\\HuntPDF\\Capabilities\\FileAssociations', '.pdf', 'HuntPDF.Document'); add('Software\\RegisteredApplications', 'HuntPDF', 'Software\\HuntPDF\\Capabilities');
const menu = (ext, verbs) => {
  const k = `${S}${ext}\\shell\\HuntPDF`; add(k, 'MUIVerb', 'HuntPDF'); add(k, 'Icon', exe + ',0'); add(k, 'SubCommands', ''); add(k, 'MultiSelectModel', 'Player');
  verbs.forEach(([id, label, tool], i) => { const v = `${k}\\shell\\${i + 1}${id}`; add(v, 'MUIVerb', label); add(v, 'MultiSelectModel', 'Player'); add(v + '\\command', '', `"${exe}" --tool=${tool} "%1"`); });
};
menu('.pdf', [['compress', 'Compress', 'compress'], ['merge', 'Merge', 'merge'], ['split', 'Split', 'split'], ['sign', 'Sign and annotate', 'sign'], ['image', 'Save as JPG or PNG', 'pdfToImages'], ['protect', 'Protect with a password', 'protect']]);
for (const e of ['.jpg', '.jpeg', '.png', '.webp']) menu(e, [['topdf', 'Convert to PDF', 'imagesToPdf'], ['small', 'Compress image', 'compressImage'], ['size', 'Resize image', 'resizeImage']]);
exports.default = async (file) => {
  const s = fs.readFileSync(file, 'utf8'), at = s.lastIndexOf('</ComponentGroup>'); if (at < 0) throw new Error('MSI template changed');
  // Windows' Restart Manager may close other programs, or the whole session, during a silent install or removal
  const calm = process.env.HUNTPDF_MSI_PLAIN ? '' : '<Property Id="MSIRESTARTMANAGERCONTROL" Value="Disable"/><Property Id="REBOOT" Value="ReallySuppress"/>';
  const end = s.lastIndexOf('</Product>'); if (end < at) throw new Error('MSI template changed');
  fs.writeFileSync(file, s.slice(0, at) + `<Component Id="HuntPdfMenus" Guid="6F0C1C52-6D0E-4F0A-9F63-2B8A1B0D7E31">${reg.join('')}</Component>` + s.slice(at, end) + calm + s.slice(end));
};
