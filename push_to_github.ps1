# Push Golden & Death Cross Scanner to https://github.com/khang-tran15/ss.git
# Run from repo root in PowerShell (or Git Bash: use the commands in README instead).

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git not found in PATH. Install Git or run these commands in Git Bash:" -ForegroundColor Yellow
    Write-Host @"
  git init
  git add .
  git commit -m "Initial commit: Golden & Death Cross Stock Scanner"
  git branch -M main
  git remote add origin https://github.com/khang-tran15/ss.git
  git push -u origin main
"@
    exit 1
}

if (-not (Test-Path .git)) {
    git init
    git branch -M main
}
git add .
git status
$count = (git status --short | Measure-Object -Line).Lines
if ($count -eq 0) {
    Write-Host "Nothing to commit (working tree clean)."
    exit 0
}
git commit -m "Initial commit: Golden & Death Cross Stock Scanner"
if (-not (git remote get-url origin 2>$null)) {
    git remote add origin https://github.com/khang-tran15/ss.git
}
git push -u origin main
Write-Host "Done. Repo: https://github.com/khang-tran15/ss" -ForegroundColor Green
