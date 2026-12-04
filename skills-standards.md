# Skills Standards

## Purpose

Centralize global standards used by all project skills.
Use these rules as default when creating or updating files via automation scripts.

## 1. Naming Pattern

Default format for custom files:

- `<name-in-kebab-case>.<type>.<extension>`

Examples:

- `admin-shell.component.tsx`
- `shell.context.tsx`
- `shell.hook.ts`
- `customer.vo.ts`
- `customer.entity.ts`
- `customer.controller.ts`

Base rules:

- Folders: lowercase + kebab-case.
- Filenames: lowercase + kebab-case.
- Domain/module names: lowercase + kebab-case.

## 2. Recommended Type Suffixes

- UI component (React): `.component.tsx`
- App/feature page component: `.page.tsx`
- React context: `.context.tsx`
- Hook: `.hook.ts`
- Constant: `.constant.ts` (ex.: `tabela-precos.constant.ts`)
- Type alias: `.type.ts`
- Utility/helper: `.util.ts`
- DTO: `.dto.ts`
- Value object: `.vo.ts`
- Entity: `.entity.ts`
- Enum: `.enum.ts` (nome em kebab-case; símbolo em PascalCase com sufixo `Enum`)
- Use case: `.use-case.ts`
- Repository: `.repository.ts`
- Query (CQRS): `.query.ts`
- Persistence mapper: `.mapper.ts` (ex.: `reserva.mapper.ts`, classe `ReservaMapper`)
- Service: `.service.ts`
- Controller (Nest): `.controller.ts`
- Module (Nest): `.module.ts`
- Prisma model file: `.model.prisma`

## 3. Framework and Library Exceptions

Exceptions are allowed when naming is imposed by framework/library:

- Next.js App Router: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, etc.
- Tool entrypoints/config files that require fixed names.
- Imported/copied Shadcn component files can keep original upstream naming.

## 4. Structural Conventions

- Prefer feature/domain folders in kebab-case.
- Keep shared, reusable frontend artifacts under `src/shared` when applicable.
- Keep script output deterministic and idempotent.
- Keep imports by alias (`@/...`) when configured in the project.

## 4.1 Module structure

This section is the only place that describes the folder tree. Each skill states only the folder of the piece it
creates. Create only the folders that have files.

Domain package:

```text
modules/<module>/src/
├── <aggregate>/
│   ├── model/        entities, value objects, constants and types of the model
│   ├── dto/
│   ├── enums/
│   ├── provider/     ports: *.repository.ts, *.query.ts, *.provider.ts
│   ├── service/      domain services
│   ├── use-case/
│   ├── mock/         in-memory doubles and builders
│   └── index.ts
├── app/              what serves several aggregates of the module, with the same subfolders
├── testing/          testing entry point
└── index.ts
```

Backend:

```text
<backend>/src/
├── modules/<module>/
│   ├── <aggregate>/
│   │   ├── controllers/
│   │   ├── db/           *.repository.<technology>.ts and *.mapper.ts
│   │   ├── queries/      *.query.<technology>.ts
│   │   ├── providers/    *.provider.ts and their factories
│   │   ├── queue/
│   │   ├── workers/
│   │   ├── types/        rows and contracts private to the adapters
│   │   └── index.ts
│   ├── app/              adapters that serve several aggregates, with the same subfolders
│   ├── services/         application services that coordinate several aggregates
│   └── index.ts
├── delivery/<client>/    entry points that belong to one client application, not to a business module
└── shared/               adapters and helpers that serve several modules
```

- Every aggregate with backend adapters has its own folder, even when the module has a single aggregate.
  Technical folders (`controllers/`, `db/`) are never placed directly under the module.
- The backend folder has the same name and path as the aggregate in the domain package. Aggregates grouped in
  the domain (`payment/refund`) are grouped the same way in the backend.
- When an ADR of the project has already defined a new canonical name and the domain still uses the old one,
  the backend folder may use the canonical name. Aggregates that the canonical model joins may share that folder.
  The project records the mapping in `backendAggregateFolders`, in `skills.config.json`.
