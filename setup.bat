@echo off
chcp 65001 >nul
echo ==========================================
echo   מערכת ניהול תיקים - התקנה אוטומטית
echo ==========================================
echo.

echo [1/4] מתקין חבילות...
call npm install
if errorlevel 1 ( echo שגיאה בהתקנה & pause & exit /b 1 )

echo [2/4] מכין מסד נתונים...
call npx prisma migrate deploy
if errorlevel 1 (
  call npx prisma migrate dev --name init
)

echo [3/4] בונה את האתר...
call npm run build
if errorlevel 1 ( echo שגיאה בבנייה & pause & exit /b 1 )

echo [4/4] מפעיל שרת...
echo.
echo ==========================================
echo   האתר פועל! פתח:  http://localhost:3000
echo.
echo   כניסה כמנהל:
echo   אימייל:  manager@law.co.il
echo   סיסמה:  manager123
echo ==========================================
echo.
call npm start
pause
