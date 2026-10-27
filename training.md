# Training — Bitácora de Aprendizaje

> Registro de las explicaciones, lecciones y conceptos enseñados por OpenCode durante el desarrollo (Modo Tutorial).
> Cada entrada permite consultar después qué se enseñó, por qué y dónde se aplica en el proyecto.
> Regla de oro: **el código lo escribe el desarrollador**; la IA explica, sugiere y revisa.

## Formato de entrada

Cada lección se registra así:

```
## [AAAA-MM-DD] Título de la lección

- **Concepto:** Clean Architecture / SOLID / TypeScript / Prisma / etc.
- **Dónde aplica en el proyecto:** ruta del archivo o endpoint relacionado.
- **Explicación:**
  (resumen de la lección)
- **Decisión tomada:**
  (qué se decidió y por qué)
```

---

## Lecciones

<!-- Las entradas se agregan aquí a medida que se enseñan nuevos conceptos. -->

## [2026-10-26] El Caso de Uso como orquestador (Clean Architecture + SOLID)

- **Concepto:** Clean Architecture (capas), SOLID (SRP, DIP, OCP), patrón fábrica, puertos y adaptadores.
- **Dónde aplica en el proyecto:** `src/application/use-cases/createUser.ts` (primer caso de uso real), puertos `src/application/ports/UserRepository.ts` y `PasswordHasher.ts`.
- **Explicación:**

  Un **caso de uso** representa una acción del negocio ("crear un usuario") y es el **orquestador**: decide el orden de los pasos (chequear → hashear → persistir) y el significado de cada resultado en términos del negocio. No valida formatos (eso es Zod en `interface`), no conoce HTTP (Express), ni implementaciones concretas (Prisma, bcrypt).

  Principios en juego:

  - **SRP:** el caso de uso tiene una sola responsabilidad — orquestar el registro.
  - **DIP (Dependency Inversion):** la capa `application` define las abstracciones (`UserRepository`, `PasswordHasher` en `application/ports/`) y las capas de afuera se adaptan. El caso de uso importa interfaces, nunca `@prisma/client` ni `bcrypt`.
  - **OCP:** cambiar bcrypt por argon2 o Prisma por otro ORM no modifica el caso de uso — solo se agrega un adaptador nuevo en `infrastructure` y se cambia la composición.

  **Patrón fábrica (decidido):** `createUser(userRepo, hasher) → async (input) => User`. Se eligió sobre una clase porque en ESM/TS moderno las funciones sin `this` son más simples de testear (inyectás mocks y listo) y las dependencias quedan explícitas en la firma. En la composición se instancia: `const createUserUseCase = createUser(userRepo, hasher)`.

  **El input no es la entidad:** `CreateUserInput` es `{ email, password, name }` — sin `id` (lo genera el caso de uso con `randomUUID()`) y sin los campos "Confirm" (solo validan, no se persisten). La entidad `User` de dominio `{ id, email, name }` no lleva `password` ni `passwordHash`. El caso de uso devuelve `Promise<User>` (no `void`) porque el controlador necesita el `id` para el header `Location` y el `email` para el body del 201.

  **Errores como lenguaje del negocio:** el caso de uso hace `throw new AppError(409, 'USER_ALREADY_EXISTS', ...)` sin saber qué es Express. El `throw` viaja por la cadena hasta el `ErrorHandler`, que lo formatea al sobre `{ error: { code, message, details } }` del contrato.

  **¿Quién es dueño de qué?** El caso de uso posee la **decisión**, el repositorio posee el **mecanismo**, la BD posee la **garantía**. El chequeo `findByEmail` vive en el caso de uso porque:
  - En el repositorio → estaría metiendo política de negocio en una pieza tonta, y `findByEmail` también lo necesita el login (donde el fallo es `401`, no `409`).
  - En el controlador → quedaría atado a Express, peorable sin HTTP, y el controlador no tiene acceso directo a la BD.
  - Solo en la BD → el `@unique` es el guardián definitivo pero responde con `P2002` (error técnico), no con el `409` del contrato, y llega después de hashear al pedo. Es la última línea de defensa, no la primera.

  **"Try and verify":** esta lección se aplicó con la técnica de intentar primero (orientación de alto nivel, sin código completo) y verificar después con `npm run build` + revisión. Errores reales encontrados en la práctica: `RandomUUID` vs `randomUUID`, casing `User.js` vs `user.js` (funciona en Windows, **revienta en Linux/Docker**), `export` sin `function`, rutas de import inexistentes, `input: User` en vez de `CreateUserInput`, y retorno `Promise<void>`.

