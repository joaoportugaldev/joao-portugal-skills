---
name: module-aggregate
description: >-
  Gere a estrutura inicial de um agregado DDD em um pacote de domínio existente. Use quando o pedido envolver scaffold de agregado em modules/<pacote>, geração de entidade, DTO, repositório e casos de uso, ou os modos crud e example.
---

# Module Aggregate

Use `scripts/create-aggregate.js` para gerar a estrutura inicial em `modules/<pacote>`. Use o vocabulário do domínio para nomear o agregado.

## Entradas

- Pacote existente com `src/index.ts`.
- Nome do agregado.
- Modo `crud` ou `example`. Se faltar, pergunte se o usuário quer CRUD ou um exemplo mínimo antes de executar.

## Workflow

1. Leia o contexto do domínio e confirme o pacote, o nome, o modo e a ausência de um agregado equivalente.
2. Execute na raiz do projeto.

```bash
node .agents/skills/module-aggregate/scripts/create-aggregate.js --module ordens-servico --aggregate area-operacional --mode example
```

3. Confira a estrutura criada, os exports existentes e os testes gerados. Rode os testes do pacote com foco no novo agregado.

## Estrutura gerada

Para um agregado `pedido`:

- `src/pedido/model/pedido.entity.ts`: `PedidoProps extends EntityProps` e a classe `Pedido extends Entity`, com construtor privado, `static tryCreate` devolvendo `Result` e `static toDTO`.
- `src/pedido/dto/pedido.dto.ts`: `PedidoDTO`, o DTO principal, que estende as props da entidade com identidade e datas de auditoria obrigatórias.
- `src/pedido/provider/pedido.repository.ts`: `PedidoRepository`, com `findById` devolvendo o DTO e comandos recebendo o DTO.
- `src/pedido/use-case/*.use-case.ts`: classes `XxxUseCase implements UseCase<XxxIn, XxxOut>` com método `execute` devolvendo `Result`.
- `src/pedido/mock/in-memory-pedido.repository.ts`: `PedidoRepositoryEmMemoria`, que implementa a porta real e guarda DTOs.
- `src/pedido/mock/pedido.builder.ts`: `PedidoBuilder`, com `criar()`, `comId()`, `semId()`, `agora()` e `dto()`.
- `test/pedido/use-case/*.use-case.test.ts`: espelham `src/pedido/use-case/` e usam o repositório em memória e o builder.
- Se o pacote tem `src/testing/index.ts`, o gerador acrescenta ali os exports do repositório em memória e do builder. Se não tem, ele avisa e não cria a entrada.
- Os barrels locais expõem os símbolos. O `src/index.ts` do pacote ganha o export do agregado e preserva os exports existentes.

## Modos

- `example` gera `criar-pedido` e seu teste. O repositório tem `findById` e `create`.
- `crud` gera `criar`, `atualizar`, `excluir` e `obter-pedido-por-id`, com um teste para cada um. O repositório tem `findById`, `create`, `update` e `delete`. `obter-pedido-por-id` é um caso de uso de leitura e usa a consulta `BuscarPedidoPorIdQuery`, não o repositório.

## Convenções e limites

- Use arquivos em kebab-case, classes em PascalCase e nomes de operação no idioma do domínio.
- O que atravessa uma porta é dado: os casos de uso gerados gravam `Entidade.toDTO(entidade)` e reconstroem a entidade com `tryCreate` a partir do DTO lido. Siga `../skills-standards.md`, seções 4.2 a 4.9.
- O nome do pacote compartilhado vem de `packages/shared/package.json`.
- O gerador recusa um pacote sem `src/index.ts`, um agregado existente ou um modo ausente.
- A estrutura contém apenas a identidade e operações ilustrativas. Campos, regras de negócio, permissões, adaptadores do backend e migrations pertencem à implementação solicitada.

## Recursos internos

- `scripts/create-aggregate.js` lê os templates e gera os arquivos.
- `assets/src/` contém os templates de entidade, DTO, portas, casos de uso e barrels.
- `assets/src/mock/` contém os templates do repositório em memória e do builder.
- `assets/test/` contém os templates de teste.
