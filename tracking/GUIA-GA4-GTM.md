# Implementación GA4 vía GTM: randomretreat.com

- **Sitio:** https://randomretreat.com/
- **Contenedor GTM:** `GTM-K3XZD8N3`
- **GA4 (Measurement ID):** `G-JVK9QETX4V`

## 0. Lo que ya está hecho en el sitio (verificado 17/12/2026)

- El sitio **ya carga `GTM-K3XZD8N3`** (se inyecta desde el panel admin del sitio, campo "GTM Container ID" + "Activar carga del contenedor GTM"). No hace falta tocar código.
- El sitio ya envía al `dataLayer` 14 eventos propios con sus parámetros (tabla en la sección 5).
  Cada evento también lleva `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `gclid` y `fbclid` si existen.

Solo queda configurar GTM y GA4.

## 1. Importar la configuración en GTM (recomendado, unos 2 minutos)

1. GTM → contenedor **GTM-K3XZD8N3** → **Administrador** → **Importar contenedor**.
2. Archivo: `gtm-ga4-randomretreat.json` (está en esta misma carpeta).
3. Espacio de trabajo: **Existente** (Default Workspace).
4. Opción: **Combinar** → **Cambiar nombre de etiquetas, activadores y variables en conflicto**. *No* uses "Reemplazar": borraría lo que ya hay en el contenedor.
5. Confirmar.

La importación crea:

| Tipo | Nombre | Detalle |
|---|---|---|
| Variable | `CONST - GA4 Measurement ID` | Constante `G-JVK9QETX4V` |
| Variables | `DLV - <parámetro>` (21) | Variables de capa de datos, v2 |
| Activador | `CE - Random Retreat events` | Evento personalizado, regex con los 14 eventos |
| Etiqueta | `GA4 - Google tag (G-JVK9QETX4V)` | Se activa en **Initialization - All Pages** y envía el `page_view` |
| Etiqueta | `GA4 - Event - Random Retreat events` | Nombre del evento = `{{Event}}`, con todos los parámetros |

> Si la importación falla, sigue la sección 2 (es lo mismo, a mano).

## 2. Alternativa: configurarlo a mano

1. **Variables → Configurar (integradas):** activa `Event`.
2. **Variable nueva → Constante:** `CONST - GA4 Measurement ID` = `G-JVK9QETX4V`.
3. **Variables de capa de datos** (versión 2), una por parámetro:
   `experience, business_unit, source, initial_experience, date, availability_status, party_size, origin_city, package_name, has_date, prefilled_experience, prefilled_date, turn_count, origin_name, destination_name, distance_text, question, cta_name, section, page_path, page_title`
   Nómbralas `DLV - <parámetro>`.
4. **Etiqueta → Etiqueta de Google:** ID de etiqueta `{{CONST - GA4 Measurement ID}}`; activador **Initialization - All Pages**.
5. **Activador → Evento personalizado:** `CE - Random Retreat events`. Marca "Usar coincidencia de expresiones regulares" y pega:
   ```
   ^(virtual_page_view|availability_modal_open|availability_experience_change|availability_date_select|availability_confirm_to_chat|whatsapp_handoff_click|lead_submitted|chat_open|chat_message_sent|chat_package_selected|lead_form_opened|map_route_calculated|faq_toggle|cta_click)$
   ```
6. **Etiqueta → Google Analytics: Evento de GA4:**
   - ID de medición: `{{CONST - GA4 Measurement ID}}`
   - Nombre del evento: `{{Event}}`
   - Parámetros del evento: cada parámetro del paso 3 → `{{DLV - <parámetro>}}`
   - Activador: `CE - Random Retreat events`

Un parámetro que no viene en un evento queda indefinido y GA4 no lo recibe, así que una sola etiqueta sirve para los 14 eventos.

## 3. Probar y publicar

1. GTM → **Vista previa** → `https://randomretreat.com/`.
2. En Tag Assistant revisa:
   - En *Initialization*: se dispara `GA4 - Google tag`.
   - Abre el calendario, elige una fecha, abre el chat y haz clic en WhatsApp. En cada evento (`availability_modal_open`, `availability_date_select`, `whatsapp_handoff_click`…) debe dispararse `GA4 - Event - Random Retreat events`.