- The technical folders sit directly under the aggregate. There is no `adapters/`, `inbound/` or `outbound/` level.
- An adapter used by one aggregate stays in the folder of that aggregate. It moves to `app/` only when another
  aggregate of the module uses it, and to `shared/` only when another module uses it.
- Backend code that belongs to no aggregate, such as a large external integration, may have its own folder under
  the module, named after its responsibility and with the same technical subfolders.

Frontend:

```text
<frontend>/src/
├── modules/<module>/
│   ├── components/
│   ├── constants/
│   ├── contexts/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── index.ts
└── shared/               what does not belong to any module
```

- Organize the frontend by module. What belongs to a module stays in it; only what is independent of any
  module goes to `shared/`.
- A page or another composition surface may combine resources from several modules. Frontend modules do not need
  the strict isolation of domain packages, but one module does not take over the business rules of another, and
  they do not depend on each other in a cycle.
- Mobile applications follow the same principles, adapted to their framework and its navigation structure.

## 4.2 One declaration per file

Each source file in a domain package exports one main declaration, and the filename names it
(`pedido-listado.dto.ts` exports `PedidoListadoDTO`). This applies to DTOs, port interfaces
(`*.provider.ts`, `*.query.ts`, `*.repository.ts`), value objects, enums and services.

Allowed exceptions (the only ones):

- `XxxProps` is declared in the same file as its entity (`xxx.entity.ts`).
- `XxxIn` and `XxxOut` are declared in the same file as their use case (`xxx.use-case.ts`), because they are
  the input and output of that use case. No other type is declared there.
  Each `XxxIn` declares all of its own fields: do not create an interface or DTO to share fields between the
  inputs of different use cases, and do not make one `XxxIn` extend another, even when the fields repeat.
- The input type of a query is declared in the same file as the query (`xxx.query.ts`), because it is the
  input of that query. It is named after the query with the suffix `In`: `ListagemPedidosQuery` receives
  `ListagemPedidosQueryIn`. Do not name it `XxxFiltroDTO` or `XxxDTO`. A small input may be written inline
  (`Query<{ id: string }, PedidoDTO | null>`). The output of a query is always a DTO in `dto/`.
- `index.ts` barrels re-export several symbols.

Consequences:

- Any other input, output or projection type used by a port is a DTO: it lives in `dto/`, in its own
  `*.dto.ts` file, and the port file imports it. A `*.provider.ts` or `*.repository.ts` file contains only
  the port interface; a `*.query.ts` file contains the query interface and, at most, its input type.
- A type needed by more than one file is never declared inline in one of them.
- These rules also apply when refactoring existing code: moving code to the new structure includes
  splitting files that hold several declarations.

## 4.3 Reuse the shared package

Before declaring a base type, contract or value object, check what the shared package already exports
(read its `README.md`). What exists there is imported, never redeclared or wrapped in a local alias
inside a module or aggregate. This includes pagination (`PaginatedInputDTO`, `PaginatedResultDTO<T>`,
`PaginationMetaDTO`), `Result`, `UseCase`, `Entity`, `ValueObject`, repository contracts and shared VOs.
When the shared contract does not fit, change the shared package or raise the gap; do not create a local variant.

The identity of an entity is the `Id` value object of the shared package, which is a UUID. `Entity` already
creates and validates it. Code that still uses a legacy identifier class is moved to the shared `Id` without
asking: the stored value is the same UUID, so nothing changes for persisted data. Extra formats that only the
legacy class accepted (for example a 24-character hexadecimal id) and the logic written around them are removed.

## 4.4 Failures use Result

Domain and application code report expected failures with `Result` from the shared package, following its
`README.md`. A domain package does not declare error classes (`class XxxError extends Error`), does not
declare its own helpers to convert between exceptions and `Result`, and does not `throw` across the
boundary of a use case, port or entity method. The only exceptions thrown are the ones the shared package
itself defines (`create`, `validator.throwsIf*`), and only inside `Result.try`/`Result.tryAsync`.

