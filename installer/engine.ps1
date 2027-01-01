# The working part of Phoenix Setup: finding the Portal, and putting apps on it. No window here, so it can be tested by itself.
$script:Adb = $null
$script:Pump = { }                      # the window puts something here to stay responsive while a command runs
$script:Phoenix = "io.github.khamphoenix.phoenix"
$script:Here = Split-Path -Parent $MyInvocation.MyCommand.Path

function Find-Adb {
  $places = @((Join-Path $script:Here "platform-tools/adb.exe"))
  if ($env:LOCALAPPDATA) { $places += (Join-Path $env:LOCALAPPDATA "Phoenix Setup/platform-tools/adb.exe"); $places += (Join-Path $env:LOCALAPPDATA "Android/Sdk/platform-tools/adb.exe") }
  if ($env:USERPROFILE) { $places += (Join-Path $env:USERPROFILE "PortalBuildTools/sdk/platform-tools/adb.exe") }
  foreach ($p in $places) { if (Test-Path -LiteralPath $p) { $script:Adb = $p; return $true } }
  $c = Get-Command adb -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) { $script:Adb = $c.Source; return $true }
  return $false
}

# Google's own USB tool, downloaded from Google. Its licence doesn't let other people pass copies on.
function Get-Adb {
  $to = Join-Path $env:LOCALAPPDATA "Phoenix Setup"; New-Item -ItemType Directory -Force $to | Out-Null
  $zip = Join-Path $to "platform-tools.zip"
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  (New-Object Net.WebClient).DownloadFile("https://dl.google.com/android/repository/platform-tools-latest-windows.zip", $zip)
  Expand-Archive -LiteralPath $zip -DestinationPath $to -Force
  Remove-Item -LiteralPath $zip -Force
  return (Find-Adb)
}

function Quote-Arg([string]$a) { if ($a -match '[\s"&|<>^();]' -or $a -eq "") { '"' + ($a -replace '(\\*)"', '$1$1\"' -replace '(\\+)$', '$1$1') + '"' } else { $a } }

function Invoke-Adb([string[]]$Arguments, [int]$Seconds = 30) {
  $i = New-Object Diagnostics.ProcessStartInfo
  $i.FileName = $script:Adb; $i.Arguments = (($Arguments | ForEach-Object { Quote-Arg $_ }) -join " ")
  $i.UseShellExecute = $false; $i.CreateNoWindow = $true; $i.RedirectStandardOutput = $true; $i.RedirectStandardError = $true
  $p = [Diagnostics.Process]::Start($i)
  $out = $p.StandardOutput.ReadToEndAsync(); $err = $p.StandardError.ReadToEndAsync()
  $stop = (Get-Date).AddSeconds($Seconds)
  while (-not $p.HasExited) {
    & $script:Pump; Start-Sleep -Milliseconds 40
    if ((Get-Date) -gt $stop) { try { $p.Kill() } catch { }; return "TIMED OUT" }
  }
  if (-not $out.Wait(3000)) { return "" }       # the background part of adb can keep the pipe open
  $e = ""; if ($err.Wait(1000)) { $e = $err.Result }
  return ($out.Result + "`n" + $e).Trim()
}

$script:Site = "github.com/KHamPhoenix/phoenix"      # the official page; empty until there is one

# A list of serial numbers this copy must leave alone, one a line. Most people won't have one.
function Get-LeftAlone {
  $f = Join-Path $script:Here "never-touch.txt"
  if (Test-Path -LiteralPath $f) { return @(Get-Content -LiteralPath $f | ForEach-Object { ($_ -split "#")[0].Trim() } | Where-Object { $_ }) }
  return @()
}

# What is on the other end of the cable. State is one of: none, allow, offline, many, leave, other, ready
function Get-Portal {
  $alone = Get-LeftAlone; $seen = @(); $left = 0
  foreach ($l in ((Invoke-Adb @("devices") 20) -split "\r?\n")) {
    if ($l -match "^(\S+)\s+(device|unauthorized|offline|no permissions.*)\s*$") {
      if ($alone -contains $Matches[1]) { $left++ } else { $seen += [pscustomobject]@{ Serial = $Matches[1]; Is = $Matches[2] } }
    }
  }
  $r = [pscustomobject]@{ State = "none"; Serial = ""; Model = ""; Android = 0; Abis = @() }
  if ($seen.Count -eq 0) { if ($left) { $r.State = "leave" }; return $r }
  if ($seen.Count -gt 1) { $r.State = "many"; return $r }
  $r.Serial = $seen[0].Serial
  if ($seen[0].Is -eq "unauthorized") { $r.State = "allow"; return $r }
  if ($seen[0].Is -ne "device") { $r.State = "offline"; return $r }
  $a = (Invoke-Adb @("-s", $r.Serial, "shell", "getprop ro.product.manufacturer; getprop ro.product.model; getprop ro.build.version.sdk; getprop ro.product.cpu.abilist")) -split "\r?\n"
  if ($a.Count -lt 4) { $r.State = "offline"; return $r }
  $r.Model = ($a[1]).Trim(); [int]$n = 0; [void][int]::TryParse($a[2].Trim(), [ref]$n); $r.Android = $n; $r.Abis = @($a[3].Trim() -split ",")
  if (($a[0] + " " + $a[1]) -match "(?i)facebook|meta|portal") { $r.State = "ready" } else { $r.State = "other" }
  return $r
}

