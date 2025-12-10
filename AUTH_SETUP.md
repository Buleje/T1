# Login con Google - Pasos rápidos

## 1) Consola de Google Cloud

1. Crea o usa un proyecto en https://console.cloud.google.com/
2. Habilita la API **Google Identity / OAuth consent screen**.
3. Configura la pantalla de consentimiento: tipo External, añade dominio/app name, correo de soporte y al menos un email de prueba en modo testing.
4. Crea credenciales **OAuth Client ID** tipo "Web application".
5. Añade **Authorized JavaScript origins**:
   - Desarrollo: `http://localhost:4000`
6. Añade **Authorized redirect URIs**:
   - Desarrollo: `http://localhost:4000/auth/google/callback`
7. Guarda el `Client ID` y `Client Secret`.

## 2) Variables de entorno

Copia `.env.example` a `.env` y rellena:

```
PORT=4000
SESSION_SECRET=pon_aqui_un_secreto_largo
GOOGLE_CLIENT_ID=tu_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu_client_secret
GOOGLE_CALLBACK_URL=http://localhost:4000/auth/google/callback
```

En producción, usa valores reales (ej. dominio HTTPS) y un `SESSION_SECRET` robusto.

## 3) Instalar y correr en dev

```
npm install
npm run dev
```

Abre `http://localhost:4000` y haz clic en **Continuar con Google**.

## 4) Flujo resumido

- Frontend abre `/auth/google`.
- Google devuelve a `/auth/google/callback` con el código.
- El backend crea/actualiza el usuario (en memoria) y guarda la sesión.
- Frontend consulta `/api/me` y muestra nombre/foto; `Cerrar sesión` hace POST a `/auth/logout`.

## 5) Producción

- Usa `https://tu-dominio` en origins y callback.
- Activa HTTPS y `cookie.secure = true` detrás de proxy.
- Sustituye el almacén en memoria por DB real.