This restricts who calls `create`, not the entity. An entity or value object keeps both factories, as the
entity skill defines: `tryCreate`, which returns `Result`, and `create`, which delegates to `tryCreate` and
throws. Use cases, services and entity methods call `tryCreate`. `create` stays for builders, tests and
callers outside the `Result` flow; do not remove it and do not migrate its existing callers in other
aggregates.
Failure codes are strings in the `entidade.motivo` format (for example `pedido.acesso-negado`).

Domain and application code does not write `try`/`catch`. Ports return `Result`, so a use case only checks
`isFailure`. When a step must not let an unexpected exception escape (for example, an external system has
already accepted the operation and the local state has to record it), move that step to a private method and
call it through `Result.tryAsync(() => this.step(...))`, then handle the failed `Result`. `try`/`catch`
belongs to backend adapters, which translate the exceptions of a technology into `Result`.

When a change stops emitting a failure code, delete its constant in the same change, after confirming with a
search that nothing else references it.

A failure carries only its codes. Do not attach the rejected value, the class name, the use case name or
any other context to it; when refactoring code that did (`lancar(codigo, valor, extras)`), drop that context.

When the caller needs data to decide its next step (for example, which items require confirmation), the
operation has not failed. Model it as a successful result: `XxxOut` is a union discriminated by a `status`
field, each variant carrying its own data, and the use case returns `Result.ok(...)` for every variant. The
controller answers with a success status and the outcome in the body; the client reads `status` to decide
what to do next.

## 4.5 No facades and no converters

An aggregate does not declare a `Facade` or an `adapters/` folder. Each use case is a public entry point,
built in the composition root and injected directly into the controller, worker or adapter that calls it.
A facade method that is not a use case becomes a use case when it applies rules, or a query when it only reads.

An aggregate does not declare converter classes or inject converters into use cases. A conversion lives with
the owner of the data: `static toDTO` on the entity; a method or getter on the value object; a domain service
when several use cases share the rule; the use case itself when the shaping is specific to its output. Rows
and external contracts are translated by backend mappers and provider adapters.

## 4.6 Services, helper files and persistence results

- A domain service is a class named `XxxService` in `service/xxx.service.ts`, with static methods when it
  holds no state. A `*.service.ts` file does not export loose functions, and a service is not re-exported
  through the barrel of another folder (such as `enums/index.ts`).
- A domain package has no `*.util.ts` files. A helper used by more than one use case is a domain service;
  a helper used by a single use case is a private method of that use case.
- In backend adapters every file has a type suffix. A file that only exports helper functions for the
  adapters (reading rows, building a page, extracting the actor from the request) is named `<name>.util.ts`.
  A name without a type suffix (`paginacao-pedidos.ts`) or with only the technology (`paginacao-pedidos.knex.ts`)
  is not allowed.
- The class of an adapter is named after the port it implements plus the technology, and the file repeats
  it: port `ExclusaoPedidoRepository`, class `ExclusaoPedidoRepositoryKnex`, file
  `exclusao-pedido.repository.knex.ts`. A class `ExclusaoPedidoKnex` in that file is wrong.
- An adapter that catches a technology exception keeps the cause. The `catch` names the error, records it
  with the project's logger (`console.error` when the project has none) together with the failure code, and
  only then returns `Result.fail` with the code. A `catch` without a variable (`catch {`) is not allowed in
  an adapter: it turns a database or network failure into a code with no trace of what happened.

  ```ts
  async update(dto: PedidoDTO): Promise<Result<PedidoDTO>> {
      try {
          await this.conexao("pedido").where({ id: dto.id }).update(PedidoMapper.toTable(dto));
          return Result.ok(dto);
      } catch (error) {
          console.error("pedido.falha-ao-persistir", error);
          return Result.fail("pedido.falha-ao-persistir");
      }
  }
  ```

## 4.7 What crosses a port is data