function Get-Words([string]$State) {
  switch ($State) {
    "none"    { "No Portal found yet. Plug in the USB cable, then on the Portal open Settings, Debug, and turn on ADB Enabled." }
    "allow"   { "Found it. Now look at the Portal: tick 'Always allow from this computer' and tap Allow." }
    "offline" { "The Portal is there but not answering. Unplug the cable, wait five seconds and plug it back in." }
    "many"    { "More than one device is plugged in. Leave only the Portal you want." }
    "leave"   { "That Portal is on this computer's 'never touch' list, so it has been left alone." }
    "other"   { "The thing on the cable isn't a Portal, so nothing will be done to it." }
    "ready"   { "Ready" }
  }
}

function Get-Why([string]$Text) {       # Android's reasons, in plain words
  switch -Regex ($Text) {
    "OLDER_SDK"               { return "This version needs a newer Android than the Portal has. Look for an older version of the app." }
    "NO_MATCHING_ABIS"        { return "This is the wrong kind of file for a Portal. Choose the one marked arm64-v8a." }
    "MISSING_SPLIT"           { return "This is only part of the app. Download the bundle (.apkm, .xapk or .apks) instead." }
    "UPDATE_INCOMPATIBLE|SIGNATURES" { return "A copy from somewhere else is already on the Portal. Remove that one first, then try again. Removing it loses its settings." }
    "VERSION_DOWNGRADE"       { return "The Portal already has a newer version of this app." }
    "INSUFFICIENT_STORAGE"    { return "The Portal is out of space. Remove something first." }
    "INVALID_APK|NOT_APK|PARSE_FAILED|failed to parse" { return "The file is damaged or isn't an Android app. Download it again." }
    "USER_RESTRICTED|VERIFICATION" { return "The Portal refused it. Look at the Portal's screen for a question, then try again." }
    "TIMED OUT"               { return "It took too long. Check the cable, then try again." }
    "no devices|not found|offline|closed" { return "The Portal went away. Check the cable, and that ADB Enabled is still on." }
  }
  $first = (($Text -split "\r?\n") | Where-Object { $_ -match "Failure|error|failed" } | Select-Object -First 1)
  if ($first) { return "Android said: $($first.Trim())" }
  return "It didn't say why."
}

# Turns one chosen file into the .apk pieces to install. Bundles are zips holding several, some only for other kinds of device.
function Expand-App([string]$File, [string[]]$Abis) {
  if ([IO.Path]::GetExtension($File) -ieq ".apk") { return [pscustomobject]@{ Parts = @($File); Temp = $null } }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ("phoenix-" + [Guid]::NewGuid().ToString("N")); New-Item -ItemType Directory $tmp | Out-Null
  $all = @(); try { $zip = [IO.Compression.ZipFile]::OpenRead($File) } catch { Remove-Item -LiteralPath $tmp -Recurse -Force; throw }
  try {
    foreach ($e in $zip.Entries) {
      if ($e.Name -notmatch "(?i)\.apk$") { continue }
      $to = Join-Path $tmp ("{0:000}-{1}" -f $all.Count, ($e.Name -replace '[^\w.\-]', '_'))     # our own name: never the path written inside the zip
      [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $to); $all += $to
      & $script:Pump
    }
  } finally { $zip.Dispose() }
  $whole = @($all | Where-Object { $_ -match "(?i)-universal\.apk$" }); if ($whole.Count) { return [pscustomobject]@{ Parts = @($whole[0]); Temp = $tmp } }
  # keep only the pieces for this Portal's processor
  $known = "arm64_v8a", "armeabi_v7a", "armeabi", "x86_64", "x86", "mips64", "mips"; $has = @{}
  foreach ($f in $all) { foreach ($k in $known) { if ((Split-Path -Leaf $f) -match "(?i)(^|[._-])(config\.|split_config\.)?$k(_\d+)?\.apk$") { $has[$f] = $k; break } } }
  if ($has.Count) {
    $use = $null; foreach ($a in $Abis) { $k = $a -replace "-", "_"; if ($has.Values -contains $k) { $use = $k; break } }
    if ($use) { $all = @($all | Where-Object { -not $has.ContainsKey($_) -or $has[$_] -eq $use }) }
  }
  return [pscustomobject]@{ Parts = $all; Temp = $tmp }
}

