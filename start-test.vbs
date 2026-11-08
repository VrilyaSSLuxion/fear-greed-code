' Startet das Fear & Greed V23 Programm als TESTVERSION (Port 8798) unsichtbar im Hintergrund - kein Autostart.
' Waechter (08.11.2026): Stuerzt das Programm ab (wie am 06.11. durch einen Fehler in Node beim Speicheraufraeumen),
' startet es nach 15 Sekunden von selbst neu. Beenden mit stop.bat - das legt data\stop.flag an, dann startet nichts neu.
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
If Not fso.FolderExists(dir & "\data") Then fso.CreateFolder(dir & "\data")
flag = dir & "\data\stop.flag"
logf = dir & "\data\server.log"
If fso.FileExists(flag) Then fso.DeleteFile flag, True
' nur ein Waechter je Ordner: die Sperrdatei bleibt offen, ein zweiter Start bekommt keinen Zugriff und beendet sich
On Error Resume Next
Set lock = fso.OpenTextFile(dir & "\data\waechter.lock", 2, True)
If Err.Number <> 0 Then WScript.Quit
On Error GoTo 0
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = dir
sh.Environment("Process")("FG_PORT") = "8798"
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
Function Laeuft()
  Laeuft = False
  For Each p In wmi.ExecQuery("SELECT CommandLine FROM Win32_Process WHERE Name='node.exe'")
    If Not IsNull(p.CommandLine) Then
      If InStr(1, p.CommandLine, dir & "\server.mjs", 1) > 0 Then Laeuft = True
    End If
  Next
End Function
Sub Notiz(t)
  On Error Resume Next
  Set f = fso.OpenTextFile(logf, 8, True)
  f.WriteLine Now & " - Waechter: " & t
  f.Close
End Sub
neu = False
Do
  If fso.FileExists(flag) Then Exit Do
  If Not Laeuft() Then
    If neu Then Notiz "Programm war beendet - starte neu"
    sh.Run "cmd /c node """ & dir & "\server.mjs"" >> """ & logf & """ 2>&1", 0, True
    If fso.FileExists(flag) Then Exit Do
  End If
  neu = True
  WScript.Sleep 15000
Loop
lock.Close
