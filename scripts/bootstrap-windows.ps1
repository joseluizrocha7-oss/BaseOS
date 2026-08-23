[CmdletBinding()]
param(
  [switch]$CheckOnly,
  [switch]$Json
)

$ErrorActionPreference = 'Stop'
$workspaceRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $workspaceRoot

function Get-BaseOSToolStatus {
  param([Parameter(Mandatory = $true)][string]$Name)

  $command = Get-Command $Name -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($null -eq $command) {
    return [ordered]@{ available = $false; version = $null; command = $null }
  }

  try {
    $version = (& $command.Source --version 2>&1 | Select-Object -First 1).ToString().Trim()
  } catch {
    return [ordered]@{ available = $false; version = $null; command = $command.Source }
  }

  return [ordered]@{ available = $true; version = $version; command = $command.Source }
}

$status = [ordered]@{
  mode = $(if ($CheckOnly) { 'check-only' } else { 'interactive' })
  node = Get-BaseOSToolStatus -Name 'node'
  npm = Get-BaseOSToolStatus -Name 'npm.cmd'
  git = Get-BaseOSToolStatus -Name 'git'
}

if ($Json) {
  $status | ConvertTo-Json -Depth 4 -Compress
} else {
  Write-Host ''
  Write-Host '======================================================'
  Write-Host 'BaseOS - preparação do computador'
  Write-Host '======================================================'
  Write-Host ''
  foreach ($name in @('node', 'npm', 'git')) {
    $tool = $status[$name]
    if ($tool.available) {
      Write-Host ('OK      {0,-5} {1}' -f $name, $tool.version) -ForegroundColor Green
    } else {
      Write-Host ('FALTA   {0}' -f $name) -ForegroundColor Yellow
    }
  }
}

if ($CheckOnly) {
  exit 0
}

$missing = @('node', 'npm', 'git') | Where-Object { -not $status[$_].available }
if ($missing.Count -gt 0) {
  Write-Host ''
  Write-Host 'O BaseOS ainda não vai iniciar. Primeiro instale o que falta.' -ForegroundColor Yellow
  if ($missing -contains 'node' -or $missing -contains 'npm') {
    Write-Host 'Node.js LTS + npm: https://nodejs.org/en/download'
  }
  if ($missing -contains 'git') {
    Write-Host 'Git: https://git-scm.com/downloads'
  }
  Write-Host ''
  Write-Host 'Nada será instalado ou alterado sem a sua autorização.'
  $open = Read-Host 'Deseja abrir agora as páginas oficiais de download? [s/N]'
  if ($open -match '^[sS]') {
    if ($missing -contains 'node' -or $missing -contains 'npm') {
      Start-Process 'https://nodejs.org/en/download'
    }
    if ($missing -contains 'git') {
      Start-Process 'https://git-scm.com/downloads'
    }
  }
  Write-Host 'Depois da instalação, execute INICIAR-BASEOS.cmd novamente.'
  exit 1
}

Write-Host ''
Write-Host 'Ambiente pronto. Iniciando a configuração do cliente...' -ForegroundColor Green
Write-Host ''
& $status.npm.command run 'init:cliente'
exit $LASTEXITCODE