# Puts one app on. Gives back Ok and, when it didn't work, Why.
function Install-App($Portal, [string]$File) {
  $x = $null
  try {
    $x = Expand-App $File $Portal.Abis
    if (-not $x.Parts.Count) { return [pscustomobject]@{ Ok = $false; Why = "There's no Android app inside that file."; Raw = "" } }
    if ($x.Parts.Count -eq 1) { $a = @("-s", $Portal.Serial, "install", "-r", $x.Parts[0]) } else { $a = @("-s", $Portal.Serial, "install-multiple", "-r") + $x.Parts }
    $o = Invoke-Adb $a 900
    if ($o -match "(?m)^Success|Success\s*$" -and $o -notmatch "Failure") { return [pscustomobject]@{ Ok = $true; Why = ""; Raw = $o } }
    return [pscustomobject]@{ Ok = $false; Why = (Get-Why $o); Raw = $o }
  } catch { return [pscustomobject]@{ Ok = $false; Why = "That file couldn't be opened. Download it again."; Raw = "$_" } }
  finally { if ($x -and $x.Temp) { Remove-Item -LiteralPath $x.Temp -Recurse -Force -ErrorAction SilentlyContinue } }
}

function Invoke-Shell($Portal, [string]$Command) { Invoke-Adb @("-s", $Portal.Serial, "shell", $Command) }
function Get-Home($Portal) { ((Invoke-Shell $Portal "cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME") -split "\r?\n" | Where-Object { $_ -match "^\S+/\S+$" } | Select-Object -Last 1) }
function Test-Phoenix($Portal) { (Invoke-Shell $Portal "pm path $script:Phoenix") -match "package:" }
# Versions are a number to compare and a name to show. Number 0 means not there, or not known.
function Get-PhoenixOn($Portal) {
  $o = Invoke-Shell $Portal "dumpsys package $script:Phoenix | grep -E 'versionCode=|versionName='"
  $r = [pscustomobject]@{ Number = 0; Name = "" }
  if ($o -match "versionCode=(\d+)") { $r.Number = [int]$Matches[1] }
  if ($o -match "versionName=(\S+)") { $r.Name = $Matches[1] }
  return $r
}
function Get-PhoenixHere {              # version.txt is written beside phoenix.apk when it is built, such as "6 0.6"
  $r = [pscustomobject]@{ Number = 0; Name = "" }; $f = Join-Path $script:Here "version.txt"
  if ((Test-Path -LiteralPath $f) -and ((Get-Content -LiteralPath $f -TotalCount 1) -match "^\s*(\d+)\s+(\S+)")) { $r.Number = [int]$Matches[1]; $r.Name = $Matches[2] }
  return $r
}
# What the first button and the status line should say. Do is true when there is something worth clicking for.
function Get-PutWords($On, $New) {
  if (-not $On.Number) { return [pscustomobject]@{ Button = "1. Put Phoenix on"; Line = "Phoenix isn't on it yet."; Do = $true } }
  if (-not $New.Number) { return [pscustomobject]@{ Button = "1. Put Phoenix on again"; Line = "Phoenix $($On.Name) is on it."; Do = $true } }
  if ($On.Number -lt $New.Number) { return [pscustomobject]@{ Button = "1. Update Phoenix"; Line = "It has Phoenix $($On.Name). Click Update Phoenix for $($New.Name)."; Do = $true } }
  if ($On.Number -gt $New.Number) { return [pscustomobject]@{ Button = "Phoenix is newer"; Line = "It has Phoenix $($On.Name), newer than the $($New.Name) in this folder."; Do = $false } }
  return [pscustomobject]@{ Button = "Phoenix is up to date"; Line = "Phoenix $($On.Name) is on it, the latest in this folder."; Do = $false }
}
# Room left on the Portal, in bytes. Apps and games share it. Known is false when the Portal didn't say.
function Get-Space($Portal) {
  $r = [pscustomobject]@{ Known = $false; Free = [long]0; All = [long]0 }
  if ((Invoke-Shell $Portal "df -k /data") -match "(?m)\s(\d+)\s+\d+\s+(\d+)\s+\d+%\s") { $r.Known = $true; $r.All = [long]$Matches[1] * 1024; $r.Free = [long]$Matches[2] * 1024 }
  return $r
}
function Get-SizeWords([long]$Bytes) { if ($Bytes -ge 1GB) { return ("{0:0.0} GB" -f ($Bytes / 1GB)) }; return ("{0:0} MB" -f [Math]::Max(0, $Bytes / 1MB)) }
# Android slows down, then refuses new apps, once it is nearly full, so some is always kept back. Times is how much more than its file something needs.
$script:KeepFree = [long](500MB)
function Test-Room($Space, [long]$Size, [double]$Times = 1) { return (-not $Space.Known -or ($Space.Free - $Size * $Times) -ge $script:KeepFree) }
function Open-Phoenix($Portal, [string]$Extra = "") { [void](Invoke-Shell $Portal ("am start -n $script:Phoenix/.MainActivity $Extra").Trim()) }