3. En GA4 → **Administrar → DebugView**: deberían aparecer los eventos con sus parámetros.
4. Si todo está bien: GTM → **Enviar** → nombre de versión "GA4 G-JVK9QETX4V" → **Publicar**.

## 4. Configuración en GA4

1. **Administrar → Flujos de datos → Web (randomretreat.com) → Medición mejorada:** déjala **activada**, con "Cambios de página basados en eventos del historial del navegador" **activado**. El sitio es una SPA que cambia la URL al abrir el calendario (`/calendario/...`), y así esas vistas se cuentan como `page_view`. Por eso `virtual_page_view` se manda como evento aparte y no como `page_view`: no se duplican.
2. **Eventos clave (conversiones):** Administrar → Eventos clave → Nuevo evento clave:
   - `whatsapp_handoff_click`: la conversión principal.
   - `lead_submitted`
   (también puedes marcarlos con la estrella cuando aparezcan en *Eventos*, entre 24 y 48 h después).
3. **Dimensiones personalizadas** (Administrar → Definiciones personalizadas → Crear, ámbito *Evento*). Sin esto los parámetros no se ven en los informes:
   `experience, business_unit, source, package_name, date, party_size, origin_city, availability_status, cta_name, section, question`
   (opcionales: `initial_experience, prefilled_experience, has_date, origin_name, destination_name`).
   Métrica personalizada opcional: `turn_count` (unidad estándar).
4. **Filtro de tráfico interno** (opcional): Flujo de datos → Configurar etiqueta → Definir tráfico interno (IP de la oficina o de la chacra).
5. **Vincular Google Ads** si van a pautar (Administrar → Vinculaciones de productos).

## 5. Eventos que envía el sitio

| Evento | Cuándo | Parámetros |
|---|---|---|
| `virtual_page_view` | Abrir o cambiar la URL del calendario | page_path, page_location, page_title, experience, business_unit |
| `availability_modal_open` | Abrir el calendario | source, initial_experience, business_unit |
| `availability_experience_change` | Cambiar de experiencia | experience, business_unit |
| `availability_date_select` | Elegir una fecha | experience, business_unit, date, availability_status |
| `availability_confirm_to_chat` | Pasar del calendario al chat | experience, business_unit, date, party_size, origin_city, availability_status |
| **`whatsapp_handoff_click`** | **Conversión principal: clic a WhatsApp** | source, package_name, business_unit, date, party_size, origin_city, availability_status |
| **`lead_submitted`** | Lead guardado | source, package_name, business_unit, has_date, origin_city |
| `chat_open` | Abrir el chat | source, prefilled_experience, prefilled_date |
| `chat_message_sent` | Mensaje en el chat | turn_count, source |
| `chat_package_selected` | Elegir un paquete en el chat | package_name, business_unit |
| `lead_form_opened` | Abrir el formulario de WhatsApp | package_name, business_unit |
| `map_route_calculated` | Calcular una ruta en el mapa | origin_name, destination_name, distance_text |
| `faq_toggle` | Abrir una FAQ | question |
| `cta_click` | CTAs del hero, la navbar o las tarjetas | cta_name, section |

Valores de `business_unit`: `Random_Retreat`, `Analog_Wines`, `Padel`, `Random_Kitchen`.

## 6. Notas

- Las UTM y el gclid se atribuyen solos en GA4 a partir de la URL de entrada, así que no hace falta mandarlos como parámetros.
- Si más adelante se agrega el Pixel de Meta en el mismo GTM, se puede reutilizar el mismo activador `CE - Random Retreat events`.