Everything that crosses a port (use case, query, repository, provider) is data: `XxxIn`/`XxxOut`,
`XxxQueryIn` or a DTO. Entities and value objects do not cross ports, neither as input nor as output.

- A query returns `Result` of a DTO. A repository command receives a DTO and returns `Result<void>` or
  `Result` of a DTO. No port method receives or returns an entity.
- A repository may expose `findById(id)`, returning `Result` of the state DTO or `null`. It belongs to the
  command context: a use case that changes the aggregate uses it to load the state it will validate and
  change. It is the only read allowed in a repository; listings, filters, projections and existence checks
  are queries. `findById` is part of the default port, together with its backend adapter and its in-memory
  double, even when no use case calls it yet: do not remove it for lack of a consumer.
- A `BuscarXxxPorIdQuery` (`*.query.ts`) serves the read context: a use case such as `obter-xxx-por-id`,
  whose whole job is to return the data. A read use case does not depend on the repository.
- A use case that already receives the repository of an entity loads that entity with the repository's
  `findById`; it does not also receive a query by ID for the same entity. A write use case may receive a
  query by ID for another reason, for example to read an entity whose repository it does not receive.
- When a use case needs the entity, it loads the state (`repository.findById` in a write use case) and
  rebuilds it with `Entidade.tryCreate(dto)`.
- The DTO handed to a write command is always produced by the entity (`Entidade.toDTO(entidade)`), never an
  object literal assembled in the use case. This keeps every persisted state validated by `tryCreate`.
- The main DTO of an aggregate is the DTO of its entity: it extends the entity's `XxxProps`, it is what
  `Entidade.toDTO` produces, what `findById` returns and what the write commands receive. It is named with the
  entity name plus `DTO` and nothing else: entity `Pedido`, DTO `PedidoDTO`, file `pedido.dto.ts`. Do not add
  words such as `Estado`, `Completo` or `Dados` (`PedidoEstadoDTO`). Every other DTO is named after the set of
  data it carries (`PedidoListadoDTO`, `ResumoPedidoDTO`) and never takes the plain `<Entidade>DTO` name.
- Backend adapters do not build entities: the mapper has `toTable(dto)` and `toDTO(row)`, and no `toDomain`.
- Inside the domain, entities, value objects and domain services exchange model objects. An entity method
  returns `Result` of the entity; a domain service may receive an entity or a value object.
- Repository commands are `create`, `update` and `delete` by default, each receiving the main DTO (`delete`
  receives the id). A command named after the domain is allowed when the default names do not describe the
  operation: for example a single `salvar` that writes the whole aggregate and compares an expected revision,
  or `marcarComoPago`. Such a command receives a DTO declared in `dto/` and follows the same rule: the state
  inside it is produced by the entity.
- A backend adapter does not build an entity or value object (`new`, `create`, `tryCreate`), of its own
  aggregate or of another one. When the data read must pass through an entity, for example to normalize it
  or to calculate a derived field, the query returns the DTO and the use case or a domain service rebuilds
  the entity.
- A backend adapter does not apply business rules and does not build value objects to decide something. A
  query returns the data; the decision (is it active, is it expired, may it be changed) is taken by a use
  case, an entity, a value object or a domain service. A query output that carries a decision
  (`{ vigente: boolean }`) is a sign that a rule has moved into the adapter.
- An invariant that two simultaneous requests could break (uniqueness, one open item per customer) is
  protected by a database constraint, created by a new migration. The adapter only translates the violation
  of that constraint into a failure code. The adapter does not repeat a validation that a use case already
  makes by reading other rows (is there another customer with this document?), and does not lock a table
  (`LOCK TABLE`) to serialize writes. A rule written once in the use case and once in the adapter will
  drift apart.
