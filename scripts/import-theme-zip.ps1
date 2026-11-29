[CmdletBinding()]
param(
  [string]$ArchivePath = '',
  [string]$SourceThemeId = '',
  [string]$StateRoot = (Join-Path $env:LOCALAPPDATA 'JBYLiquidGlass'),
  [switch]$ConvertToLiquidGlass,
  [switch]$PreserveOriginal,
  [ValidateSet('none', 'codex', 'antigravity', 'both')][string]$Target = 'none'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if (-not $ArchivePath -and -not $SourceThemeId) {
  throw 'Either -ArchivePath or -SourceThemeId is required.'
}

function ConvertTo-RgbHex {
  param([int]$R, [int]$G, [int]$B)
  return ('#{0:x2}{1:x2}{2:x2}' -f [Math]::Max(0, [Math]::Min(255, $R)), [Math]::Max(0, [Math]::Min(255, $G)), [Math]::Max(0, [Math]::Min(255, $B)))
}

function ConvertTo-TintedTone {
  param(
    [double]$BaseR,
    [double]$BaseG,
    [double]$BaseB,
    [double]$TargetLum,
    [double]$ChromaMix = 0.34
  )
  $curLum = (0.2126 * $BaseR + 0.7152 * $BaseG + 0.0722 * $BaseB)
  if ($curLum -lt 1.0) { $curLum = 1.0 }
  $nr = $BaseR / $curLum
  $ng = $BaseG / $curLum
  $nb = $BaseB / $curLum
  # Blend normalized chromatic tint with neutral gray to prevent muddy or neon casts
  $mr = (1.0 - $ChromaMix) + $ChromaMix * $nr
  $mg = (1.0 - $ChromaMix) + $ChromaMix * $ng
  $mb = (1.0 - $ChromaMix) + $ChromaMix * $nb
  $mLum = (0.2126 * $mr + 0.7152 * $mg + 0.0722 * $mb)
  if ($mLum -lt 0.01) { $mLum = 1.0 }
  $scale = ($TargetLum * 255.0) / $mLum
  return (ConvertTo-RgbHex -R ([int][Math]::Round($mr * $scale)) -G ([int][Math]::Round($mg * $scale)) -B ([int][Math]::Round($mb * $scale)))
}

function Get-WallpaperOpticsFromImage {
  param([Parameter(Mandatory = $true)][string]$ImagePath)
  $bmp = $null
  $thumb = $null
  try {
    $bmp = [System.Drawing.Bitmap]::new($ImagePath)
    $grid = 44
    $thumb = [System.Drawing.Bitmap]::new($bmp, $grid, $grid)
    $buckets = @{}
    $lumList = New-Object System.Collections.Generic.List[double]
    $lumSum = 0.0
    $lumCount = 0
    $atmR = 0.0; $atmG = 0.0; $atmB = 0.0; $atmW = 0.0
    for ($y = 0; $y -lt $grid; $y++) {
      for ($x = 0; $x -lt $grid; $x++) {
        $c = $thumb.GetPixel($x, $y)
        if ($c.A -lt 200) { continue }
        $lum = (0.2126 * $c.R + 0.7152 * $c.G + 0.0722 * $c.B) / 255.0
        $lumSum += $lum
        $lumCount++
        $lumList.Add($lum)
        $maxC = [Math]::Max($c.R, [Math]::Max($c.G, $c.B))
        $minC = [Math]::Min($c.R, [Math]::Min($c.G, $c.B))
        $sat = if ($maxC -gt 0) { ($maxC - $minC) / [double]$maxC } else { 0.0 }
        # Sample atmospheric dark/midtone tint across the real artwork (for cohesive obsidian/pearl glass)
        if ($lum -ge 0.06 -and $lum -le 0.68) {
          $lumBonus = if ($lum -le 0.42) { 0.8 } else { 0.2 }
          $aw = 0.6 + ($sat * 1.8) + $lumBonus
          $atmR += $c.R * $aw
          $atmG += $c.G * $aw
          $atmB += $c.B * $aw
          $atmW += $aw
        }
        if ($lum -lt 0.22 -or $lum -gt 0.90 -or $sat -lt 0.22) { continue }
        $qr = [int]([Math]::Floor($c.R / 24.0) * 24 + 12)
        $qg = [int]([Math]::Floor($c.G / 24.0) * 24 + 12)
        $qb = [int]([Math]::Floor($c.B / 24.0) * 24 + 12)
        $key = "$qr,$qg,$qb"
        $weight = (1.0 + ($sat * 4.5)) * (0.45 + $lum)
        if ($buckets.ContainsKey($key)) {
          $buckets[$key].Score += $weight
        } else {
          $buckets[$key] = [pscustomobject]@{ R = $qr; G = $qg; B = $qb; Score = $weight }
        }
      }
    }
    $avgLum = if ($lumCount -gt 0) { $lumSum / [double]$lumCount } else { 0.5 }
    $lumArr = $lumList.ToArray()
    [Array]::Sort($lumArr)
    $p10 = if ($lumArr.Count -gt 10) { $lumArr[[int]($lumArr.Count * 0.10)] } else { 0.2 }
    $p90 = if ($lumArr.Count -gt 10) { $lumArr[[int]($lumArr.Count * 0.90)] } else { 0.8 }
    $dynamicRange = [Math]::Max(0.0, $p90 - $p10)
    # High-contrast scenes with mid-low average luminance read far cleaner as dark obsidian glass
    $appearance = if ($avgLum -lt 0.48 -or ($avgLum -lt 0.54 -and $dynamicRange -gt 0.58)) { 'dark' } else { 'light' }
    $sorted = @($buckets.Values | Sort-Object -Property Score -Descending)
    if ($sorted.Count -eq 0) {
      $primary = if ($appearance -eq 'dark') { [pscustomobject]@{ R = 122; G = 162; B = 255 } } else { [pscustomobject]@{ R = 79; G = 109; B = 245 } }
      $secondary = if ($appearance -eq 'dark') { [pscustomobject]@{ R = 183; G = 148; B = 246 } } else { [pscustomobject]@{ R = 109; G = 140; B = 255 } }
      $tertiary = if ($appearance -eq 'dark') { [pscustomobject]@{ R = 147; G = 197; B = 253 } } else { [pscustomobject]@{ R = 91; G = 124; B = 250 } }
    } else {
      $primary = $sorted[0]
      $secondary = $null
      $tertiary = $null
      for ($i = 1; $i -lt $sorted.Count; $i++) {
        $cand = $sorted[$i]
        $dist = [Math]::Abs($cand.R - $primary.R) + [Math]::Abs($cand.G - $primary.G) + [Math]::Abs($cand.B - $primary.B)
        if ($null -eq $secondary -and $dist -ge 68) {
          $secondary = $cand
          continue
        }
        if ($null -ne $secondary -and $null -eq $tertiary) {
          $dist2 = [Math]::Abs($cand.R - $secondary.R) + [Math]::Abs($cand.G - $secondary.G) + [Math]::Abs($cand.B - $secondary.B)
          if ($dist -ge 54 -and $dist2 -ge 54) {
            $tertiary = $cand
            break
          }
        }
      }
      if ($null -eq $secondary) {
        $secondary = [pscustomobject]@{
          R = [int][Math]::Min(255, [Math]::Round($primary.R * 0.84 + 28))
          G = [int][Math]::Min(255, [Math]::Round($primary.G * 0.88 + 26))
          B = [int][Math]::Min(255, [Math]::Round($primary.B * 0.94 + 34))
        }
      }
      if ($null -eq $tertiary) {
        $tertiary = [pscustomobject]@{
          R = [int][Math]::Min(255, [Math]::Round(($primary.R + $secondary.R) * 0.5 + 18))
          G = [int][Math]::Min(255, [Math]::Round(($primary.G + $secondary.G) * 0.5 + 14))
          B = [int][Math]::Min(255, [Math]::Round(($primary.B + $secondary.B) * 0.5 + 22))
        }
      }
    }
    $baseR = if ($atmW -gt 0.1) { ($atmR / $atmW) * 0.72 + $primary.R * 0.28 } else { $primary.R }
    $baseG = if ($atmW -gt 0.1) { ($atmG / $atmW) * 0.72 + $primary.G * 0.28 } else { $primary.G }
    $baseB = if ($atmW -gt 0.1) { ($atmB / $atmW) * 0.72 + $primary.B * 0.28 } else { $primary.B }
    $hiBoost = if ($appearance -eq 'dark') { 34 } else { -24 }
    return @{
      Appearance = $appearance
      AvgLum = $avgLum
      DynamicRange = $dynamicRange
      BaseR = $baseR
      BaseG = $baseG
      BaseB = $baseB
      Accent = (ConvertTo-RgbHex -R $primary.R -G $primary.G -B $primary.B)
      AccentAlt = (ConvertTo-RgbHex -R $secondary.R -G $secondary.G -B $secondary.B)
      Secondary = (ConvertTo-RgbHex -R $tertiary.R -G $tertiary.G -B $tertiary.B)
      Highlight = (ConvertTo-RgbHex -R ($primary.R + $hiBoost) -G ($primary.G + $hiBoost) -B ($primary.B + $hiBoost))
    }
  } catch {
    return @{
      Appearance = 'dark'
      AvgLum = 0.45
      DynamicRange = 0.55
      BaseR = 46; BaseG = 52; BaseB = 78
      Accent = '#6d8cff'
      AccentAlt = '#a58cff'
      Secondary = '#93c5fd'
      Highlight = '#c4b5fd'
    }
  } finally {
    if ($null -ne $thumb) { $thumb.Dispose() }
    if ($null -ne $bmp) { $bmp.Dispose() }
  }
}

function Test-HexColor {
  param([string]$Value)
  if (-not $Value) { return $false }
  return ($Value.Trim() -match '^#[0-9a-fA-F]{6}$')
}

function Save-ThemeThumbJpeg {
  param(
    [Parameter(Mandatory = $true)][string]$SourceImagePath,
    [Parameter(Mandatory = $true)][string[]]$OutputPaths,
    [double]$FocusX = 0.5,
    [double]$FocusY = 0.45
  )
  $src = $null
  $bmp = $null
  $g = $null
  $encParams = $null
  try {
    $src = [System.Drawing.Bitmap]::new($SourceImagePath)
    $tw = 360
    $th = 200
    $sRatio = $src.Width / [double][Math]::Max(1, $src.Height)
    $tRatio = $tw / [double]$th
    $sx = 0.0; $sy = 0.0; $sw = [double]$src.Width; $sh = [double]$src.Height
    if ($sRatio -gt $tRatio) {
      $sw = $src.Height * $tRatio
      $sx = ($src.Width - $sw) * [Math]::Max(0.0, [Math]::Min(1.0, $FocusX))
    } else {
      $sh = $src.Width / $tRatio
      $sy = ($src.Height - $sh) * [Math]::Max(0.0, [Math]::Min(1.0, $FocusY))
    }
    $bmp = [System.Drawing.Bitmap]::new($tw, $th)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $dstRect = [System.Drawing.Rectangle]::new(0, 0, $tw, $th)
    $g.DrawImage($src, $dstRect, [float]$sx, [float]$sy, [float]$sw, [float]$sh, [System.Drawing.GraphicsUnit]::Pixel)

    $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
    $encParams = [System.Drawing.Imaging.EncoderParameters]::new(1)
    $encParams.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, 86L)

    foreach ($outPath in $OutputPaths) {
      New-Item -ItemType Directory -Force -Path (Split-Path -Parent $outPath) | Out-Null
      $tmp = "$outPath.tmp-$PID"
      if ($null -ne $jpegCodec) {
        $bmp.Save($tmp, $jpegCodec, $encParams)
      } else {
        $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Jpeg)
      }
      if (Test-Path -LiteralPath $outPath) { Remove-Item -LiteralPath $outPath -Force }
      Move-Item -LiteralPath $tmp -Destination $outPath -Force
    }
  } finally {
    if ($null -ne $encParams) { $encParams.Dispose() }
    if ($null -ne $g) { $g.Dispose() }
    if ($null -ne $bmp) { $bmp.Dispose() }
    if ($null -ne $src) { $src.Dispose() }
  }
}