function Get-AndroidName([int]$Sdk) { switch ($Sdk) { 28 { "9" } 29 { "10" } 30 { "11" } default { "(level $Sdk)" } } }

# Extras are part of Phoenix but hidden until somebody wants them. Each has an Android switch that remembers it.
$script:Addons = @(
  [pscustomobject]@{ Key = "jukebox";  Part = "StickReader"; Needs = 7; Name = "Jukebox: your own music from a memory stick" }
  [pscustomobject]@{ Key = "recipes";  Part = "Recipes";     Needs = 8; Name = "Recipes: find, save and cook from them" }
  [pscustomobject]@{ Key = "calories"; Part = "Calories";    Needs = 8; Name = "Calorie counter: food diary, barcodes and weight" }
  [pscustomobject]@{ Key = "arcade";   Part = "Arcade";      Needs = 9; Name = "Arcade: play your own arcade game files" }
)
function Get-Addons($Portal) {
  $o = Invoke-Shell $Portal "dumpsys package $script:Phoenix"; $on = ""
  if ($o -match "(?m)^\s*enabledComponents:\s*((?:\r?\n\s+[\w.]+\.[\w.]+\s*?)+)(?=\r?\n|$)") { $on = $Matches[1] }
  foreach ($x in $script:Addons) { [pscustomobject]@{ Key = $x.Key; Name = $x.Name; Needs = $x.Needs; On = [bool]($on -match "(?m)io\.github\.khamphoenix\.phoenix\.$($x.Part)\s*$") } }
}
function Set-Addon($Portal, [string]$Key, [bool]$On) {
  $w = "off"; if ($On) { $w = "on" }
  Open-Phoenix $Portal "--es $Key $w"; Start-Sleep -Seconds 2
  return (@(Get-Addons $Portal | Where-Object { $_.Key -eq $Key })[0].On -eq $On)
}

# The Portal's own apps that can be taken off and put back. Only ones people open themselves: the parts that run the Portal,
# its sign-in, its updates and its device manager are left out on purpose, as switching those off can stop a Portal
# working or make it wipe itself. Each is only put away for this user: the original stays in the Portal's system.
$script:Extras = @(
  [pscustomobject]@{ Package = "com.facebook.aloha.app.messenger";     Name = "Messenger (calls and chats)" }
  [pscustomobject]@{ Package = "com.facebook.aloha.app.whatsapp";      Name = "WhatsApp (calls)" }
  [pscustomobject]@{ Package = "com.facebook.aloha.app.portalfeed";    Name = "Portal Feed" }
  [pscustomobject]@{ Package = "com.facebook.aloha.app.storytime";     Name = "Story Time" }
  [pscustomobject]@{ Package = "com.facebook.aloha.app.cameraeditor";  Name = "Avatar Editor" }
  [pscustomobject]@{ Package = "com.facebook.alohaapps.bugreporter";   Name = "Bug Reporter" }
)
# Never taken off. The old home screen crashes as soon as it opens without Superframe (seen on a 10-inch Portal, 1 January 2027).
$script:MustStay = "com.facebook.alohaapps.superframe"
function Save-MustStay($Portal) {       # puts it back if something else took it off. True when it is on, or this Portal never had it
  if ((Invoke-Shell $Portal "pm list packages -u $script:MustStay") -notmatch "(?m)^package:$([regex]::Escape($script:MustStay))\s*$") { return $true }
  for ($i = 0; $i -lt 3; $i++) {
    if ((Invoke-Shell $Portal "pm list packages $script:MustStay") -match "(?m)^package:$([regex]::Escape($script:MustStay))\s*$") { return $true }
    [void](Invoke-Shell $Portal "cmd package install-existing $script:MustStay"); Start-Sleep -Milliseconds 700
  }
  return $false
}
function Get-Extras($Portal) {          # the ones this Portal has, and whether each is on or put away
  $every = @((Invoke-Shell $Portal "pm list packages -u") -split "\r?\n" | ForEach-Object { $_.Trim() })
  $now = @((Invoke-Shell $Portal "pm list packages") -split "\r?\n" | ForEach-Object { $_.Trim() })
  foreach ($x in $script:Extras) { if ($every -contains "package:$($x.Package)") { [pscustomobject]@{ Package = $x.Package; Name = $x.Name; On = ($now -contains "package:$($x.Package)") } } }
}
function Set-Extra($Portal, [string]$Package, [bool]$On) {
  if (@($script:Extras | ForEach-Object { $_.Package }) -notcontains $Package) { return $false }
  if ($On) { [void](Invoke-Shell $Portal "cmd package install-existing $Package") } else { [void](Invoke-Shell $Portal "pm uninstall -k --user 0 $Package") }
  $is = @((Invoke-Shell $Portal "pm list packages $Package") -split "\r?\n" | ForEach-Object { $_.Trim() }) -contains "package:$Package"
  return ($is -eq $On)
}

