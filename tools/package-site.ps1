# Create a local archive only. No upload or network operations.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$source = Split-Path -Parent $PSScriptRoot
$release = Join-Path $source 'dist'
[void][IO.Directory]::CreateDirectory($release)
$output = Join-Path $release 'sakura-travel.zip'
$temp = Join-Path $release ([guid]::NewGuid().ToString() + '.zip')

$files = @(
    Get-ChildItem -LiteralPath $source -File -Filter '*.html'
    foreach ($name in '.htaccess','robots.txt','sitemap.xml','site.webmanifest','favicon.svg','favicon.ico','apple-touch-icon.png') {
        Get-Item -LiteralPath (Join-Path $source $name) -Force
    }
    foreach ($folder in 'ja','tours','destinations','blog','data','assets') {
        Get-ChildItem -LiteralPath (Join-Path $source $folder) -Recurse -File -Force |
            Where-Object {
                $_.Extension -in '.html','.css','.js','.map','.json','.geojson','.woff2','.avif','.webp','.png','.svg','.jpg','.jpeg' -or
                $_.Name -in '.htaccess','LICENSE','OFL.txt'
            }
    }
)
$zip = [IO.Compression.ZipFile]::Open($temp, [IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in $files) {
        $name = $file.FullName.Substring($source.Length + 1).Replace('\','/')
        if ($name -match '(^|/)\.(?!htaccess$)') { throw "Unexpected hidden file $name" }
        if ($file.Extension -in '.json','.geojson','.webmanifest') {
            [void](ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($file.FullName)))
        }
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $name)
    }
} finally {
    $zip.Dispose()
}
$check = [IO.Compression.ZipFile]::OpenRead($temp)
try {
    foreach ($required in '.htaccess','ja/.htaccess','index.html','ja/index.html','data/settings.json','assets/css/site.css') {
        if (!$check.GetEntry($required)) { throw "Missing $required" }
    }
} finally {
    $check.Dispose()
}
Move-Item -LiteralPath $temp -Destination $output -Force
Write-Output "Prepared $output with $($files.Count) files. Check launch settings before uploading."
