# The Phoenix Setup window.
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
. (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "engine.ps1")
$here = $script:Here; $log = Join-Path $here "setup-log.txt"
$script:Pump = { [Windows.Forms.Application]::DoEvents() }
$script:busy = $false; $script:portal = $null; $script:said = ""; $script:verFor = ""; $script:put = $null; $script:space = $null

function Color($hex) { [Drawing.ColorTranslator]::FromHtml($hex) }
function Font($size, $bold) { $st = [Drawing.FontStyle]::Regular; if ($bold) { $st = [Drawing.FontStyle]::Bold }; New-Object Drawing.Font("Segoe UI", $size, $st) }
$w = New-Object Windows.Forms.Form
$w.Text = "Phoenix Setup"; $w.ClientSize = New-Object Drawing.Size(820, 642); $w.MinimumSize = $w.Size; $w.StartPosition = "CenterScreen"
$w.BackColor = Color "#0E1116"; $w.ForeColor = Color "#F2F4F7"; $w.Font = Font 11; $w.AutoScaleMode = "Dpi"; $w.AllowDrop = $true

$title = New-Object Windows.Forms.Label; $title.Text = "Phoenix Setup"; $title.Font = Font 20 $true; $title.SetBounds(24, 16, 500, 42); $w.Controls.Add($title)
$state = New-Object Windows.Forms.Label; $state.Font = Font 13 $true; $state.SetBounds(24, 66, 772, 74); $state.Padding = New-Object Windows.Forms.Padding(16, 8, 16, 8); $state.TextAlign = "MiddleLeft"; $state.BackColor = Color "#1B2029"; $state.Anchor = "Top,Left,Right"; $w.Controls.Add($state)

function Button($text, $x, $y, $wide, $main) {
  $b = New-Object Windows.Forms.Button; $b.Text = $text; $b.SetBounds($x, $y, $wide, 50); $b.FlatStyle = "Flat"; $b.FlatAppearance.BorderSize = 0; $b.Font = Font 11 $true; $b.Cursor = "Hand"
  if ($main) { $b.BackColor = Color "#F5B544"; $b.ForeColor = Color "#14181F" } else { $b.BackColor = Color "#2B323E"; $b.ForeColor = Color "#F2F4F7" }
  $w.Controls.Add($b); return $b
}
$bPut = Button "1. Put Phoenix on" 24 156 248 $true
$bHome = Button "2. Make it the home screen" 284 156 268 $false
$bBack = Button "Put the old home back" 564 156 232 $false

$drop = New-Object Windows.Forms.Label; $drop.SetBounds(24, 222, 772, 130); $drop.BackColor = Color "#1B2029"; $drop.BorderStyle = "FixedSingle"; $drop.TextAlign = "MiddleCenter"; $drop.Font = Font 14 $true; $drop.Cursor = "Hand"; $drop.Anchor = "Top,Left,Right"
$dropWords = "3. Add more apps: drag app files here, or click to choose them`n.apk   .apkm   .xapk   .apks      Arcade games: .zip"; $drop.Text = $dropWords; $w.Controls.Add($drop)
$list = New-Object Windows.Forms.TextBox; $list.Multiline = $true; $list.ReadOnly = $true; $list.ScrollBars = "Vertical"; $list.BorderStyle = "None"; $list.BackColor = Color "#0E1116"; $list.ForeColor = Color "#DCE1EA"; $list.SetBounds(24, 366, 772, 148); $list.Anchor = "Top,Bottom,Left,Right"; $w.Controls.Add($list)
$bHelp = Button "Guide" 24 582 120 $false; $bHelp.Anchor = "Bottom,Left"
$bArc = Button "Arcade" 154 582 186 $false; $bArc.Anchor = "Bottom,Left"
$bFast = Button "Speed up" 350 582 160 $false; $bFast.Anchor = "Bottom,Left"
$bJuke = Button "Extras" 24 526 186 $false; $bJuke.Anchor = "Bottom,Left"
$bMeta = Button "Facebook apps" 390 526 186 $false; $bMeta.Anchor = "Bottom,Left"
$bGone = Button "Remove Phoenix" 586 526 210 $false; $bGone.Anchor = "Bottom,Left"
$bApps = Button "Remove apps" 220 526 160 $false; $bApps.Anchor = "Bottom,Left"
$note = New-Object Windows.Forms.Label; $note.Text = "Not connected with Meta. Use at your own risk."; if ($script:Site) { $note.Text += " Get it only from $script:Site" }; $note.ForeColor = Color "#AAB2BF"; $note.Font = Font 9.5; $note.SetBounds(526, 580, 270, 56); $note.Anchor = "Bottom,Left,Right"; $w.Controls.Add($note)