- **Decisión tomada:** fábrica `createUser` (named export) con puertos inyectados; input propio `CreateUserInput` sin `id` ni Confirm; retorno `Promise<User>` sin `passwordHash`; chequeo de duplicado antes de hashear; `AppError` lanzado desde el caso de uso con el mensaje exacto de `API.md`.
- **Nota deuda:** condición de carrera posible en `findByEmail` (dos requests simultáneos). El guardián real es el `@unique` de `email` en Prisma — al implementar `PrismaUserRepository` decidir qué capa traduce el `P2002` a `AppError`.

## [2026-10-27] Puertos y Adaptadores + bcrypt (infraestructura)

- **Concepto:** arquitectura hexagonal (puertos y adaptadores), traducción de capas, bcrypt (hash con sal, cost factor, sync vs async).
- **Dónde aplica en el proyecto:** `src/infrastructure/auth/BcryptPasswordHasher.ts` (adaptador del puerto `PasswordHasher`), `package.json` (`bcrypt@6.0.0`, `@types/bcrypt@6.0.0`).
- **Explicación:**

  **Puertos y Adaptadores** es la otra mitad de la dupla que empezó con `application/ports/`:

  - El **puerto** define **el QUÉ** se necesita (adentro, en `application`). El **adaptador** define **el CÓMO** se consigue en el mundo real (afuera, en `infrastructure`).
  - **Regla de oro:** el adaptador **conoce** al puerto (lo importa para implementarlo); el puerto **nunca** conoce al adaptador. Si un puerto importa `bcrypt` o `@prisma/client`, algo está mal.
  - El adaptador es un **traductor**: convierte entre el lenguaje del dominio (entidad `User` = `{id, email, name}`) y el lenguaje concreto (Prisma devuelve además `password`, `createdAt`, `updatedAt`; bcrypt devuelve strings `$2b$10$...`). La capa de afuera se adapta al lenguaje de adentro, no al revés.

  **bcrypt — qué hace y por qué así:**

  - **Lento a propósito** (~100ms por hash): la lentitud *es* la seguridad — un atacante que robe la tabla de hashes puede probar ~100 intentos/segundo en vez de millones.
  - Nunca guardás la contraseña, guardás su **huella**: función unidireccional, no se revierte, solo se compara.
  - **Sal automática integrada en el hash** (no hace falta llamar a `genSalt()` aparte; `hash(plain, rounds)` con un número genera la sal sola). Por eso dos usuarios con la misma contraseña tienen hashes distintos.
  - `compare(plain, hash)` extrae la sal del hash almacenado y recalcula para verificar.
  - **Siempre async** (`hash`/`compare` devuelven `Promise`): delegan al thread pool de libuv y no bloquean el event loop. **Jamás `hashSync`/`compareSync`** — congelan Node ~100ms por operación; con varias requests simultáneas el servidor se traba. La interface `PasswordHasher` exige `Promise<...>` justamente por esto.
  - El prefijo del hash revela la config: `$2b$10$` = bcrypt, cost factor (rounds) 10.

  **Detalle de la firma oficial (`@types/bcrypt`):** `hash(data, saltOrRounds): Promise<string>`, `compare(data, encrypted): Promise<boolean>`; el ejemplo del propio paquete usa `import * as bcrypt from 'bcrypt'`. Se eligió el **namespace import** para no colisionar con los métodos de la clase (`hash`, `compare`).

  **Por qué el adaptador es `class` y el caso de uso fue fábrica:** el adaptador cumple un contrato con `implements PasswordHasher` — TypeScript verifica los métodos en el build (de ahí salió el error TS2416 cuando `compare` estaba incompleto). El caso de uso no tiene estado ni configuración; el adaptador puede tenerla (los rounds).

- **Decisión tomada:** `BcryptPasswordHasher implements PasswordHasher`; cost factor 10 (igual al default de bcrypt); namespace import de bcrypt; `bcrypt` en `dependencies` y `@types/bcrypt` en `devDependencies` (bcrypt es JS nativo, no trae tipos).
- **Estado:** `hash` implementado; `compare` pendiente → build roto (TS2416) al momento de guardar este checkpoint. Pendiente además: pasar el dynamic import (`await import('bcrypt')` dentro del método) a import estático de módulo, y subir `saltRounds` a `const` de módulo.

---

## Pendiente de registrar

Conceptos ya vistos en sesiones anteriores (sin entrada propia todavía), a incorporar cuando toque repasarlos:

- ESM nativo + `module: nodenext` → imports relativos con extensión `.js` y `import type` para tipos.
- Validación de esquemas con Zod y middleware `validate` genérico reutilizable.
- Manejo de errores con `AppError` + `ErrorHandler` global y sobre JSON estandarizado.
- Express 5: captura `throw` de middlewares/handlers async automáticamente → llegan al `ErrorHandler`.