# What makes the most difference to speed. Close is Phoenix's own helper, turned on in Android's accessibility settings, which is the only
# way Android lets one app close another. The other two are parts of the Portal that run all day: the camera one was using about two of
# its eight processor cores (10-inch Portal, 1 January 2027). They are switched off, never removed.
$script:Closer = "$script:Phoenix/$script:Phoenix.Closer"
$script:Speed = @(
  [pscustomobject]@{ Key = "close";  Package = "";                                Name = "Close each app when I leave it" }
  [pscustomobject]@{ Key = "camera"; Package = "com.facebook.portal.aiservice";   Name = "Turn off the camera that follows people in calls" }
  [pscustomobject]@{ Key = "player"; Package = "com.facebook.alohaservices.player2"; Name = "Turn off Facebook's background player" }
)
function Get-Helpers($Portal) { $o = (Invoke-Shell $Portal "settings get secure enabled_accessibility_services").Trim(); if ($o -eq "null" -or $o -notmatch "/") { return @() }; return @($o -split ":" | Where-Object { $_ -match "/" }) }
function Get-Speed($Portal) {           # On means the speed-up is in use
  $every = @((Invoke-Shell $Portal "pm list packages -u") -split "\r?\n" | ForEach-Object { $_.Trim() }); $now = @((Invoke-Shell $Portal "pm list packages -e") -split "\r?\n" | ForEach-Object { $_.Trim() })
  foreach ($x in $script:Speed) {
    if ($x.Key -eq "close") { [pscustomobject]@{ Key = $x.Key; Package = ""; Name = $x.Name; On = ((Get-Helpers $Portal) -contains $script:Closer) } }
    elseif ($every -contains "package:$($x.Package)") { [pscustomobject]@{ Key = $x.Key; Package = $x.Package; Name = $x.Name; On = ($now -notcontains "package:$($x.Package)") } }
  }
}
function Set-Speed($Portal, [string]$Key, [bool]$On) {
  $x = @($script:Speed | Where-Object { $_.Key -eq $Key })[0]; if (-not $x) { return $false }
  if ($Key -eq "close") {
    $h = @(Get-Helpers $Portal | Where-Object { $_ -ne $script:Closer }); if ($On) { $h += $script:Closer }
    if ($h.Count) { [void](Invoke-Shell $Portal "settings put secure enabled_accessibility_services $($h -join ':')"); [void](Invoke-Shell $Portal "settings put secure accessibility_enabled 1") }
    else { [void](Invoke-Shell $Portal "settings delete secure enabled_accessibility_services"); [void](Invoke-Shell $Portal "settings put secure accessibility_enabled 0") }
  } elseif ($On) { [void](Invoke-Shell $Portal "pm disable-user --user 0 $($x.Package)"); [void](Invoke-Shell $Portal "am force-stop $($x.Package)") }
  else { [void](Invoke-Shell $Portal "pm enable $($x.Package)") }
  return (@(Get-Speed $Portal | Where-Object { $_.Key -eq $Key })[0].On -eq $On)
}

