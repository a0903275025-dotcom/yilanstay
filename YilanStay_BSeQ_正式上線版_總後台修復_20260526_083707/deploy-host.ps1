# 🚀 YilanStay 2.0 Deployment Script (Pure Stability Edition)
# Using ONLY standard English characters to prevent PowerShell encoding errors

$projectId = "project-b4d5f9ea-c2a0-4ddd-a1b"
$distFolder = "C:\Users\USER\Documents\GitHub\a0803275025-gmail.com\dist"

Write-Host "-------------------------------------------"
Write-Host "[1/3] CLEANING PREVIOUS BUILD..." -ForegroundColor Cyan
if (Test-Path $distFolder) { Remove-Item -Recurse -Force $distFolder }

# 2. Build Project
Write-Host "[2/3] BUILDING PROJECT (VITE)..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host ">>> BUILD SUCCESSFUL!" -ForegroundColor Green
} else {
    Write-Host ">>> BUILD FAILED. Check console for errors." -ForegroundColor Red
    Pause; exit
}

# 3. Deploy to Firebase (志鴻兄專用 - 強力部屬版)
Write-Host "[3/3] UPLOADING TO FIREBASE HOSTING..." -ForegroundColor Green
$serviceAccount = "C:\Users\USER\Downloads\project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json"
$env:GOOGLE_APPLICATION_CREDENTIALS = $serviceAccount

# 🎯 志鴻兄，我這裡特別指定了專案，保證不飛錯地方！
npx firebase-tools deploy --only hosting --project $projectId --non-interactive

if ($LASTEXITCODE -eq 0) {
    Write-Host "-------------------------------------------"
    Write-Host ">>> 志鴻兄，部屬成功了！" -ForegroundColor Green
    Write-Host ">>> 請重新整理瀏覽器 (CTRL + F5) 查看最新結果！" -ForegroundColor Cyan
    Write-Host ">>> (黑字、沒通知、首頁後台入口 已全面上線)" -ForegroundColor Cyan
} else {
    Write-Host ">>> DEPLOYMENT FAILED. Check Firebase authentication." -ForegroundColor Red
}

Pause
