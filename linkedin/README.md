# Publicar en LinkedIn con la API (gratis)

Con esto publicas los posts de [`posts-linkedin.md`](posts-linkedin.md) en tu perfil con un solo comando.
Usa la API oficial de LinkedIn: es gratis y no pone en riesgo tu cuenta.

> La API gratuita **solo permite publicar en tu propio perfil**. Buscar personas, ver perfiles ajenos o mandar mensajes no está incluido: eso lo hacen a mano o con herramientas pagas como Sales Navigator.

---

## Paso 1 · Crear la app (una sola vez, unos 10 minutos)

1. Entra en **https://www.linkedin.com/developers/apps** con tu cuenta y pulsa **Create app**.
2. Completa:
   - **App name:** por ejemplo `Publicador Romina`.
   - **LinkedIn Page:** LinkedIn pide asociar la app a una página de empresa. Si no tienes una, créala gratis desde *Para negocios → Crear una página de empresa* (por ejemplo, con el nombre de tu marca o *Clientes en Piloto Automático*).
   - **App logo:** cualquier imagen cuadrada.
   - Acepta los términos y pulsa **Create app**.
3. Si te lo pide, **verifica la app** desde la pestaña *Settings → Verify*. LinkedIn genera un enlace y, como eres la administradora de la página, lo apruebas tú misma.
4. En la pestaña **Products**, pulsa **Request access** en estos dos productos. Se aprueban al instante:
   - **Share on LinkedIn**
   - **Sign In with LinkedIn using OpenID Connect**

## Paso 2 · Generar el token (cada 60 días)

1. Abre **https://www.linkedin.com/developers/tools/oauth/token-generator**.
2. Elige tu app y marca estos permisos: `openid`, `profile` y `w_member_social`.
3. Pulsa **Request access token**, inicia sesión y acepta.
4. Copia el **Access token**. Es una contraseña: **no lo compartas ni lo pegues en chats ni en el repositorio**.

El token dura **60 días**. Cuando venza, el script te avisa y repites este paso.

## Paso 3 · Publicar

En tu computadora, con Node.js 18 o superior instalado, desde la carpeta del repositorio:

```bash
export LINKEDIN_TOKEN="pega_aquí_tu_token"
```

```bash
node linkedin/publicar.js --yo
```

Si ves `✅ Conectada a LinkedIn como: ...`, todo funciona. Después:

| Comando | Qué hace |
|---|---|
| `node linkedin/publicar.js --lista` | Lista los posts disponibles |
| `node linkedin/publicar.js --post 1 --prueba` | Muestra el post 1 sin publicarlo |
| `node linkedin/publicar.js --post 1` | Publica el post 1 |
| `node linkedin/publicar.js --texto "Hola, LinkedIn"` | Publica un texto suelto |

> Desde esta sesión de Claude también puedo publicar por ti. Guarda el token en el formulario seguro que te muestro y no hace falta pegarlo en ningún sitio.

## Si algo falla

| Error | Solución |
|---|---|
| `401` | El token venció o está mal copiado. Genera uno nuevo (Paso 2). |
| `403` | Falta el permiso `w_member_social`: revisa que *Share on LinkedIn* esté aprobado y vuelve a generar el token marcándolo. |
| `426` | Versión de API no aceptada. Ejecuta con `LINKEDIN_VERSION=AAAAMM`, usando un mes reciente. |
