#!/bin/bash
echo "=========================================="
echo "  מערכת ניהול תיקים - התקנה אוטומטית"
echo "=========================================="

echo ""
echo "[1/4] מתקין חבילות..."
npm install || { echo "שגיאה בהתקנה"; exit 1; }

echo "[2/4] מכין מסד נתונים..."
npx prisma migrate deploy 2>/dev/null || npx prisma migrate dev --name init

echo "[3/4] בונה את האתר..."
npm run build || { echo "שגיאה בבנייה"; exit 1; }

echo "[4/4] מפעיל שרת..."
echo ""
echo "=========================================="
echo "  האתר פועל! פתח: http://localhost:3000"
echo ""
echo "  כניסה כמנהל:"
echo "  אימייל: manager@law.co.il"
echo "  סיסמה: manager123"
echo "=========================================="
echo ""
npm start
