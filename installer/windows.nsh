; "Open with" entry and right-click menu. The user's current default PDF program is never changed.
!macro hpVerb EXT N KEY LABEL TOOL
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF\shell\${N}${KEY}" "MUIVerb" "${LABEL}"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF\shell\${N}${KEY}" "MultiSelectModel" "Player"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF\shell\${N}${KEY}\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --tool=${TOOL} "%1"'
!macroend
!macro hpMenu EXT
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF" "MUIVerb" "HuntPDF"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF" "Icon" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF" "SubCommands" ""
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${EXT}\shell\HuntPDF" "MultiSelectModel" "Player"
!macroend
!macro hpImage EXT
  !insertmacro hpMenu ${EXT}
  !insertmacro hpVerb ${EXT} 1 topdf "Convert to PDF" imagesToPdf
  !insertmacro hpVerb ${EXT} 2 small "Compress image" compressImage
  !insertmacro hpVerb ${EXT} 3 size "Resize image" resizeImage
!macroend
; Opening the downloaded file again, with this version (or a newer one) already installed, just opens HuntPDF.
; Updates and silent installs (/S) always install. To repair: uninstall HuntPDF, then open the file again.
!include "WordFunc.nsh"
!macro customInit
  ${ifNot} ${Silent}
  ${andIfNot} ${isUpdated}
    ReadRegStr $R0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
    ReadRegStr $R1 HKCU "${UNINSTALL_REGISTRY_KEY}" DisplayVersion
    ${if} $R0 != ""
    ${andIf} $R1 != ""
    ${andIf} ${FileExists} "$R0\${APP_EXECUTABLE_FILENAME}"
    ${andIf} ${FileExists} "$R0\resources\app.asar"
      ${VersionCompare} "$R1" "${VERSION}" $R2
      ${if} $R2 != "2"
        Exec '"$R0\${APP_EXECUTABLE_FILENAME}"'
        SetErrorLevel 0
        Quit
      ${endIf}
    ${endIf}
  ${endIf}
!macroend
!macro customInstall
  WriteRegStr SHCTX "Software\Classes\HuntPDF.Document" "" "PDF Document"
  WriteRegStr SHCTX "Software\Classes\HuntPDF.Document\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr SHCTX "Software\Classes\HuntPDF.Document\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr SHCTX "Software\Classes\.pdf\OpenWithProgids" "HuntPDF.Document" ""
  WriteRegStr SHCTX "Software\HuntPDF\Capabilities" "ApplicationName" "HuntPDF"
  WriteRegStr SHCTX "Software\HuntPDF\Capabilities" "ApplicationDescription" "PDF reader and tools"
  WriteRegStr SHCTX "Software\HuntPDF\Capabilities\FileAssociations" ".pdf" "HuntPDF.Document"
  WriteRegStr SHCTX "Software\RegisteredApplications" "HuntPDF" "Software\HuntPDF\Capabilities"
  !insertmacro hpMenu .pdf
  !insertmacro hpVerb .pdf 1 compress "Compress" compress
  !insertmacro hpVerb .pdf 2 merge "Merge" merge
  !insertmacro hpVerb .pdf 3 split "Split" split
  !insertmacro hpVerb .pdf 4 sign "Sign and annotate" sign
  !insertmacro hpVerb .pdf 5 image "Save as JPG or PNG" pdfToImages
  !insertmacro hpVerb .pdf 6 protect "Protect with a password" protect
  !insertmacro hpImage .jpg
  !insertmacro hpImage .jpeg
  !insertmacro hpImage .png
  !insertmacro hpImage .webp
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
; Someone uninstalling by hand is asked whether their settings and saved signatures should go too. An update or a silent
; uninstall (/S) never asks and never deletes them.
!macro customUnInit
  Var /GLOBAL hpWipe
  StrCpy $hpWipe "0"
  ${ifNot} ${isUpdated}
    ${GetParameters} $R0
    ClearErrors
    ${GetOptions} $R0 "/S" $R1
    ${if} ${Errors}
      MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Also delete your HuntPDF settings and saved signatures from this computer?$\r$\n$\r$\nYour own files are never touched." IDNO +2
      StrCpy $hpWipe "1"
    ${endIf}
  ${endIf}
!macroend
!macro customUnInstall
  ${if} $hpWipe == "1"
    SetShellVarContext current
    RMDir /r "$APPDATA\HuntPDF"
  ${endIf}
  DeleteRegKey SHCTX "Software\Classes\HuntPDF.Document"
  DeleteRegValue SHCTX "Software\Classes\.pdf\OpenWithProgids" "HuntPDF.Document"
  DeleteRegKey SHCTX "Software\HuntPDF"
  DeleteRegValue SHCTX "Software\RegisteredApplications" "HuntPDF"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\.pdf\shell\HuntPDF"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\.jpg\shell\HuntPDF"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\.jpeg\shell\HuntPDF"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\.png\shell\HuntPDF"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\.webp\shell\HuntPDF"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