function Build-PureLiquidGlassThemeObj {
  param(
    [Parameter(Mandatory = $true)]$SourceObj,
    [Parameter(Mandatory = $true)][string]$TargetId,
    [Parameter(Mandatory = $true)][string]$ImageName,
    [Parameter(Mandatory = $true)][string]$ImagePath
  )
  $sampled = Get-WallpaperOpticsFromImage -ImagePath $ImagePath
  $appearance = if ($SourceObj.appearance -in @('light', 'dark')) { [string]$SourceObj.appearance } else { $sampled.Appearance }

  $srcColors = $SourceObj.colors
  $accent = if ($srcColors -and (Test-HexColor ([string]$srcColors.accent))) { ([string]$srcColors.accent).Trim() } else { $sampled.Accent }
  $accentAlt = if ($srcColors -and (Test-HexColor ([string]$srcColors.accentAlt)) -and (([string]$srcColors.accentAlt).Trim() -ine $accent)) { ([string]$srcColors.accentAlt).Trim() } else { $sampled.AccentAlt }
  $secondary = if ($srcColors -and (Test-HexColor ([string]$srcColors.secondary))) { ([string]$srcColors.secondary).Trim() } else { $sampled.Secondary }
  $highlight = if ($srcColors -and (Test-HexColor ([string]$srcColors.highlight))) { ([string]$srcColors.highlight).Trim() } else { $sampled.Highlight }

  $baseName = if ($SourceObj.name) { ([string]$SourceObj.name).Trim() } else { $TargetId }
  $lgName = if ($baseName -match '液态玻璃|Liquid\s*Glass') { $baseName } else { "$baseName · 液态玻璃" }
  $baseSub = if ($SourceObj.brandSubtitle) { ([string]$SourceObj.brandSubtitle).Trim() } else { $TargetId.ToUpperInvariant() }
  $lgSub = if ($baseSub -match '液态玻璃|LIQUID\s*GLASS') { $baseSub } else { "$baseSub · 液态玻璃" }

  $fx = if ($SourceObj.art -and $null -ne $SourceObj.art.focusX) { [double]$SourceObj.art.focusX } else { 0.5 }
  $fy = if ($SourceObj.art -and $null -ne $SourceObj.art.focusY) { [double]$SourceObj.art.focusY } else { 0.45 }

  # Auto-derive cohesive atmospheric obsidian (dark) or soft pearl (light) glass base tones from the actual wallpaper!
  $cleanColors = if ($appearance -eq 'dark') {
    [ordered]@{
      background = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.085 -ChromaMix 0.42)
      panel = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.135 -ChromaMix 0.44)
      panelAlt = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.185 -ChromaMix 0.46)
      accent = $accent
      accentAlt = $accentAlt
      secondary = $secondary
      highlight = $highlight
      text = '#f4f6fc'
      muted = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.78 -ChromaMix 0.18)
      line = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.30 -ChromaMix 0.36)
    }
  } else {
    [ordered]@{
      background = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.965 -ChromaMix 0.08)
      panel = '#fefefe'
      panelAlt = (ConvertTo-TintedTone -BaseR $sampled.BaseR -BaseG $sampled.BaseG -BaseB $sampled.BaseB -TargetLum 0.925 -ChromaMix 0.10)
      accent = $accent
      accentAlt = $accentAlt
      secondary = $secondary
      highlight = $highlight
      text = '#1e1b18'
      muted = '#646060'
      line = '#d5d3d2'
    }
  }

  return [ordered]@{
    schemaVersion = 1
    id = $TargetId
    name = $lgName
    brandSubtitle = $lgSub
    image = $ImageName
    appearance = $appearance
    liquidGlass = $true
    synthesizedFrom = if ($SourceObj.id) { [string]$SourceObj.id } else { '' }
    art = [ordered]@{
      focusX = $fx
      focusY = $fy
      safeArea = 'none'
      taskMode = 'full'
    }
    colors = $cleanColors
  }
}