- A write command may be conditional on the state of the rows it writes or deletes: the expected revision
  or status in the `WHERE` of an `UPDATE`, or a row lock (`FOR UPDATE`) on the rows it is about to delete,
  followed by a failure code when they are no longer in the expected state. This is not a repeated
  validation: it is the write refusing to act on rows that changed after the use case read them.

  ```ts
  // Allowed: the command only touches rows still in the state the use case saw.
  const atualizados = await this.conexao("pedido")
      .where({ id: dto.id, revisao: revisaoEsperada })
      .update(PedidoMapper.toTable(dto));
  if (atualizados === 0) return Result.fail("pedido.alteracao-concorrente");
  ```

  ```ts
  // Use case: the rule, stated once.
  const duplicado = await this.buscarPedidoPorNumeroQuery.execute({ numero: dto.numero });
  if (duplicado.instance) return Result.fail("pedido.numero-ja-cadastrado");

  // Adapter: only translates the unique index created by a migration.
  } catch (error) {
      if (ehViolacaoDeUnicidade(error, "uq_pedido_numero")) return Result.fail("pedido.numero-ja-cadastrado");
      console.error("pedido.falha-ao-persistir", error);
      return Result.fail("pedido.falha-ao-persistir");
  }
  ```

  When no constraint can express the rule (for example a comparison by part of a text), or when existing
  rows might violate the new constraint, do not improvise in the adapter: keep the check only in the use
  case and report the gap, so the owner of the data decides about the migration.

## 4.8 Declarations, exports and dependency names

- Use named exports. `export default` is used only when a framework or tool requires it (for example a
  Next.js page or a config file).
- A DTO that describes an object is declared with `interface`. Use `type` only for what `interface` cannot
  express: a union, a string-literal type, or a type derived with `Pick`, `Omit` or `Partial`.
- A constructor dependency is named after the port it holds. A repository is `repository` when the use
  case has only one, or `xxxRepository`; a query is named after the query, ending in `Query`
  (`listagemPedidosQuery`, `buscarClienteQuery`); a provider is named after the provider, ending in
  `Provider`. The word `repository` (or `repositorio`) never names a query or a provider. The name is the
  port name with a lowercase first letter, not a translation or an abbreviation of it:
  `ExclusaoPedidoRepository` is held by `exclusaoPedidoRepository`, never by `exclusaoPedido`,
  `repositorioPedido` or `pedidos`.

## 4.9 Tests of a domain package

- `test/<aggregate>/` mirrors `src/<aggregate>/`, with one subfolder per kind of file:
  `src/pedido/use-case/cancelar-pedido.use-case.ts` is tested in
  `test/pedido/use-case/cancelar-pedido.use-case.test.ts`, `src/pedido/model/pedido.entity.ts` in
  `test/pedido/model/pedido.entity.test.ts`, `src/pedido/service/frete.service.ts` in
  `test/pedido/service/frete.service.test.ts`.
- The test file repeats the exact name of the tested file and adds `.test.ts`. Do not shorten or change the
  type suffix (`cancelar-pedido.usecase.test.ts` is wrong).
- Test doubles of an aggregate live in `src/<aggregate>/mock/`, so tests of other packages can reuse them:
  the in-memory repository (`in-memory-pedido.repository.ts`, class `PedidoRepositoryEmMemoria`) and the
  builders (`pedido.builder.ts`, class `PedidoBuilder`). They are exported only through the testing entry
  point of the package (`src/testing/index.ts`, imported as `<package>/testing`), never through the barrel of
  the aggregate or of the package. Production code never imports from `mock/` or from the testing entry point.
- The in-memory repository implements the real port and stores DTOs, like the real adapter. Use it in use
  case tests instead of an object literal with `jest.fn()` per test. Use `jest.fn()` or `jest.spyOn` only
  to force a dependency to fail or to fake an external provider.
- The in-memory repository has the methods of the port and nothing left from an older contract. When the
  port loses a method (`obterVarias`, `salvar`), the in-memory class loses it too; a test that still needs
  the listing uses the in-memory double of the query. A double of a query is a class named after the query
  plus `EmMemoria` (`ListagemPedidosQueryEmMemoria`) that reads from the in-memory repository. Its file
  follows the same format as the repository's: `in-memory-` plus the name of the port file
  (`in-memory-listagem-pedidos.query.ts`). Every file in `mock/` is either `in-memory-*.ts` or `*.builder.ts`.
  The test builds both and hands the repository to the query double
  (`new ListagemPedidosQueryEmMemoria(repository)`); the in-memory repository does not create or expose it.