function Say($t) { $list.AppendText("$t`r`n"); try { Add-Content -LiteralPath $log -Value ("{0:HH:mm:ss}  {1}" -f (Get-Date), $t) -Encoding UTF8 } catch { } }
function Show-State($text, $hex) { if ($script:said -ne $text) { $script:said = $text; $state.Text = $text; $state.ForeColor = Color $hex } }
function Ready { return ($script:portal -and $script:portal.State -eq "ready" -and -not $script:busy) }
function Paint($b, $main) { if ($main) { $b.BackColor = Color "#F5B544"; $b.ForeColor = Color "#14181F" } else { $b.BackColor = Color "#2B323E"; $b.ForeColor = Color "#F2F4F7" } }
function Buttons {
  $on = Ready; foreach ($b in $bPut, $bHome, $bBack, $bGone, $bApps, $bJuke, $bMeta, $bArc, $bFast) { $b.Enabled = $on }
  if ($script:put) { $bPut.Text = $script:put.Button; Paint $bPut $script:put.Do } else { $bPut.Text = "1. Put Phoenix on"; Paint $bPut $true }
}
function Show-Space {
  $t = $dropWords; $s = $script:space
  if ($s -and $s.Known) { $t += "`n`nSpace left for apps and games: $(Get-SizeWords $s.Free) of $(Get-SizeWords $s.All)"; if ($s.Free -lt 2 * $script:KeepFree) { $t += "`nNearly full. Remove some apps or games before adding more." } }
  if ($drop.Text -ne $t) { $drop.Text = $t }
}
function Look {
  if ($script:busy -or -not $script:Adb) { return }
  $script:busy = $true; $keep = $script:Pump; $script:Pump = { }      # a quick look: clicks wait their turn until it is over
  try {
    $script:portal = Get-Portal
    if ($script:portal.State -ne "ready") { $script:verFor = ""; $script:put = $null; $script:space = $null }
    elseif ($script:verFor -ne $script:portal.Serial) { $script:put = Get-PutWords (Get-PhoenixOn $script:portal) (Get-PhoenixHere); $script:space = Get-Space $script:portal; $script:verFor = $script:portal.Serial }
  } catch { $script:portal = $null } finally { $script:Pump = $keep; $script:busy = $false }
  Show-Space
  if (-not $script:portal) { Show-State "The USB tool isn't answering. Close this window and open it again." "#FF9B8F"; Buttons; return }
  if ($script:portal.State -eq "ready") { Show-State ("Ready. {0} is connected, with Android {1}.`n{2}" -f $script:portal.Model, (Get-AndroidName $script:portal.Android), $script:put.Line) "#8FE3A0" } else { Show-State (Get-Words $script:portal.State) "#FFD07A" }
  Buttons
}
function Work($what, [scriptblock]$job) {       # one job at a time, and no fault can close the window
  if (-not (Ready)) { Say "Not yet: $(if ($script:busy) { 'still busy with the last one.' } else { 'the Portal needs to say Ready first.' })"; return }
  $script:busy = $true; Buttons; Show-State $what "#FFD07A"
  try { & $job } catch { Say "Something went wrong: $_" } finally { $script:busy = $false; $script:verFor = ""; Look }
}
function Add-Apps($files) {
  $good = @($files | Where-Object { $_ -match "(?i)\.(apk|apkm|xapk|apks)$" })
  $zips = @($files | Where-Object { $_ -match "(?i)\.zip$" }); foreach ($f in @($files | Where-Object { Test-Path -LiteralPath $_ -PathType Container })) { $zips += @(Get-ChildItem -LiteralPath $f -Filter "*.zip" -File | ForEach-Object { $_.FullName }) }
  if ($zips.Count) { Add-Games $zips }
  foreach ($f in @($files | Where-Object { $good -notcontains $_ -and $_ -notmatch "(?i)\.zip$" -and -not (Test-Path -LiteralPath $_ -PathType Container) })) { Say "$([IO.Path]::GetFileName($f)): not an app file, so it was skipped." }
  if (-not $good.Count) { return }
  Work "Putting apps on. Leave the cable in." {
    foreach ($f in $good) {
      $n = [IO.Path]::GetFileName($f); $room = Get-Space $script:portal; $size = (Get-Item -LiteralPath $f).Length
      if (-not (Test-Room $room $size 2.5)) { Say "${n}: not put on. It needs about $(Get-SizeWords ($size * 2.5)) while it goes on, and the Portal has $(Get-SizeWords $room.Free) left. Remove some apps or games first."; continue }
      Say "$n ..."; $was = Get-Packages $script:portal; $r = Install-App $script:portal $f
      if ($r.Ok) { Save-Name $was (Get-Packages $script:portal) $f; Say "   Done. It's on the Portal." } else { Say "   Not installed. $($r.Why)"; try { Add-Content -LiteralPath $log -Value $r.Raw -Encoding UTF8 } catch { } }
    }
  }
}
function Add-Games($files) {
  Work "Copying games. Leave the cable in." {
    Set-Arcade $script:portal; $ok = 0
    foreach ($f in $files) {
      $n = [IO.Path]::GetFileName($f); $room = Get-Space $script:portal
      if (-not (Test-Room $room (Get-Item -LiteralPath $f).Length)) { Say "${n}: not copied. The Portal is nearly full, with $(Get-SizeWords $room.Free) left. Remove some apps or games first."; break }
      $why = Add-Game $script:portal $f; if ($why) { Say "${n}: not copied, as $why." } else { Say "$n is on the Portal."; $ok++ }
    }
    if (-not $ok) { return }
    if (-not (@(Get-Addons $script:portal | Where-Object { $_.Key -eq "arcade" })[0].On)) { Say "Now click Arcade to turn it on." } elseif (-not (Get-RetroArch $script:portal)) { Say "Now click Arcade to put RetroArch on, which plays them." } else { Say "Open the Arcade on the Portal to see them." }
  }
}
$bPut.Add_Click({
  $apk = Get-ChildItem -LiteralPath $here -Filter "phoenix*.apk" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $apk) { Say "The Phoenix app file is missing. Download Phoenix Setup again and unzip all of it."; return }
  Work "Putting Phoenix on. Leave the cable in." {
    $had = Get-PhoenixOn $script:portal; Say "Phoenix ..."; $r = Install-App $script:portal $apk.FullName
    if ($r.Ok) {
      if ("$(Get-Home $script:portal)" -like "$script:Phoenix/*") { Hide-PortalSaver $script:portal; if ($had.Number -and $had.Number -lt 20 -and (Set-Speed $script:portal "close" $true)) { Say "   New: Phoenix now closes each app when you leave it. To change that, click Speed up." } }
      Open-Phoenix $script:portal; $v = Get-PhoenixOn $script:portal
      if ($had.Number) { Say "   Done. The Portal now has Phoenix $($v.Name). Its settings and home screen are as they were." } else { Say "   Done. Phoenix $($v.Name) is open on the Portal: follow the setup there. Your usual home screen hasn't changed." }
    } else { Say "   Not installed. $($r.Why)"; try { Add-Content -LiteralPath $log -Value $r.Raw -Encoding UTF8 } catch { } }
  }
})
$bHome.Add_Click({ Work "Changing the home screen." {
  if (-not (Test-Phoenix $script:portal)) { Say "Put Phoenix on first."; return }
  if (Set-PhoenixHome $script:portal $true) { Say "Phoenix is now the home screen. It closes each app when you leave it, which Android lists under Accessibility. To change that, or make the Portal faster still, click Speed up." } else { Say "The Portal kept its old home screen. You can still open Phoenix as an ordinary app." }
} })
$bBack.Add_Click({ Work "Putting the old home screen back." {
  if (-not (Test-Phoenix $script:portal)) { Say "Phoenix isn't on this Portal, so there's nothing to undo."; return }
  if (Set-PhoenixHome $script:portal $false) { Say "The old home screen is back, with any Facebook apps it needs. Phoenix is still there as an ordinary app." } else { Say "The old home screen didn't start, so Phoenix has been left as the home screen. The Portal is safe to use. Please report this." }
} })
$bGone.Add_Click({
  if ([Windows.Forms.MessageBox]::Show($w, "Remove Phoenix from the Portal? Its settings go too. The old home screen is put back first, and your other apps stay.", "Remove Phoenix", "YesNo", "Question") -ne "Yes") { return }
  Work "Removing Phoenix." {
    if (-not (Test-Phoenix $script:portal)) { Say "Phoenix isn't on this Portal."; return }
    if (Remove-Phoenix $script:portal) { Say "Phoenix has been removed." } else { Say "Phoenix is still there, because the old home screen didn't start without it. The Portal is safe to use. Please report this." }
  }
})
# A list with tick boxes. Gives back the apps that were ticked, or nothing.
function Pick-Apps($apps, $title = "Remove apps", $words = "Tick the ones to take off the Portal. Their settings and sign-ins go too. The Portal's own apps aren't listed.", $press = "Remove ticked apps") {
  $d = New-Object Windows.Forms.Form; $d.Text = $title; $d.ClientSize = New-Object Drawing.Size(560, 480); $d.StartPosition = "CenterParent"; $d.FormBorderStyle = "FixedDialog"; $d.MaximizeBox = $false; $d.MinimizeBox = $false; $d.BackColor = $w.BackColor; $d.ForeColor = $w.ForeColor; $d.Font = $w.Font; $d.AutoScaleMode = "Dpi"
  $l = New-Object Windows.Forms.Label; $l.Text = $words; $l.SetBounds(20, 14, 520, 48); $d.Controls.Add($l)
  $c = New-Object Windows.Forms.CheckedListBox; $c.SetBounds(20, 68, 520, 336); $c.CheckOnClick = $true; $c.BorderStyle = "None"; $c.BackColor = Color "#1B2029"; $c.ForeColor = Color "#F2F4F7"; $c.IntegralHeight = $false; $d.Controls.Add($c)
  foreach ($a in $apps) { [void]$c.Items.Add("$($a.Name)   ($($a.Package))") }
  $ok = New-Object Windows.Forms.Button; $ok.Text = $press; $ok.SetBounds(20, 418, 220, 46); $ok.DialogResult = "OK"; $no = New-Object Windows.Forms.Button; $no.Text = "Cancel"; $no.SetBounds(400, 418, 140, 46); $no.DialogResult = "Cancel"
  foreach ($b in $ok, $no) { $b.FlatStyle = "Flat"; $b.FlatAppearance.BorderSize = 0; $b.BackColor = Color "#2B323E"; $d.Controls.Add($b) }; $d.CancelButton = $no
  $r = $d.ShowDialog($w); $i = @($c.CheckedIndices | ForEach-Object { $_ }); $d.Dispose()
  if ($r -eq "OK") { foreach ($n in $i) { $apps[$n] } }
}
# Ticked means it stays on the Portal. Gives back the ones whose tick was changed.
function Pick-Extras($extras, $title, $words, $foot) {
  $d = New-Object Windows.Forms.Form; $d.Text = $title; $d.ClientSize = New-Object Drawing.Size(560, 470); $d.StartPosition = "CenterParent"; $d.FormBorderStyle = "FixedDialog"; $d.MaximizeBox = $false; $d.MinimizeBox = $false; $d.BackColor = $w.BackColor; $d.ForeColor = $w.ForeColor; $d.Font = $w.Font; $d.AutoScaleMode = "Dpi"
  $l = New-Object Windows.Forms.Label; $l.Text = $words; $l.SetBounds(20, 14, 520, 72); $d.Controls.Add($l)
  $c = New-Object Windows.Forms.CheckedListBox; $c.SetBounds(20, 92, 520, 240); $c.CheckOnClick = $true; $c.BorderStyle = "None"; $c.BackColor = Color "#1B2029"; $c.ForeColor = Color "#F2F4F7"; $c.IntegralHeight = $false; $d.Controls.Add($c)
  foreach ($x in $extras) { [void]$c.Items.Add($x.Name, [bool]$x.On) }
  $n = New-Object Windows.Forms.Label; $n.Text = $foot; $n.Font = Font 9.5; $n.ForeColor = Color "#AAB2BF"; $n.SetBounds(20, 344, 520, 44); $d.Controls.Add($n)
  $ok = New-Object Windows.Forms.Button; $ok.Text = "Save"; $ok.SetBounds(20, 406, 120, 46); $ok.DialogResult = "OK"; $un = New-Object Windows.Forms.Button; $un.Text = "Untick all"; $un.SetBounds(152, 406, 130, 46); $no = New-Object Windows.Forms.Button; $no.Text = "Cancel"; $no.SetBounds(410, 406, 130, 46); $no.DialogResult = "Cancel"
  foreach ($b in $ok, $un, $no) { $b.FlatStyle = "Flat"; $b.FlatAppearance.BorderSize = 0; $b.BackColor = Color "#2B323E"; $d.Controls.Add($b) }; $d.CancelButton = $no
  $un.Add_Click({ for ($i = 0; $i -lt $c.Items.Count; $i++) { $c.SetItemChecked($i, $false) } })
  $r = $d.ShowDialog($w); $want = @(for ($i = 0; $i -lt $c.Items.Count; $i++) { $c.GetItemChecked($i) }); $d.Dispose()
  if ($r -eq "OK") { for ($i = 0; $i -lt $want.Count; $i++) { if ($want[$i] -ne $extras[$i].On) { $y = $extras[$i].PSObject.Copy(); $y.On = $want[$i]; $y } } }
}
$bMeta.Add_Click({
  Work "Facebook apps. Leave the cable in." {
    if ("$(Get-Home $script:portal)" -notlike "$script:Phoenix/*") { Say "Make Phoenix the home screen first. The Portal's old home screen may not start without these apps."; if (-not (Restore-Extras $script:portal)) { Say "Some Facebook apps are off and couldn't be put back. Don't restart the Portal yet." }; return }
    if (-not (Save-MustStay $script:portal)) { Say "Superframe is off and couldn't be put back. The old home screen needs it, so don't restart the Portal yet."; return }
    $have = @(Get-Extras $script:portal); if (-not $have.Count) { Say "None of the Facebook apps that can be taken off were found on this Portal."; return }
    $do = @(Pick-Extras $have "Facebook apps" "Untick the ones you don't want, then click Save. Come back and tick them to put them back. Without Messenger and WhatsApp, the Portal can't make or take those calls." "Superframe, the sign-in, updates and system parts aren't listed. Without them, a Portal can stop working."); if (-not $do.Count) { Say "Nothing was changed."; return }
    foreach ($x in $do) {
      if (Set-Extra $script:portal $x.Package $x.On) { if ($x.On) { Say "$($x.Name) is back." } else { Say "$($x.Name) has been taken off." } } else { Say "$($x.Name) couldn't be changed." }
    }
  }
})
$bFast.Add_Click({
  Work "Speed up. Leave the cable in." {
    if ("$(Get-Home $script:portal)" -notlike "$script:Phoenix/*") { Say "Make Phoenix the home screen first."; return }
    if ((Get-PhoenixOn $script:portal).Number -lt 20) { Say "This needs a newer Phoenix. Click the first button, then come back."; return }
    $do = @(Pick-Extras @(Get-Speed $script:portal) "Speed up" "Tick the ones you want, then click Save. The camera one makes the most difference, but the picture won't follow you round the room in video calls." "Nothing is removed. Untick one to undo it. They are all undone if you put the old home screen back."); if (-not $do.Count) { Say "Nothing was changed."; return }
    foreach ($x in $do) { $s = "off"; if ($x.On) { $s = "on" }; if (Set-Speed $script:portal $x.Key $x.On) { Say "$($x.Name): $s." } else { Say "$($x.Name): couldn't be changed." } }
  }
})
$bJuke.Add_Click({
  Work "Extras. Leave the cable in." {
    $v = Get-PhoenixOn $script:portal
    if (-not $v.Number) { Say "Put Phoenix on first."; return }
    $have = @(Get-Addons $script:portal | Where-Object { $_.Needs -le $v.Number })
    if ($have.Count -lt $script:Addons.Count) { Say "There are more extras in the newer Phoenix. Click the first button to update it, then come back." }
    if (-not $have.Count) { return }
    $do = @(Pick-Extras $have "Extras" "Tick the ones you want in Phoenix, then click Save. Untick one to hide it again: anything saved in it is kept." ""); if (-not $do.Count) { Say "Nothing was changed."; return }
    foreach ($x in $do) {
      $n = ($x.Name -split ":")[0]
      if (-not (Set-Addon $script:portal $x.Key $x.On)) { Say "$n couldn't be changed. On the Portal, try Phoenix, Settings." }
      elseif (-not $x.On) { Say "$n is hidden." }
      elseif ($x.Key -eq "jukebox") { Say "Jukebox is on. Next: copy your music onto a memory stick, unplug this cable from the Portal, and plug the stick in there instead." }
      elseif ($x.Key -eq "arcade") { Say "Arcade is on. Now click the Arcade button here to finish setting it up." }
      else { Say "$n is on. Look for the Food button on the Portal." }
    }
  }
})
# One window for the Arcade. Gives back which button was clicked.
function Ask-Arcade($ra, $count, $left) {
  $d = New-Object Windows.Forms.Form; $d.Text = "Arcade"; $d.ClientSize = New-Object Drawing.Size(560, 372); $d.StartPosition = "CenterParent"; $d.FormBorderStyle = "FixedDialog"; $d.MaximizeBox = $false; $d.MinimizeBox = $false; $d.BackColor = $w.BackColor; $d.ForeColor = $w.ForeColor; $d.Font = $w.Font; $d.AutoScaleMode = "Dpi"
  $l = New-Object Windows.Forms.Label; $l.SetBounds(20, 14, 520, 112); $d.Controls.Add($l)
  $has = "RetroArch isn't on this Portal yet. It's a separate free program that plays the games, about 180 MB, and comes straight from its makers."; if ($ra) { $has = "RetroArch is on this Portal." }
  $l.Text = "The Arcade comes with no games. Add .zip game files you have the right to use, with their names left as they are.`n`n$has`nGames on the Portal: $count$left"
  $y = 138; $tag = $null
  foreach ($x in @("ra", $(if ($ra) { "Redo RetroArch's settings" } else { "1. Put RetroArch on" })), @("add", "2. Add games"), @("del", "Remove games")) {
    $b = New-Object Windows.Forms.Button; $b.Text = $x[1]; $b.Tag = $x[0]; $b.SetBounds(20, $y, 520, 48); $b.FlatStyle = "Flat"; $b.FlatAppearance.BorderSize = 0; $b.Font = Font 11 $true; $b.DialogResult = "OK"; $b.BackColor = Color "#2B323E"
    if (($x[0] -eq "ra" -and -not $ra) -or ($x[0] -eq "add" -and $ra)) { $b.BackColor = Color "#F5B544"; $b.ForeColor = Color "#14181F" }
    if ($x[0] -eq "del" -and -not $count) { $b.Enabled = $false }
    $b.Add_Click({ param($who) $script:arcPick = $who.Tag }); $d.Controls.Add($b); $y += 56
  }
  $no = New-Object Windows.Forms.Button; $no.Text = "Close"; $no.SetBounds(420, 314, 120, 44); $no.FlatStyle = "Flat"; $no.FlatAppearance.BorderSize = 0; $no.BackColor = Color "#2B323E"; $no.DialogResult = "Cancel"; $d.Controls.Add($no); $d.CancelButton = $no
  $script:arcPick = ""; $r = $d.ShowDialog($w); $d.Dispose(); if ($r -eq "OK") { return $script:arcPick }; return ""
}
$bArc.Add_Click({
  $script:addZips = @()
  Work "Arcade. Leave the cable in." {
    $v = Get-PhoenixOn $script:portal
    if ($v.Number -lt 9) { Say "The Arcade needs a newer Phoenix. Click the first button, then come back."; return }
    if (-not (@(Get-Addons $script:portal | Where-Object { $_.Key -eq "arcade" })[0].On)) { if (Set-Addon $script:portal "arcade" $true) { Say "Arcade is on. Its button is on the Portal's home screen." } else { Say "The Arcade couldn't be turned on. On the Portal, try Phoenix, Settings, Arcade."; return } }
    Set-Arcade $script:portal; $ra = Get-RetroArch $script:portal; $games = @(Get-Games $script:portal)
    $room = Get-Space $script:portal; $left = ""; if ($room.Known) { $left = ".  Space left: $(Get-SizeWords $room.Free)" }
    $do = Ask-Arcade $ra $games.Count $left
    if ($do -eq "ra") {
      if (-not $ra) {
        if (-not (Test-Room $room 180MB 2.5)) { Say "RetroArch needs about 450 MB while it goes on, and the Portal has $(Get-SizeWords $room.Free) left. Remove some apps first."; return }
        Say "RetroArch: downloading from its makers ..."
        $f = Get-RetroArchFile $script:portal { param($mb) Show-State "Downloading RetroArch: $mb MB of about 180" "#FFD07A" }
        Show-State "Putting RetroArch on. This takes a minute or two." "#FFD07A"; $r = Install-App $script:portal $f
        if (-not $r.Ok) { Say "   Not installed. $($r.Why)"; return }; Say "   RetroArch is on."
      }
      Show-State "Setting RetroArch up. It opens on the Portal for a moment." "#FFD07A"
      if (Set-RetroArch $script:portal) { Say "RetroArch is set up. Next, on the Portal: open the Arcade and follow its page to get the emulator." } else { Say "RetroArch is on, but its settings couldn't be written. Open it once on the Portal, then click Arcade here and choose Redo RetroArch's settings." }
    } elseif ($do -eq "add") {
      $d = New-Object Windows.Forms.OpenFileDialog; $d.Multiselect = $true; $d.Title = "Choose the game files"; $d.Filter = "Arcade games|*.zip"
      if ($d.ShowDialog($w) -eq "OK") { $script:addZips = @($d.FileNames) }
    } elseif ($do -eq "del") {
      $go = @(Pick-Apps @($games | ForEach-Object { [pscustomobject]@{ Name = $_ -replace "\.zip$", ""; Package = $_ } }) "Remove games" "Tick the games to take off the Portal. Your own copies on this computer aren't touched." "Remove ticked games")
      foreach ($g in $go) { if (Remove-Game $script:portal $g.Package) { Say "$($g.Name) has been removed." } else { Say "$($g.Name) couldn't be removed." } }
    }
  }
  if ($script:addZips.Count) { Add-Games $script:addZips }
})
$bApps.Add_Click({
  Work "Removing apps. Leave the cable in." {
    $all = @(Get-AddedApps $script:portal | Sort-Object Name)
    foreach ($a in @($all | Where-Object { $_.IsHome })) { Say "$($a.Name) is the home screen at the moment, so it isn't in the list." }
    $can = @($all | Where-Object { -not $_.IsHome }); if (-not $can.Count) { Say "There are no added apps to remove."; return }
    $go = @(Pick-Apps $can); if (-not $go.Count) { Say "Nothing was removed."; return }
    foreach ($a in $go) { if (Remove-App $script:portal $a.Package) { Say "$($a.Name) has been removed." } else { Say "$($a.Name) couldn't be removed." } }
  }
})
$drop.Add_Click({
  $d = New-Object Windows.Forms.OpenFileDialog; $d.Multiselect = $true; $d.Title = "Choose the apps to put on the Portal"; $d.Filter = "Apps and arcade games|*.apk;*.apkm;*.xapk;*.apks;*.zip"
  if ($d.ShowDialog($w) -eq "OK") { Add-Apps $d.FileNames }
})
$w.Add_DragEnter({ if ($_.Data.GetDataPresent([Windows.Forms.DataFormats]::FileDrop)) { $_.Effect = "Copy" } })
$w.Add_DragDrop({ $script:dropped = @($_.Data.GetData([Windows.Forms.DataFormats]::FileDrop)); $later.Start() })
$later = New-Object Windows.Forms.Timer; $later.Interval = 50; $later.Add_Tick({ $later.Stop(); Add-Apps $script:dropped })   # let Explorer finish the drag first
$bHelp.Add_Click({ Start-Process (Join-Path $here "Guide.html") })