# The old home screen can't be relied on to start with Facebook apps missing: a Portal without Superframe, once restarted, showed
# nothing but black. So they always go back first, and it has to be seen on the screen before Phoenix is let go of.
function Restore-Extras($Portal) {
  if (-not (Save-MustStay $Portal)) { return $false }
  foreach ($x in @(Get-Speed $Portal | Where-Object { $_.On })) { [void](Set-Speed $Portal $x.Key $false) }
  if (@(Get-Speed $Portal | Where-Object { $_.On }).Count) { return $false }
  foreach ($x in @(Get-Extras $Portal | Where-Object { -not $_.On })) { [void](Set-Extra $Portal $x.Package $true) }
  return (@(Get-Extras $Portal | Where-Object { -not $_.On }).Count -eq 0)
}
function Test-OldHomeShows($Portal) {
  for ($i = 0; $i -lt 8; $i++) {
    Start-Sleep -Seconds 2
    if ((Invoke-Shell $Portal "dumpsys window") -match "mCurrentFocus=\S+ \S+ com\.facebook\.\S+/") { $script:seen++; if ($script:seen -ge 3) { return $true } } else { $script:seen = 0 }
  }
  return $false
}
function Remove-Phoenix($Portal) {      # the old home screen goes back first, so there is never a Portal with none
  if (-not (Set-PhoenixHome $Portal $false)) { return $false }
  return ((Invoke-Adb @("-s", $Portal.Serial, "uninstall", $script:Phoenix) 60) -match "Success")
}

# Apps somebody has added. The Portal's own apps are never listed, so they can't be removed from here by mistake.
# The Portal only gives an app's code name over USB, so well-known ones are looked up, and ones added from here are remembered.
$script:Known = @{ "org.videolan.vlc" = "VLC"; "com.netflix.mediaclient" = "Netflix"; "com.amazon.avod.thirdpartyclient" = "Prime Video"; "com.disney.disneyplus" = "Disney+"; "com.spotify.music" = "Spotify"; "com.amazon.mp3" = "Amazon Music"; "bbc.iplayer.android" = "BBC iPlayer"; "com.bbc.sounds" = "BBC Sounds"; "air.ITVMobilePlayer" = "ITVX"; "com.channel4.ondemand" = "Channel 4"; "com.mobileiq.demand5" = "5"; "com.plexapp.android" = "Plex"; "org.jellyfin.mobile" = "Jellyfin"; "com.google.android.youtube" = "YouTube"; "com.google.android.apps.youtube.music" = "YouTube Music"; "com.immortal.launcher" = "Immortal"; "com.aurora.store" = "Aurora Store"; "com.retroarch" = "RetroArch"; "com.retroarch.aarch64" = "RetroArch" }
function Get-NamesFile { if ($env:LOCALAPPDATA) { $d = Join-Path $env:LOCALAPPDATA "Phoenix Setup"; New-Item -ItemType Directory -Force $d | Out-Null; return (Join-Path $d "names.txt") }; return (Join-Path $script:Here "names.txt") }
function Get-Packages($Portal) { @((Invoke-Shell $Portal "pm list packages -3") -split "\r?\n" | ForEach-Object { if ($_ -match "^package:([\w.]+)\s*$") { $Matches[1] } }) }
function Save-Name([string[]]$Before, [string[]]$After, [string]$File) {     # the one that is new is the one just installed
  $new = @($After | Where-Object { $Before -notcontains $_ }); if ($new.Count -ne 1) { return }
  $n = ([IO.Path]::GetFileNameWithoutExtension($File) -split "[-_ (]?v?\d+\.\d")[0] -replace "[_]+", " "
  try { Add-Content -LiteralPath (Get-NamesFile) -Value "$($new[0])`t$n" -Encoding UTF8 } catch { }
}
function Get-AddedApps($Portal) {
  $names = @{}; $f = Get-NamesFile
  if (Test-Path -LiteralPath $f) { foreach ($l in (Get-Content -LiteralPath $f -Encoding UTF8)) { $b = $l -split "`t"; if ($b.Count -eq 2) { $names[$b[0]] = $b[1] } } }
  $home1 = ("$(Get-Home $Portal)" -split "/")[0]
  foreach ($p in (Get-Packages $Portal)) {
    if ($p -eq $script:Phoenix -or $p -match "^com\.(facebook|meta|oculus)\.") { continue }
    $n = $script:Known[$p]; if (-not $n) { $n = $names[$p] }; if (-not $n) { $n = ($p -split "\.")[-1] }
    [pscustomobject]@{ Package = $p; Name = $n; IsHome = ($p -eq $home1) }
  }
}
function Remove-App($Portal, [string]$Package) {
  if ($Package -notmatch "^[\w.]+$") { return $false }
  return ((Invoke-Adb @("-s", $Portal.Serial, "uninstall", $Package) 60) -match "(?m)^Success")
}