$themesDir = Join-Path $StateRoot 'themes'
$thumbDir = Join-Path $StateRoot 'thumb-cache'
$activeCodexDir = Join-Path $StateRoot 'active-theme'
$activeAgyFile = Join-Path $StateRoot 'antigravity\active-theme.json'
New-Item -ItemType Directory -Force -Path $themesDir | Out-Null

$stage = $null
try {
  $themeRoot = ''
  $rawId = ''

  if ($SourceThemeId) {
    $cleanSrcId = $SourceThemeId.Trim()
    if ($cleanSrcId -notmatch '^[a-zA-Z0-9._-]+$') {
      throw "Invalid SourceThemeId: $SourceThemeId"
    }
    $themeRoot = Join-Path $themesDir $cleanSrcId
    if (-not (Test-Path -LiteralPath (Join-Path $themeRoot 'theme.json') -PathType Leaf)) {
      throw "Source theme not found: $cleanSrcId"
    }
    $rawId = $cleanSrcId
    $ConvertToLiquidGlass = $true
    $PreserveOriginal = $true
  } else {
    if (-not (Test-Path -LiteralPath $ArchivePath -PathType Leaf)) {
      throw "Archive not found: $ArchivePath"
    }
    $stage = Join-Path ([System.IO.Path]::GetTempPath()) ('jby-zip-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    Expand-Archive -LiteralPath $ArchivePath -DestinationPath $stage -Force

    $themeRoot = $stage
    $themeJsonFound = $null
    if (Test-Path -LiteralPath (Join-Path $themeRoot 'theme.json') -PathType Leaf) {
      $themeJsonFound = Join-Path $themeRoot 'theme.json'
    } else {
      $deepJson = Get-ChildItem -LiteralPath $stage -Recurse -File -Filter 'theme.json' | Select-Object -First 1
      if ($null -ne $deepJson) {
        $themeRoot = $deepJson.DirectoryName
        $themeJsonFound = $deepJson.FullName
      }
    }
    $rawId = [System.IO.Path]::GetFileNameWithoutExtension($ArchivePath)
  }

  $themeJsonPath = Join-Path $themeRoot 'theme.json'
  if (Test-Path -LiteralPath $themeJsonPath -PathType Leaf) {
    $themeObj = (Get-Content -LiteralPath $themeJsonPath -Raw -Encoding UTF8) | ConvertFrom-Json -ErrorAction Stop
    if ($null -eq $themeObj) { throw 'Invalid theme.json.' }
  } else {
    # Wallpaper-only / non-standard ZIP: auto-pick the largest image anywhere in the archive and synthesize a Liquid Glass theme!
    $bestImg = Get-ChildItem -LiteralPath $stage -Recurse -File | Where-Object { $_.Extension -match '^\.(png|jpe?g|webp|bmp)$' } | Sort-Object -Property Length -Descending | Select-Object -First 1
    if ($null -eq $bestImg) { throw 'No theme.json or wallpaper image found inside ZIP.' }
    $themeRoot = $bestImg.DirectoryName
    $themeObj = [pscustomobject]@{
      schemaVersion = 1
      id = $rawId
      name = $rawId
      brandSubtitle = $rawId.ToUpperInvariant()
      image = $bestImg.Name
    }
    $ConvertToLiquidGlass = $true
  }

  $baseRawId = if ($themeObj.id) { [string]$themeObj.id } else { $rawId }
  $baseThemeId = ($baseRawId.Trim() -replace '[^a-zA-Z0-9._-]', '-')
  if (-not $baseThemeId -or $baseThemeId.StartsWith('.')) { $baseThemeId = 'imported-' + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() }

  $imageName = if ($themeObj.image) { [System.IO.Path]::GetFileName([string]$themeObj.image) } else { '' }
  $imagePath = if ($imageName) { Join-Path $themeRoot $imageName } else { '' }
  if (-not $imagePath -or -not (Test-Path -LiteralPath $imagePath -PathType Leaf)) {
    $fallbackImg = Get-ChildItem -LiteralPath $themeRoot -Recurse -File | Where-Object { $_.Extension -match '^\.(png|jpe?g|webp|bmp)$' } | Sort-Object -Property Length -Descending | Select-Object -First 1
    if ($null -eq $fallbackImg) { throw 'No wallpaper image file found inside theme package.' }
    $imageName = $fallbackImg.Name
    $imagePath = $fallbackImg.FullName
  }

  $finalThemeId = $baseThemeId
  $isLg = $false

  if ($ConvertToLiquidGlass) {
    $isLg = $true
    # Preserve original theme if importing ZIP with -PreserveOriginal or synthesizing from existing library theme
    if (-not $SourceThemeId -and $PreserveOriginal -and -not $baseThemeId.EndsWith('-liquid-glass')) {
      $origDest = Join-Path $themesDir $baseThemeId
      New-Item -ItemType Directory -Force -Path $origDest | Out-Null
      Get-ChildItem -LiteralPath $origDest -Force | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
      Copy-Item -Path (Join-Path $themeRoot '*') -Destination $origDest -Recurse -Force
      $origFx = if ($themeObj.art -and $null -ne $themeObj.art.focusX) { [double]$themeObj.art.focusX } else { 0.5 }
      $origFy = if ($themeObj.art -and $null -ne $themeObj.art.focusY) { [double]$themeObj.art.focusY } else { 0.45 }
      $origThumbKey = $baseThemeId -replace '[^a-zA-Z0-9._-]', '_'
      Save-ThemeThumbJpeg -SourceImagePath (Join-Path $origDest $imageName) -OutputPaths @(
        (Join-Path $thumbDir ($origThumbKey + '.jpg')),
        (Join-Path $thumbDir ('agy_' + $origThumbKey + '.jpg'))
      ) -FocusX $origFx -FocusY $origFy
    }

    if (-not $finalThemeId.EndsWith('-liquid-glass') -and $finalThemeId -ne 'harmony-liquid-glass-lunar') {
      $finalThemeId = "$baseThemeId-liquid-glass"
    }

    $destDir = Join-Path $themesDir $finalThemeId
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
    Get-ChildItem -LiteralPath $destDir -Force | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

    # Pure Liquid Glass synthesis: keep ONLY the wallpaper image (plus archive original theme.css for reference, NEVER load it!)
    $destImagePath = Join-Path $destDir $imageName
    Copy-Item -LiteralPath $imagePath -Destination $destImagePath -Force
    $srcCssPath = Join-Path $themeRoot 'theme.css'
    if (Test-Path -LiteralPath $srcCssPath -PathType Leaf) {
      Copy-Item -LiteralPath $srcCssPath -Destination (Join-Path $destDir 'theme.original.css') -Force
    }

    $lgObj = Build-PureLiquidGlassThemeObj -SourceObj $themeObj -TargetId $finalThemeId -ImageName $imageName -ImagePath $destImagePath
    $destThemeJsonPath = Join-Path $destDir 'theme.json'
    $jsonOut = ($lgObj | ConvertTo-Json -Depth 10) + "`r`n"
    [System.IO.File]::WriteAllText($destThemeJsonPath, $jsonOut, [System.Text.UTF8Encoding]::new($false))
    $fx = [double]$lgObj.art.focusX
    $fy = [double]$lgObj.art.focusY
    $finalName = [string]$lgObj.name
  } else {
    $themeObj | Add-Member -MemberType NoteProperty -Name 'id' -Value $finalThemeId -Force
    $themeObj | Add-Member -MemberType NoteProperty -Name 'image' -Value $imageName -Force
    $destDir = Join-Path $themesDir $finalThemeId
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
    Get-ChildItem -LiteralPath $destDir -Force | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Copy-Item -Path (Join-Path $themeRoot '*') -Destination $destDir -Recurse -Force
    $destImagePath = Join-Path $destDir $imageName
    $destThemeJsonPath = Join-Path $destDir 'theme.json'
    $isLg = [bool]($themeObj.liquidGlass -eq $true -or $finalThemeId -eq 'harmony-liquid-glass-lunar' -or $finalThemeId.EndsWith('-liquid-glass'))
    $jsonOut = ($themeObj | ConvertTo-Json -Depth 10) + "`r`n"
    [System.IO.File]::WriteAllText($destThemeJsonPath, $jsonOut, [System.Text.UTF8Encoding]::new($false))
    $fx = if ($themeObj.art -and $null -ne $themeObj.art.focusX) { [double]$themeObj.art.focusX } else { 0.5 }
    $fy = if ($themeObj.art -and $null -ne $themeObj.art.focusY) { [double]$themeObj.art.focusY } else { 0.45 }
    $finalName = if ($themeObj.name) { [string]$themeObj.name } else { $finalThemeId }
  }

  $safeThumbKey = $finalThemeId -replace '[^a-zA-Z0-9._-]', '_'
  Save-ThemeThumbJpeg -SourceImagePath $destImagePath -OutputPaths @(
    (Join-Path $thumbDir ($safeThumbKey + '.jpg')),
    (Join-Path $thumbDir ('agy_' + $safeThumbKey + '.jpg'))
  ) -FocusX $fx -FocusY $fy

  if ($Target -eq 'antigravity' -or $Target -eq 'both') {
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $activeAgyFile) | Out-Null
    $agyActiveObj = [pscustomobject]@{
      schemaVersion = 1
      themeId = $finalThemeId
      customImage = $null
      customVideo = $null
    }
    $agyTmp = "$activeAgyFile.tmp-$PID"
    [System.IO.File]::WriteAllText($agyTmp, (($agyActiveObj | ConvertTo-Json -Depth 3) + "`r`n"), [System.Text.UTF8Encoding]::new($false))
    if (Test-Path -LiteralPath $activeAgyFile) { Remove-Item -LiteralPath $activeAgyFile -Force }
    Move-Item -LiteralPath $agyTmp -Destination $activeAgyFile -Force
    Remove-Item -LiteralPath (Join-Path (Split-Path -Parent $activeAgyFile) 'paused') -Force -ErrorAction SilentlyContinue
  }

  if ($Target -eq 'codex' -or $Target -eq 'both') {
    New-Item -ItemType Directory -Force -Path $activeCodexDir | Out-Null
    Get-ChildItem -LiteralPath $activeCodexDir -Force | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Copy-Item -Path (Join-Path $destDir '*') -Destination $activeCodexDir -Recurse -Force
    $actThemeJson = Join-Path $activeCodexDir 'theme.json'
    if (Test-Path -LiteralPath $actThemeJson -PathType Leaf) {
      [System.IO.File]::SetLastWriteTimeUtc($actThemeJson, [DateTime]::UtcNow)
    }
    Remove-Item -LiteralPath (Join-Path $StateRoot 'paused') -Force -ErrorAction SilentlyContinue
  }

  $res = [pscustomobject]@{
    ok = $true
    themeId = $finalThemeId
    sourceThemeId = $baseThemeId
    name = $finalName
    liquidGlass = $isLg
    target = $Target
  }
  Write-Output ($res | ConvertTo-Json -Compress)
} finally {
  if ($stage) {
    Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
  }
}