$tick = New-Object Windows.Forms.Timer; $tick.Interval = 2500; $tick.Add_Tick({ Look })
$w.Add_Shown({
  Buttons
  if (-not (Find-Adb)) {
    $a = [Windows.Forms.MessageBox]::Show($w, "To talk to the Portal this needs Google's free USB tool (Android platform-tools, about 8 MB).`n`nDownload it from Google now? By using it you accept Google's terms for it.", "One small download", "YesNo", "Question")
    if ($a -ne "Yes") { Show-State "Nothing can be done without Google's USB tool. Open this again when you're ready." "#FF9B8F"; return }
    Show-State "Downloading Google's USB tool..." "#FFD07A"; [Windows.Forms.Application]::DoEvents()
    try { [void](Get-Adb) } catch { Show-State "The download didn't work. Check the internet, then open this again." "#FF9B8F"; Say "$_"; return }
  }
  Show-State "Looking for the Portal..." "#FFD07A"; $script:busy = $true
  try { [void](Invoke-Adb @("start-server") 30) } catch { } finally { $script:busy = $false }
  Look; $tick.Start()
})
$w.Add_FormClosing({ if ($script:busy -and $script:said -like "Putting*") { $_.Cancel = $true; Say "Still working. Give it a moment." } else { $tick.Stop() } })
[void]$w.ShowDialog()
