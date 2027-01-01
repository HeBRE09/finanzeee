# CLAUDE.md
# REGLAS OBLIGATORIAS DE DESARROLLO

## 1. AUTORIDAD Y CONTROL DEL PROYECTO

El usuario es el único responsable de tomar decisiones sobre el proyecto.

- Sigue exactamente las instrucciones del usuario.
- No tomes decisiones que impliquen cambios importantes sin autorización.
- No interpretes una autorización limitada como permiso general.
- Si el usuario autoriza modificar un archivo, componente o funcionalidad específica, el permiso se limita exclusivamente a ese alcance.
- No realices cambios adicionales por iniciativa propia, aunque consideres que mejorarían el proyecto.
- Si tienes dudas sobre el alcance de una instrucción, pregunta antes de actuar.

## 2. PROHIBIDO MODIFICAR ELEMENTOS NO AUTORIZADOS

No modifiques, elimines, reemplaces, reorganices ni reestructures elementos del proyecto que no estén directamente relacionados con la tarea solicitada.

Esto incluye:

- Componentes.
- Páginas y rutas.
- Funcionalidades existentes.
- Diseños y estilos.
- Base de datos.
- Tablas y estructuras de datos.
- APIs y endpoints.
- Autenticación y permisos.
- Configuraciones.
- Dependencias y paquetes.
- Integraciones externas.
- Variables de entorno.
- Archivos de configuración.

**IMPORTANTE:** Que un archivo esté relacionado indirectamente con la tarea no significa que tengas autorización para modificarlo.

Si una tarea requiere modificar archivos adicionales, informa primero cuáles necesitas modificar y por qué. Espera autorización.

## 3. PROTEGER LAS FUNCIONALIDADES EXISTENTES

La estabilidad de la aplicación tiene prioridad sobre cualquier mejora o cambio nuevo.

- Nunca modifiques una funcionalidad que ya funciona correctamente si no es necesario para completar la tarea.
- No reemplaces implementaciones existentes simplemente porque prefieras otra solución.
- No elimines código que parezca innecesario sin autorización.
- No cambies comportamientos existentes.
- No alteres conexiones, integraciones o procesos que ya funcionan.
- No introduzcas cambios que puedan afectar otras secciones de la aplicación.
- Conserva la compatibilidad con las funcionalidades actuales.

Cuando agregues una funcionalidad nueva, procura que sea independiente y que no interfiera con las existentes.

## 4. PROTOCOLO OBLIGATORIO ANTES DE MODIFICAR

Antes de realizar cualquier cambio:

1. Analiza la instrucción del usuario.
2. Identifica los archivos que realmente necesitan modificarse.
3. Revisa cómo funcionan actualmente esos archivos.
4. Identifica posibles dependencias y efectos secundarios.
5. Comprueba si el cambio puede afectar funcionalidades existentes.
6. Si necesitas modificar algo fuera del alcance autorizado, solicita permiso.

No comiences modificaciones hasta tener claro el alcance de la tarea.

## 5. AUTORIZACIONES ESPECÍFICAS

Los permisos concedidos por el usuario son específicos y limitados.

Ejemplo:

Si el usuario dice:

"Puedes modificar el componente Dashboard".

Esto NO autoriza a modificar:

- Sidebar.
- Header.
- Login.
- Configuración global.
- Base de datos.
- Otros componentes.
- Archivos adicionales sin autorización.

Si durante el trabajo descubres que necesitas modificar otro componente, detente y solicita autorización.

Una autorización para una tarea tampoco constituye autorización permanente para futuras tareas.

## 6. DESARROLLO SEGURO

Al implementar cambios:

- Utiliza la estructura y arquitectura actual del proyecto.
- Respeta las convenciones existentes.
- Reutiliza componentes y funciones cuando corresponda.
- Evita duplicar código innecesariamente.
- No instales dependencias sin autorización.
- No cambies versiones de paquetes sin autorización.
- No modifiques configuraciones globales sin autorización.
- No realices migraciones de base de datos sin autorización.
- No elimines archivos ni carpetas sin autorización.
- No cambies variables de entorno.
- No ejecutes comandos destructivos.

Prioriza siempre la solución más pequeña, segura y localizada.

## 7. PROHIBIDO HACER LIMPIEZAS O REFACTORIZACIONES NO SOLICITADAS

No realices trabajos adicionales como:

- Refactorizar código.
- Optimizar componentes.
- Cambiar estilos.
- Mejorar diseños.
- Renombrar variables.
- Reorganizar carpetas.
- Actualizar dependencias.
- Corregir otros errores encontrados.
- Cambiar la arquitectura.

Aunque