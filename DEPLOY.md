# Despliegue en servidor (Node + Express)

## Variables de entorno

Copia `.env.example` a `.env` y rellena:

- `PORT` (por ej. 4000)
- `SESSION_SECRET` (cadena larga y secreta)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- En producción exporta `NODE_ENV=production` para que la cookie sea `secure` y se active `trust proxy`.

## Google Cloud (producción)

- Origins: `https://tu-dominio.com`
- Redirect: `https://tu-dominio.com/auth/google/callback`
- Usa las mismas claves en `.env` del servidor.

## Pasos de despliegue (ej. VPS + nginx)

1. Subir el código al servidor.
2. Instalar dependencias: `npm install`.
3. Crear `.env` con valores de producción.
4. Arrancar la app (opción simple): `NODE_ENV=production PORT=4000 node server/server.js`
5. Recomendado: usar PM2 para mantener vivo el proceso:
   ```
   npm install -g pm2
   NODE_ENV=production PORT=4000 pm2 start server/server.js --name app-turismo
   pm2 save
   ```
6. Configurar nginx como reverse proxy apuntando a `http://127.0.0.1:4000` y servir HTTPS.
   - Asegúrate de pasar cabeceras `X-Forwarded-Proto` para que `secure` funcione.
7. Reiniciar nginx y probar `https://tu-dominio.com`.

## Comandos útiles

- Desarrollo: `npm run dev`
- Producción (sin PM2): `NODE_ENV=production PORT=4000 node server/server.js`
- Logs en PM2: `pm2 logs app-turismo`
- Reinicio en PM2: `pm2 restart app-turismo`

## Notas

- El almacenamiento de usuarios es en memoria: sustituir por DB real para persistir cuentas.
- Si frontend y backend van en el mismo dominio, `sameSite=lax` funciona; con subdominios cruzados podrías necesitar `sameSite=none` + `secure`.