function Hide-PortalSaver($Portal) {   # its own screensaver would start on top of ours, or leave a black screen if Superframe has been taken off
  if ((Invoke-Shell $Portal "settings get secure screensaver_enabled").Trim() -eq "1") { [void](Invoke-Shell $Portal "settings put secure phoenix_saver_was 1; settings put secure screensaver_enabled 0") }
}
function Set-PhoenixHome($Portal, [bool]$On) {
  if ($On) {
    Open-Phoenix $Portal "--es home on"; Start-Sleep -Seconds 2
    Hide-PortalSaver $Portal
    [void](Invoke-Shell $Portal "cmd package set-home-activity $script:Phoenix/.HomeScreen")
    [void](Set-Speed $Portal "close" $true)
  } else {
    if (-not (Restore-Extras $Portal)) { return $false }
    Open-Phoenix $Portal "--es home off"; Start-Sleep -Seconds 2
    if ((Invoke-Shell $Portal "settings get secure phoenix_saver_was").Trim() -eq "1") { [void](Invoke-Shell $Portal "settings put secure screensaver_enabled 1; settings delete secure phoenix_saver_was") }
    $old = (Invoke-Shell $Portal "cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.HOME") -split "\r?\n" | ForEach-Object { $_.Trim() } | Where-Object { $_ -match "^com\.facebook\.\S+/\S+$" } | Select-Object -First 1
    if ($old) { [void](Invoke-Shell $Portal "cmd package set-home-activity $old") }
  }
  $now = Get-Home $Portal; $is = ("$now" -like "$script:Phoenix/*")
  [void](Invoke-Shell $Portal "am start -a android.intent.action.MAIN -c android.intent.category.HOME")
  if (-not $On -and -not $is) {
    $script:seen = 0
    if (-not (Test-OldHomeShows $Portal)) { [void](Set-PhoenixHome $Portal $true); return $false }        # never leave a Portal with nothing to show
  }
  return ($is -eq $On)
}