- A builder creates a valid entity for tests. It is a class `XxxBuilder` with `static criar()`, which starts
  from valid default props; chainable `comXxx(valor)` and `semXxx()` methods, which change one prop; and the
  terminal methods `agora()`, which returns the entity, and `dto()`, which returns `Entidade.toDTO` of it.
  A test states only the props that matter to its scenario and takes the rest from the builder. Do not
  repeat a full props literal in each test.

## 4.10 Module boundaries and leftovers

- The only code of the project a domain package depends on is the shared package. Its `package.json`
  declares no other business module and no legacy package, and no file in `src/` or `test/` imports one.
  What a module needs from another module arrives through a port declared in the module; the backend
  composes the adapter.
- Tooling packages of the monorepo are not code dependencies and stay: the shared TypeScript, ESLint,
  Jest or Tailwind configuration (`@repo/typescript-config`, `@repo/eslint-config`) in `devDependencies`,
  and the `extends` that points to them. Isolating a module never means copying a shared configuration
  into the module.
- The legacy package is not imported by a refactored aggregate, neither in the domain nor in its backend
  adapters (controllers, repositories, queries, providers, mappers, workers, queues). When the shared
  package has no equivalent, declare a local contract or value object on top of the shared base and record
  the gap; do not keep the legacy import.
- Backend code of a module that belongs to no aggregate (external integrations, event processing, queues,
  workers) follows the same adapter rules: type suffix in the file name, named exports, `Result`, logged
  causes, no legacy package. It is refactored with the aggregate it serves, or as a step of its own when it
  serves several.
- A refactoring leaves no empty folder behind. Git does not track empty folders, so they never show in a
  diff or in a review: remove them when the last file leaves.

## 5. Skill Authoring Rules

When editing any skill (`*/SKILL.md`):

- Reference this file (`./skills-standards.md`) as global standard source.
- Document explicit exceptions in the skill itself when needed.
- If a skill generates files via script, enforce this standard in generated paths.

### 5.1 Portability rules (install location and namespaces)

- Never hardcode the install location of this repository. In docs and usage text, write `<SKILLS_DIR>` (the directory
  where the skills submodule is mounted, e.g. `.claude/skills` or `.agents/skills`). Scripts must resolve their own
  location at runtime (`import.meta.url` / `__dirname`), never via a fixed path.
- Project configuration (`skills.config.json`) belongs to the consuming repository (its root or `.env/`), never inside
  this repository. Only `.env/skills.config.example.json` is versioned here.
- Never commit a real project namespace (scope) in scripts, assets, or docs. Use placeholders (`@namespace`, `@my-org`)
  or template tokens (`__AUTH_PACKAGE_NAME__`, `__SHARED_PACKAGE_NAME__`, `__PROJECT_SCOPE_SLUG__`).
- The shared package name is fixed: `@poiesis/shared` (`SHARED_PACKAGE_NAME` in `utils/resolve-skill-config.mjs`).
  It is an external submodule with its own scope and must never be derived from the project namespace.

## 6. Quick Examples

- Backend controller: `apps/backend/src/modules/sales/customer/controllers/customer.controller.ts`
- Backend repository: `apps/backend/src/modules/sales/customer/db/customer.repository.knex.ts`
- Frontend component: `apps/frontend/src/modules/customer/components/customer-dashboard.component.tsx`
- Frontend context: `apps/frontend/src/shared/context/shell.context.tsx`
- Frontend hook: `apps/frontend/src/shared/hooks/shell.hook.ts`
- Domain entity: `modules/sales/src/customer/model/customer.entity.ts`
- Domain VO: `modules/sales/src/customer/model/customer-name.vo.ts`
