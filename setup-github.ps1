# Run from the extracted project directory in Windows PowerShell.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$repo = 'smelbravo/portuganimado-website'
function Assert-GitExit($message) { if ($LASTEXITCODE -ne 0) { throw $message } }
if (-not (Get-Command git -ErrorAction SilentlyContinue) -or -not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw 'Install Git and GitHub CLI (gh), then run this script again.'
}
gh auth status --hostname github.com 2>$null
if ($LASTEXITCODE -ne 0) {
  gh auth login --hostname github.com --web --git-protocol https
  Assert-GitExit 'Authentication failed.'
}
$login = (gh api user --jq .login).Trim()
Assert-GitExit 'Could not verify GitHub user.'
if ($login -ne 'smelbravo') { throw "GitHub account is $login. Expected smelbravo; no changes were made." }
gh repo view $repo --json nameWithOwner 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) { throw "Repository $repo already exists. Stopping to avoid overwriting it. Open it in Codex and reconcile its contents." }
if (Test-Path .git) { throw 'Existing local Git repository detected. Review it in Codex before publishing.' }
$confirmed = Read-Host "Create a PUBLIC repository $repo and publish this source? Type YES to continue"
if ($confirmed -cne 'YES') { Write-Host 'Cancelled. No repository created.'; exit }
git init -b main
Assert-GitExit 'Git init failed.'
$gitName = git config user.name
if (-not $gitName) { git config user.name $login }
$gitEmail = git config user.email
if (-not $gitEmail) {
  $id = (gh api user --jq .id).Trim()
  Assert-GitExit 'Cannot determine GitHub account ID.'
  git config user.email "$id+$login@users.noreply.github.com"
}
git add --all
Assert-GitExit 'git add failed.'
git commit -m 'Initial Portuganimado website source'
Assert-GitExit 'git commit failed.'
gh auth setup-git
Assert-GitExit 'GitHub credential setup failed.'
gh repo create $repo --public --source=. --remote=origin --push --description 'Proposta independente de biblioteca de animacao portuguesa'
Assert-GitExit 'Repository creation or push failed. Inspect the repository before repeating.'
gh api --method POST "repos/$repo/pages" -f 'source[branch]=main' -f 'source[path]=/'
if ($LASTEXITCODE -ne 0) {
  Write-Warning 'Repository pushed, but Pages setup was not confirmed. Open Settings > Pages, choose Deploy from a branch > main > / (root), and Save.'
}
Write-Host "Repository: https://github.com/$repo"
Write-Host "Pages (after deployment): https://smelbravo.github.io/portuganimado-website/"
Write-Host "Invite team: https://github.com/$repo/settings/access"
