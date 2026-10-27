# Cuentas Claras — Backend API 🚀

API REST para la aplicación de división de gastos del hogar **Cuentas Claras**. Construida con Node.js, Express, TypeScript, Prisma ORM y PostgreSQL.

---

## 🤖 Guía de Interacción con OpenCode (Modo Tutorial)

Este proyecto está configurado para desarrollarse con la asistencia de **OpenCode**, actuando en **Modo Tutorial**.

### 📜 Reglas de Trabajo para la IA (OpenCode Prompt Rules)

1. **Modo Tutorial:**
   - OpenCode actúa como un **video tutorial interactivo**: explica qué hay que hacer, cómo se hace, por qué se hace de esa manera y sugiere el código a escribir.
   - Explica la teoría/diseño de cada paso antes de pedir que se implemente.

2. **El código lo escribe el desarrollador:**
   - OpenCode **NO debe escribir archivos ni código por su cuenta**. Solo sugiere qué código escribir, cómo y por qué.
   - El desarrollador debe escribir el código, no dejar que la IA lo escriba todo. OpenCode solo escribe código si el desarrollador lo pide **explícitamente**.

3. **Guía paso a paso:**
   - El desarrollo avanza de forma incremental, un paso a la vez.
   - En cada paso: explicar el concepto → sugerir el código → esperar a que el desarrollador lo escriba → revisarlo y dar el siguiente paso.

4. **Enseñanza de conceptos (Clean Architecture y SOLID):**
   - Al introducir un concepto de **Clean Architecture** o **SOLID** (por ejemplo: puertos y adaptadores, Dependency Inversion, Single Responsibility, separación de capas), explicar la teoría del concepto y su justificación en el contexto del proyecto antes de sugerir el código.
   - Vincular cada decisión de diseño con el principio que la respalda (qué problema resuelve, qué trade-off implica).

5. **Técnica "try and verify" (practicar y verificar):**
   - Para conceptos nuevos o para afianzar el aprendizaje, considerar usar la técnica **"try and verify"**: proponer que el desarrollador intente implementar por su cuenta (con orientación de alto nivel, sin dar el código completo) y luego verificar/depurar el resultado juntos.
   - Aplicarla cuando el concepto es clave para el proyecto (ej.: un caso de uso, un adaptador, un middleware) y el desarrollador ya tiene los cimientos para intentarlo.

6. **Bitácora de aprendizaje (`/training.md`):**
   - Todas las explicaciones, lecciones y conceptos enseñados deben quedar registrados en `/training.md` (raíz del proyecto) para que el desarrollador pueda consultarlos después.
   - Al final de cada paso donde se haya enseñado un concepto, agregar una entrada en `training.md` con: fecha, concepto, explicación resumida y referencia al archivo/decisión del proyecto donde se aplica.

7. **Validación de Calidad y Arquitectura:**
   - En cada revisión de código, OpenCode verificará:
     - Cumplimiento estricto del **Contrato de API** (`API.md`).
     - Correcta separación de capas de **Clean Architecture**.
     - Ausencia de tipo `any` en TypeScript.
     - Manejo de errores bajo el sobre JSON estandarizado.

---

## 🛠️ Stack Tecnológico

- **Runtime:** Node.js (v18+)
- **Lenguaje:** TypeScript
- **Framework Web:** Express.js
- **ORM:** Prisma
- **Base de Datos:** PostgreSQL (ejecutada vía Docker)
- **Validación de Esquemas:** Zod
- **Autenticación:** JWT (Access Token + Refresh Token) y `bcrypt`
- **Testing Unitario:** Vitest / Jest

---

## 📐 Arquitectura del Proyecto (Clean Architecture)

El proyecto sigue una estructura en 4 capas concéntricas donde las dependencias apuntas únicamente hacia adentro (`domain`):

```text
src/
├─ domain/                # CAPA 1: Reglas de negocio puras, entidades e interfaces
│  ├─ entities/           # User, Household, Expense
│  └─ services/           # split.service.ts, balance.service.ts
├─ application/           # CAPA 2: Casos de uso (Orquestadores)
│  └─ use-cases/          # create-expense, get-balance, login...
├─ infrastructure/        # CAPA 3: Implementaciones externas
│  ├─ db/                 # Repositorios Prisma
│  └─ auth/               # Implementación JWT y bcrypt
├─ interface/             # CAPA 4: Controladores HTTP y Express
│  ├─ routes/             # Definición de endpoints Express
│  ├─ controllers/        # Adaptadores HTTP <-> Casos de uso
│  ├─ middlewares/        # Auth, Error Handling, CORS
│  └─ validators/         # Esquemas Zod por request
├─ app.ts                 # Configuración de Express
└─ server.ts              # Arranque del servidor
```

---

## 📋 Contrato de API (Reglas Generales)

- **Base URL Dev:** `http://localhost:3000/v1`
- **Formato:** `Content-Type: application/json`
- **Autenticación:** Header `Authorization: Bearer <accessToken>`
- **Dinero:** Representado como números enteros (`int`) en pesos COP (sin decimales).
- **Fechas:** Formato ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`).
- **IDs:** UUID v4 (string).

### Sobre Estándar de Error JSON
Cualquier error devuelto por la API debe mantener este formato:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "El monto debe ser mayor a 0",
    "details": { "field": "amount" }
  }
}
```

---

## 🗺️ Roadmap de Implementación (Paso a Paso con OpenCode)

- [x] **Fase 1: Setup y Base de Datos**
  - Configuración de TypeScript, ESLint, `tsconfig.json`.
  - Configuración de Docker para PostgreSQL.
  - Creación del `schema.prisma` e inicio de migraciones.
- [ ] **Fase 2: Dominio Base y Manejo de Errores**
  - Definición de Entidades de Dominio.
  - Creación del Middleware de Errores Global.
- [ ] **Fase 3: Módulo de Autenticación**
  - Casos de uso: `Register`, `Login`, `Refresh Token`.
  - Auth Middleware para validación de JWT.
- [ ] **Fase 4: Módulo de Hogares y Gastos**
  - Creación y unión a Hogar (`inviteCode`).
  - Lógica de división de gastos (`split.service.ts` - EQUAL, PERCENTAGE, EXACT).
- [ ] **Fase 5: Módulo de Balances y Liquidaciones**
  - Cálculo dinámico de deudas (`balance.service.ts`).
  - Registro de liquidaciones (`Settlements`).
- [ ] **Fase 6: Despliegue y Pruebas Integradas con Frontend**
