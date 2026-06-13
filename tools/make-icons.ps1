# Generate PWA icons (draws the round mascot face).
# NOTE: keep this file ASCII-only — PowerShell 5.1 reads BOM-less files as ANSI
# and multibyte comment characters can swallow line breaks.
# Run: powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    $s = $size / 512.0  # scale relative to 512px base

    # background (cream)
    $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(253, 243, 221))
    $g.FillRectangle($bg, 0, 0, $size, $size)

    $faceColor  = [System.Drawing.Color]::FromArgb(243, 201, 139)
    $darkColor  = [System.Drawing.Color]::FromArgb(90, 74, 58)
    $cheekColor = [System.Drawing.Color]::FromArgb(247, 168, 160)
    $faceBrush  = New-Object System.Drawing.SolidBrush($faceColor)
    $darkBrush  = New-Object System.Drawing.SolidBrush($darkColor)
    $cheekBrush = New-Object System.Drawing.SolidBrush($cheekColor)

    # ears
    $g.FillEllipse($faceBrush, 90 * $s, 60 * $s, 110 * $s, 110 * $s)
    $g.FillEllipse($faceBrush, 312 * $s, 60 * $s, 110 * $s, 110 * $s)

    # face
    $g.FillEllipse($faceBrush, 76 * $s, 100 * $s, 360 * $s, 340 * $s)

    # eyes
    $g.FillEllipse($darkBrush, 170 * $s, 230 * $s, 36 * $s, 48 * $s)
    $g.FillEllipse($darkBrush, 306 * $s, 230 * $s, 36 * $s, 48 * $s)

    # cheeks
    $g.FillEllipse($cheekBrush, 120 * $s, 300 * $s, 56 * $s, 38 * $s)
    $g.FillEllipse($cheekBrush, 336 * $s, 300 * $s, 56 * $s, 38 * $s)

    # smiling mouth (arc)
    $pen = New-Object System.Drawing.Pen($darkColor, [float](14 * $s))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawArc($pen, [float](216 * $s), [float](290 * $s), [float](80 * $s), [float](60 * $s), 20, 140)

    $g.Dispose()
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "created: $path"
}

$iconDir = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $iconDir | Out-Null

New-Icon 512 (Join-Path $iconDir 'icon-512.png')
New-Icon 192 (Join-Path $iconDir 'icon-192.png')
New-Icon 180 (Join-Path $iconDir 'apple-touch-icon.png')
