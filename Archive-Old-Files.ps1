param([switch]$Apply)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $PSScriptRoot).Path
if (!(Test-Path -LiteralPath (Join-Path $root 'src\TeachingTools.tsx')) -or !(Test-Path -LiteralPath (Join-Path $root 'src\SmartResourcePanel.tsx'))) { throw 'Copy the v2.9.3 package into the existing frontend folder first.' }
$archive = Join-Path (Split-Path -Parent $root) ('GMTO-LiveBoard-History-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$old = @(
  'backend',
  'backend-overlay',
  'backend-v291',
  'backup-step2d',
  'canvas-v291',
  'controls-v288',
  'controls-v289',
  'dock-v284',
  'dock-v285',
  'frontend',
  'frontend-overlay',
  'library-v292',
  'navigation-v282',
  'object-v287',
  'previews',
  'reference-archives',
  'realtime',
  'toolbar-v286',
  'upgrade',
  'tests',
  'OnlineApp-v2.7.1.tsx',
  'OnlineApp-v2.7.bak',
  'board-shell-v290.css',
  'manifest-v291.json',
  'manifest.json',
  'layout-preview.png',
  'library-mobile-preview.png',
  'library-preview.png',
  'package-lock.json.bak',
  'package-lock.json.secure.bak',
  'package.json.bak',
  'package.json.secure.bak',
  'rollback-v27-20261202-235458-997',
  'rollback-v28-20261203-003900-234',
  'rollback-v281-20261203-023048-188',
  'rollback-v282-20261203-043335-356',
  'rollback-v284-20261203-044716-185',
  'rollback-v285-20261203-045914-799',
  'rollback-v286-20261203-051408-526',
  'rollback-v287-20261203-053607-945',
  'rollback-v288-20261203-055114-662',
  'rollback-v289-20261203-060033-621',
  'rollback-v290-20261203-062225-884',
  'rollback-v291-20261203-064254-219',
  'rollback-v292-20261203-073036-589',
  'Apply-Frontend.ps1',
  'Apply-v28.ps1',
  'Apply-v281.ps1',
  'Apply-v282.ps1',
  'Apply-v284.ps1',
  'Apply-v285.ps1',
  'Apply-v286.ps1',
  'Apply-v287-Fixed.ps1',
  'Apply-v287.ps1',
  'Apply-v288.ps1',
  'Apply-v289.ps1',
  'Apply-v290.ps1',
  'Apply-v291.ps1',
  'Apply-v292.ps1'
)
$inactive = @{
  'src\assessment.ts'='310185D8427A92301F067F8BF2A6B0845CABE1E1F7E43353E1714D0AD324ED4C'
  'src\selection.ts'='BB29382E2E4378E7F5595AB2B978ED7F3891E2BBF46E7F54B88EF4EF891FB98F'
  'src\panel.css'='40D3F54AF47FD79A95432C53E2D7307BC8A63DD17E15D49FC74E8382415B13AF'
}
foreach ($rel in $inactive.Keys) {
  $f = Join-Path $root $rel
  if (Test-Path -LiteralPath $f -PathType Leaf) {
    if ((Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -eq $inactive[$rel]) { $old += $rel }
    else { Write-Warning "Local file differs, keeping it: $rel" }
  }
}
$items = @($old | Where-Object { Test-Path -LiteralPath (Join-Path $root $_) })
Write-Host "Archive destination: $archive"
$items | ForEach-Object { Write-Host "Would archive: $_" }
if (!$Apply) { Write-Host 'Preview only. No files moved.'; return }
if (!$items.Count) { Write-Host 'Nothing to archive.'; return }
if ((Read-Host 'Confirm Vite stopped and successful v2.9.3 build. Type YES to move historical files') -cne 'YES') { Write-Host 'Cancelled.'; return }
New-Item -ItemType Directory -Path $archive | Out-Null
foreach ($rel in $items) {
  $from = Join-Path $root $rel
  $to = Join-Path $archive $rel
  $item = Get-Item -LiteralPath $from -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { Write-Warning "Skipping link: $rel"; continue }
  New-Item -ItemType Directory -Path (Split-Path -Parent $to) -Force | Out-Null
  Move-Item -LiteralPath $from -Destination $to
}
Write-Host "Historical files moved, not deleted: $archive" -ForegroundColor Green
Write-Host 'Active source, public assets, node_modules, dist, and separate PHP/realtime folders were not touched.'