# ---- the Arcade. It has no games. RetroArch, a separate free program, plays the ones somebody adds. It is fetched from its own
# makers when it is wanted, and isn't part of this download.
$script:RaSite = "https://buildbot.libretro.com/stable/1.22.2/android/"
$script:GameFolder = "/sdcard/Arcade/arcade"
function Get-RetroArch($Portal) { $p = Get-Packages $Portal; foreach ($x in "com.retroarch.aarch64", "com.retroarch.ra32", "com.retroarch") { if ($p -contains $x) { return $x } }; return "" }
function Get-File([string]$Url, [string]$To, [scriptblock]$Tell) {       # downloads without freezing the window
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $part = "$To.part"; Remove-Item -LiteralPath $part -ErrorAction SilentlyContinue
  $c = New-Object Net.WebClient; $t = $c.DownloadFileTaskAsync($Url, $part); $said = Get-Date
  while (-not $t.IsCompleted) {
    & $script:Pump; Start-Sleep -Milliseconds 60
    if (((Get-Date) - $said).TotalSeconds -ge 1) { $said = Get-Date; $n = 0; if (Test-Path -LiteralPath $part) { $n = (Get-Item -LiteralPath $part).Length }; & $Tell ([int]($n / 1MB)) }
  }
  $c.Dispose(); if ($t.IsFaulted -or $t.IsCanceled) { Remove-Item -LiteralPath $part -ErrorAction SilentlyContinue; throw "The download stopped: $($t.Exception.InnerException.Message)" }
  Move-Item -LiteralPath $part -Destination $To -Force
}
function Test-Apk([string]$File) { try { Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($File); try { return [bool]($z.Entries | Where-Object { $_.FullName -eq "AndroidManifest.xml" }) } finally { $z.Dispose() } } catch { return $false } }
function Get-RetroArchFile($Portal, [scriptblock]$Tell) {
  $n = "RetroArch_ra32.apk"; if ($Portal.Abis -contains "arm64-v8a") { $n = "RetroArch_aarch64.apk" }
  $d = Join-Path ([IO.Path]::GetTempPath()) "Phoenix Setup"; New-Item -ItemType Directory -Force $d | Out-Null; $f = Join-Path $d $n
  if (-not ((Test-Path -LiteralPath $f) -and (Test-Apk $f))) { Get-File ($script:RaSite + $n) $f $Tell; if (-not (Test-Apk $f)) { Remove-Item -LiteralPath $f; throw "What arrived wasn't the RetroArch app. Try again later." } }
  return $f
}
function Set-Arcade($Portal) {       # lets the Arcade see its folder and stand the screen up, and makes the folder
  [void](Invoke-Shell $Portal "mkdir -p $script:GameFolder; pm grant $script:Phoenix android.permission.READ_EXTERNAL_STORAGE; appops set $script:Phoenix LEGACY_STORAGE allow; appops set $script:Phoenix WRITE_SETTINGS allow")
}
function Set-RetroArch($Portal) {    # opened once so it writes its settings, then a few are changed to suit
  $ra = Get-RetroArch $Portal; if (-not $ra) { return $false }
  $cfg = "/sdcard/Android/data/$ra/files/retroarch.cfg"
  [void](Invoke-Shell $Portal "pm grant $ra android.permission.READ_EXTERNAL_STORAGE; pm grant $ra android.permission.WRITE_EXTERNAL_STORAGE; appops set $ra LEGACY_STORAGE allow; am force-stop $ra")
  if ((Invoke-Shell $Portal "ls $cfg") -notmatch "(?m)^\S*retroarch\.cfg\s*$") {
    [void](Invoke-Shell $Portal "monkey -p $ra -c android.intent.category.LAUNCHER 1")
    for ($i = 0; $i -lt 30; $i++) { for ($k = 0; $k -lt 20; $k++) { & $script:Pump; Start-Sleep -Milliseconds 100 }; if ((Invoke-Shell $Portal "ls $cfg") -match "(?m)^\S*retroarch\.cfg\s*$") { break } }
    for ($k = 0; $k -lt 50; $k++) { & $script:Pump; Start-Sleep -Milliseconds 100 }
    [void](Invoke-Shell $Portal "am force-stop $ra")
  }
  # Start and Select together open its menu on any controller; the screen buttons go away when a controller is used
  $want = 'input_menu_toggle_gamepad_combo = "4"', 'video_allow_rotate = "true"', 'menu_show_quit_retroarch = "true"', 'input_overlay_hide_when_gamepad_connected = "true"', 'pause_nonactive = "true"', 'log_to_file = "false"', 'log_verbosity = "false"', 'frontend_log_level = "1"', 'libretro_log_level = "1"'
  $s = "f=$cfg`n[ -f `$f ] || { echo NO SETTINGS; exit; }`n"
  foreach ($x in $want) { $k = ($x -split " = ")[0]; $s += "grep -v '^$k = ' `$f > `$f.new; echo '$x' >> `$f.new; cat `$f.new > `$f; rm `$f.new`n" }
  $s += "grep -c input_menu_toggle_gamepad_combo `$f`n"
  $t = Join-Path ([IO.Path]::GetTempPath()) "phoenix-retroarch.sh"; [IO.File]::WriteAllText($t, $s.Replace("`r", ""))
  [void](Invoke-Adb @("-s", $Portal.Serial, "push", $t, "/data/local/tmp/phoenix-retroarch.sh")); Remove-Item -LiteralPath $t -ErrorAction SilentlyContinue
  return ((Invoke-Shell $Portal "sh /data/local/tmp/phoenix-retroarch.sh; rm /data/local/tmp/phoenix-retroarch.sh") -match "(?m)^1\s*$")
}
function Test-Game([string]$File) {  # a .zip that holds an app isn't a game
  try { Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($File); try { return ($z.Entries.Count -gt 0 -and -not ($z.Entries | Where-Object { $_.FullName -match "(?i)\.apk$|^AndroidManifest\.xml$" })) } finally { $z.Dispose() } } catch { return $false }
}
function Add-Game($Portal, [string]$File) {
  $n = [IO.Path]::GetFileName($File); if ($n -notmatch "^[\w][\w.\- ]*\.zip$") { return "the name has characters in it that a game file wouldn't have" }
  if (-not (Test-Game $File)) { return "it isn't a game file, or it's damaged" }
  $o = Invoke-Adb @("-s", $Portal.Serial, "push", $File, "$script:GameFolder/$n") 600
  if ($o -match "1 file pushed") { return "" }; if ($o -match "No space") { return "the Portal is full" }; return "it couldn't be copied. Check the cable"
}
function Get-Games($Portal) { @((Invoke-Shell $Portal "ls $script:GameFolder") -split "\r?\n" | ForEach-Object { $_.Trim() } | Where-Object { $_ -match "^[\w][\w.\- ]*\.zip$" } | Sort-Object) }
function Remove-Game($Portal, [string]$Name) {
  if ($Name -notmatch "^[\w][\w.\- ]*\.zip$") { return $false }
  [void](Invoke-Shell $Portal "rm '$script:GameFolder/$Name'"); return (@(Get-Games $Portal) -notcontains $Name)
}
