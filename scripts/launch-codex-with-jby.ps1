[CmdletBinding()]
param(
  [switch]$CoLaunchJby
)

$ErrorActionPreference = 'Stop'
$EngineRoot = Split-Path -Parent $PSScriptRoot
$StateRoot = Join-Path $env:LOCALAPPDATA 'JBYLiquidGlass'
$CommonPath = Join-Path $EngineRoot 'scripts\common-windows.ps1'
$StartScript = Join-Path $EngineRoot 'scripts\start-dream-skin.ps1'
$TrayScript = Join-Path $EngineRoot 'scripts\tray-jby-liquid-glass.ps1'

. $CommonPath

if (-not $CoLaunchJby) {
  $codex = $null
  try { $codex = Get-DreamSkinCodexInstall } catch {}
  if ($null -ne $codex) {
    $null = Start-DreamSkinCodex -Codex $codex
  } else {
    $aumid = $null
    try {
      $aumid = (Get-StartApps | Where-Object { $_.AppID -like 'OpenAI.Codex*' } | Select-Object -First 1).AppID
    } catch {}
    if (-not $aumid) { $aumid = 'OpenAI.Codex_2p2nqsd0c76g0!App' }
    Start-Process -FilePath 'explorer.exe' -ArgumentList "shell:AppsFolder\$aumid" | Out-Null
  }
  exit 0
}

# 1. Ensure unified tray is running
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$trayRunning = $false
$trayMutex = $null
try {
  $trayMutex = [System.Threading.Mutex]::new($false, "Local\JBYLiquidGlass.$sid.Tray")
  $free = $false
  try { $free = $trayMutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $free = $true }
  if ($free) {
    try { $trayMutex.ReleaseMutex() } catch {}
  } else {
    $trayRunning = $true
  }
} catch {} finally {
  if ($null -ne $trayMutex) { $trayMutex.Dispose() }
}
$psExe = (Get-Command powershell.exe -ErrorAction Stop).Source
if (-not $trayRunning -and (Test-Path -LiteralPath $TrayScript -PathType Leaf)) {
  $trayArgs = "-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy RemoteSigned -File `"$TrayScript`""
  Start-DreamSkinHeadlessProcess -FilePath $psExe -ArgumentLine $trayArgs -WorkingDirectory $EngineRoot | Out-Null
}

function Show-ExistingCodexWindowIfAny {
  $vis = @(Get-Process -Name 'ChatGPT' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero })
  if ($vis.Count -eq 0) { return $false }
  if (-not ('JbyWinFocusV2' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class JbyWinFocusV2 {
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
}
'@ -ErrorAction SilentlyContinue
  }
  foreach ($p in $vis) {
    try {
      $hWnd = $p.MainWindowHandle
      if ([JbyWinFocusV2]::IsIconic($hWnd) -or -not [JbyWinFocusV2]::IsZoomed($hWnd)) {
        [void][JbyWinFocusV2]::ShowWindowAsync($hWnd, 3)
      } else {
        [void][JbyWinFocusV2]::ShowWindowAsync($hWnd, 5)
      }
      [void][JbyWinFocusV2]::SetForegroundWindow($hWnd)
    } catch {}
  }
  return $true
}

$cdp9335Alive = $false
try {
  $v = Invoke-RestMethod -Uri 'http://127.0.0.1:9335/json/version' -TimeoutSec 1
  if ($v) { $cdp9335Alive = $true }
} catch {}

$allChat = @(Get-Process -Name 'ChatGPT' -ErrorAction SilentlyContinue)
$visChat = @($allChat | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero })

if ($visChat.Count -gt 0 -and $cdp9335Alive) {
  [void](Show-ExistingCodexWindowIfAny)
  $injAlive = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -and $_.CommandLine -match 'JBYLiquidGlass\\engine\\scripts\\injector\.mjs' -and $_.CommandLine -match '--port\s+9335'
  })
  if ($injAlive.Count -eq 0 -and (Test-Path -LiteralPath $StartScript -PathType Leaf)) {
    $startArgs = "-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy RemoteSigned -File `"$StartScript`" -Port 9335 -Quiet"
    Start-DreamSkinHeadlessProcess -FilePath $psExe -ArgumentLine $startArgs -WorkingDirectory $EngineRoot | Out-Null
  }
  exit 0
}

# If ChatGPT is running headless (no visible window), first try Store package activation once; if still no window or no CDP, clean stuck zombies
if ($allChat.Count -gt 0 -and $visChat.Count -eq 0) {
  if ($cdp9335Alive) {
    try {
      $codex = Get-DreamSkinCodexInstall
      if ($null -ne $codex) { $null = Start-DreamSkinCodex -Codex $codex }
      Start-Sleep -Milliseconds 1800
      if (Show-ExistingCodexWindowIfAny) { exit 0 }
    } catch {}
  }
  Get-Process -Name 'ChatGPT' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Get-Process -Name 'codex' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 600
}

# Launch Codex with CDP 9335 + Liquid Glass skin (zero terminal popup, always maximized)
Remove-Item -LiteralPath (Join-Path $StateRoot 'paused') -Force -ErrorAction SilentlyContinue
if (Test-Path -LiteralPath $StartScript -PathType Leaf) {
  $launchArgs = "-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy RemoteSigned -File `"$StartScript`" -Port 9335 -RestartExisting"
  $proc = Start-DreamSkinHeadlessProcess -FilePath $psExe -ArgumentLine $launchArgs -WorkingDirectory $EngineRoot -PassThru
  try {
    [void]$proc.WaitForExit()
  } finally {
    $proc.Dispose()
  }
}
