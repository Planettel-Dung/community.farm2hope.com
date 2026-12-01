$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$environmentFile = Join-Path $projectRoot ".env.local-https"
$certificateDirectory = Join-Path $env:LOCALAPPDATA "Farm2Hope\local-https"
$certificatePath = Join-Path $certificateDirectory "localhost.pfx"
$publicCertificatePath = Join-Path $certificateDirectory "localhost.cer"
$passwordBytes = New-Object byte[] 32
$random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$random.GetBytes($passwordBytes)
$certificatePassword = [BitConverter]::ToString($passwordBytes).Replace("-", "").ToLowerInvariant()
$random.Dispose()

New-Item -ItemType Directory -Path $certificateDirectory -Force | Out-Null
$certificate = Get-ChildItem Cert:\CurrentUser\My |
    Where-Object {
        $_.FriendlyName -eq "Farm2Hope local HTTPS" -and
        $_.HasPrivateKey -and
        $_.NotAfter -gt (Get-Date)
    } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

if (-not $certificate) {
    $certificate = New-SelfSignedCertificate `
        -DnsName "localhost" `
        -CertStoreLocation "Cert:\CurrentUser\My" `
        -FriendlyName "Farm2Hope local HTTPS" `
        -KeyAlgorithm RSA `
        -KeyLength 2048 `
        -KeyExportPolicy Exportable `
        -NotAfter (Get-Date).AddYears(2) `
        -Type SSLServerAuthentication
}

Export-Certificate -Cert $certificate -FilePath $publicCertificatePath -Force | Out-Null
if (-not (Get-ChildItem Cert:\CurrentUser\Root | Where-Object Thumbprint -eq $certificate.Thumbprint)) {
    Import-Certificate -FilePath $publicCertificatePath -CertStoreLocation "Cert:\CurrentUser\Root" | Out-Null
}
Export-PfxCertificate `
    -Cert $certificate `
    -FilePath $certificatePath `
    -Password (ConvertTo-SecureString $certificatePassword -AsPlainText -Force) `
    -Force | Out-Null

$lines = if (Test-Path $environmentFile) {
    Get-Content $environmentFile
} else {
    @()
}
$lines = @($lines | Where-Object { $_ -notmatch '^\s*LOCAL_HTTPS_PFX_(PATH|PASSWORD)\s*=' })
$lines += "LOCAL_HTTPS_PFX_PATH=`"$certificatePath`""
$lines += "LOCAL_HTTPS_PFX_PASSWORD=`"$certificatePassword`""
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines($environmentFile, [string[]]$lines, $utf8)

Write-Output "Trusted localhost certificate installed for the current Windows user."
Write-Output "Certificate files are stored under $certificateDirectory."
Write-Output "Start Next.js with 'pnpm start', then run 'pnpm start:local-https' in another terminal."
