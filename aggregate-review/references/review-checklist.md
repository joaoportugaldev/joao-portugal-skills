# Roteiro de revisão de agregado

As regras estão em [skills-standards.md](../../skills-standards.md). Este arquivo diz como verificar cada uma: o que o script cobre e o que precisa de leitura.

## Regras verificadas pelo script

| Regra | Seção | O que o script procura |
| --- | --- | --- |
| AR-01 | 4.5 | Pasta fora de `dto`, `enums`, `model`, `provider`, `service`, `use-case`, `mock`; arquivo `*.util.ts`, facade ou converter no domínio |
| AR-02 | 4.2 | Mais de uma declaração exportada em um arquivo, fora das exceções |
| AR-03 | 4.2 | Caso de uso sem `implements UseCase<`, ou tipo que não é `XxxIn`/`XxxOut` no arquivo |
| AR-04 | 4.2 | Consulta sem `extends Query<`, entrada com outro nome que não `<Query>In`, tipo `*FiltroDTO` |
| AR-05 | 4.2 | `XxxIn` que estende outro `XxxIn` |
| AR-06 | 4.4 | `try`, `catch`, `throw` ou `class ... extends Error` no domínio (a pasta `mock/` fica de fora) |
| AR-07 | 4.6 | Arquivo `*.service.ts` sem uma única classe `XxxService`, ou com função solta exportada |
| AR-08 | 4.7 | Nome de entidade ou objeto de valor em arquivo de `provider/` |
| AR-09 | 4.7 | Método de leitura em `*.repository.ts` além de `findById` |
| AR-10 | 4.7 | Caso de uso que recebe `XRepository` e também uma consulta por ID de `X` |
| AR-11 | 4.7 | Entidade sem `dto/<entidade>.dto.ts`, DTO principal que não estende as Props, nome `*EstadoDTO` |
| AR-12 | 4.7 | `{ ...Entidade.toDTO(x), campo }` em caso de uso |
| AR-13 | 4.8 | `export default` |
| AR-14 | 4.8 | `export type XxxDTO = {` em `dto/` |
| AR-15 | 4.8 | Dependência chamada `repository` guardando consulta ou provider; consulta sem o sufixo `Query` no nome; repositório guardado em nome que não termina em `Repository`; provider guardado em nome que não termina em `Provider` (`auth`, `provedor`) |
| AR-16 | 4.9 | Arquivo de teste sem arquivo de mesmo caminho e nome em `src/` |
| AR-17 | 4.9 | Dublê em `test/<agregado>/mock/` |
| AR-18 | 4.9 | `findById`, `create`, `update` ou `delete` como `jest.fn` em objeto literal |
| AR-19 | 4.6 | Arquivo de adaptador sem sufixo de tipo (a factory de provider, `<capacidade>-provider.factory.ts`, é aceita); classe em `*.repository.<tecnologia>.ts` sem `Repository` no nome, ou em `*.query.<tecnologia>.ts` sem `Query` |
| AR-20 | 4.7 | `toDomain` no adaptador; adaptador chamando `new`, `create` ou `tryCreate` de entidade ou objeto de valor do agregado; adaptador chamando `tryCreate` de qualquer classe, inclusive de outro agregado |
| AR-21 | 4.6 | `catch {` sem variável em adaptador: a causa do erro é descartada |
| AR-22 | 4.7 | `LOCK TABLE` em adaptador |
| AR-23 | 4.9 | Arquivo em `src/<agregado>/mock/` que não é `in-memory-*.ts` nem `*.builder.ts` |
| AR-24 | 1 | Arquivo do domínio sem sufixo de tipo (`tabela-precos.ts`), ou dentro de subpasta (`model/tabelas/`) |
| AR-25 | 4.9 | Repositório em memória que instancia outro dublê (`new XxxQueryEmMemoria(`) |
| AR-26 | 4.10 | Import de um pacote com `legacy` no nome, ou informado em `--legacy`, no domínio, nos testes ou nos adaptadores |
| AR-27 | 4.10 | Pasta sem nenhum arquivo no domínio, nos testes ou nos adaptadores |
| AR-28 | 4.10 | Arquivo de `src/` ou `test/` do pacote que importa outro módulo de negócio |
| AR-29 | 4.10 | `package.json` do pacote que declara outro módulo de negócio ou o pacote legado (só na revisão do módulo inteiro). Pacotes de configuração do monorepo (`@repo/typescript-config`) não são achado |
| AR-30 | 4.1 | Repositório ou consulta do backend que implementa uma porta do agregado fora da pasta dele (`app/` é aceita); pasta técnica (`controllers/`, `db/`) direto no módulo; nível `adapters/`, `inbound/` ou `outbound/`. A correspondência de nomes em `backendAggregateFolders` é respeitada. Controllers, providers, filas e workers na pasta errada não são detectados: confira em J-11 |

O script não entende TypeScript; ele lê texto. Antes de relatar um achado, abra o arquivo e confirme.

Falsos positivos conhecidos:

- **AR-08**: uma palavra do domínio igual ao nome de uma classe dentro de um nome maior é ignorada, mas um tipo utilitário legítimo como `Pick<PedidoProps, ...>` não é classe e não deve ser relatado. Só é divergência quando a classe da entidade ou do objeto de valor aparece como tipo de parâmetro ou de retorno.
- **AR-09**: um comando cujo nome começa com um verbo de leitura (por exemplo `obterProximoNumero`, que reserva um número) é escrita. Leia o que o método faz.
- **AR-14**: `type` que combina tipos com `&` pode ser reescrito como `interface ... extends`, mas um tipo mapeado ou uma união não pode. Só relate o primeiro caso.
- **AR-18**: um objeto com `create: jest.fn()` pode ser um provider externo, não um repositório. Confira o tipo.

## Checagens de julgamento

Faça cada uma lendo os arquivos indicados. Relate com o identificador (`J-01` a `J-10`).

### J-01 · Regra de negócio dentro de adaptador (4.7)

Leia cada consulta e repositório do backend. O adaptador seleciona e converte dados; ele não decide.

Sinais de divergência:

- a saída de uma consulta carrega uma decisão (`{ vigente: boolean }`, `{ podeCancelar: boolean }`);
- o adaptador compara datas, status ou valores para chegar a uma resposta de negócio;
- o adaptador importa um serviço de domínio, uma entidade ou um objeto de valor, do próprio agregado ou de outro (AR-20 pega `tryCreate`; aqui confira `create` e `new` de classes de outro agregado).

Não é divergência: filtro que o banco aplica para montar uma listagem (`WHERE status = 'ATIVO'`), paginação e ordenação.

Exemplo de achado:

> J-01 · 4.7 · `queries/cartao-valido.query.knex.ts:18` · A consulta devolve `{ valido }` comparando `validade` com a data atual. A decisão deve ir para a entidade `Cartao`, e a consulta deve devolver `CartaoDTO`.

### J-02 · DTO gravado vem da entidade (4.7)

Em cada caso de uso que chama um comando do repositório, siga o argumento até a origem. Ele precisa ser `Entidade.toDTO(entidade)`, ou um DTO de `dto/` cujo estado interno é `Entidade.toDTO(entidade)`. Um objeto literal montado no caso de uso é divergência, mesmo que os campos estejam corretos.

### J-03 · Caso de uso de leitura não depende de repositório (4.7)

Liste os casos de uso que só devolvem dados (`obter-*`, `listar-*`, `consultar-*`). Nenhum deve receber um `*Repository`. O inverso também vale: uma consulta por ID criada só para um caso de uso que já recebe o repositório da mesma entidade (AR-10 cobre o caso direto; aqui confira consultas com outro nome que fazem o mesmo papel).

### J-04 · Serviço de domínio com acesso a portas (4.6)

Um serviço que recebe portas e consulta por conta própria só se justifica quando vários casos de uso repetiriam a mesma sequência de consultas. Para cada serviço que recebe uma porta, conte os casos de uso que o chamam. Com um só consumidor, a consulta volta para o caso de uso. Em qualquer caso, o serviço não grava nem dispara efeitos.

### J-05 · Parâmetros de serviço e entradas independentes (4.2, 4.6)

Um método de serviço que recebe vários campos declara o tipo na própria assinatura, como objeto. Parâmetros posicionais com três ou mais valores são divergência. Não deve existir interface ou DTO criado só para tipar a entrada de um serviço, nem para compartilhar campos entre `XxxIn` de casos de uso diferentes.

Não é divergência: um `XxxIn` declarado com `Omit` ou `Pick` sobre as Props da entidade (`type CriarPedidoIn = Omit<PedidoProps, "id"> & { actor: Actor }`). A regra proíbe um `XxxIn` depender de outro `XxxIn`, não das Props.

### J-06 · Falhas carregam só códigos, e desfechos não são falhas (4.4)

- Um `Result.fail` leva só códigos `entidade.motivo`. Valor recusado, nome de classe ou de caso de uso anexado à falha é divergência.
- Quando quem chama precisa de dados para decidir o próximo passo, o caso de uso devolve `Result.ok` com uma união discriminada por `status`. Um `Result.fail` usado para dizer "precisa de confirmação" é divergência.
- Procure constantes de código de falha que nenhum arquivo emite mais (busque cada chave no projeto).

Não é divergência: a entidade ter `create`, que lança, ao lado de `tryCreate`. A regra restringe quem chama: casos de uso, serviços e métodos de entidade usam `tryCreate`.

### J-07 · Reuso do pacote compartilhado (4.3)

Procure no agregado tipos que o pacote compartilhado já exporta: paginação, `Result`, contratos de caso de uso e de consulta, objetos de valor comuns. Um tipo local equivalente, ou um alias que só renomeia o tipo compartilhado, é divergência.

### J-08 · Mapper e repositório do backend (4.7)

- O mapper tem `toTable(dto)` e `toDTO(row)`; não tem `toDomain` nem recebe a classe da entidade.
- O repositório trata exceções da tecnologia com `try`/`catch` e devolve `Result`; não deixa exceção escapar.
- Todo `catch` registra o erro original antes de devolver o código (AR-21 pega o `catch {`; aqui confira os que têm variável e não a usam).
- Invariantes que dependem de concorrência (unicidade, revisão esperada) são protegidas por uma restrição do banco criada por migration; o adaptador só traduz a violação em código de falha.
- O adaptador não repete uma validação que o caso de uso já faz lendo outras linhas. Compare o comando `create`/`update` com o caso de uso que o chama: a mesma checagem de duplicidade ou de vínculo nos dois lugares é divergência, mesmo dentro de uma transação. Remova a do adaptador.
- Não é divergência: o comando condicionar a escrita ao estado das próprias linhas que grava ou apaga (revisão ou status esperado no `WHERE`, `FOR UPDATE` nas linhas que vai apagar) e devolver um código de falha quando elas mudaram. Isso protege contra alteração concorrente e não deve ser removido.
- Quando falta a restrição do banco e ela não pode ser criada sem decisão (a regra compara por trecho de texto, ou os dados atuais podem violar o índice), relate como lacuna em "Não verificado", não como divergência a corrigir no adaptador.

Exemplo de achado:

> J-08 · 4.7 · `db/pedido.repository.knex.ts:24` · O `create` consulta de novo se o número já existe, dentro de uma transação com `LOCK TABLE`. A regra já está em `criar-pedido.use-case.ts:31`. Remover a checagem e a trava do repositório; falta o índice único `uq_pedido_numero`, que depende de migration.

### J-09 · Testes (4.9)

- Cada caso de uso tem teste com o caminho feliz, as validações de entrada e a falha de cada dependência.
- O repositório é a classe em memória; ela implementa a porta real e guarda DTOs.
- A classe em memória tem só os métodos da porta. Compare com `provider/<entidade>.repository.ts`: método público que a porta não tem (`obterVarias`, `salvar`, `obterPorId`) é sobra do contrato antigo e é divergência. O mesmo vale para uma propriedade que entrega outro dublê (`repo.listagemQuery`): o teste cria o dublê da consulta e passa o repositório em memória para ele.
- Entidades de teste vêm do builder, com só as props que importam ao cenário.
- Procure dublês sem efeito: um `jest.fn()` que nenhum caso de uso recebe, com uma asserção `not.toHaveBeenCalled()` que passa sempre.

### J-10 · Composição e controller (4.5)

- Cada caso de uso é construído na raiz de composição e injetado direto no controller, worker ou adaptador. Não existe Facade nem classe intermediária que só repassa chamadas.
- O controller converte a requisição em `XxxIn`, chama `execute` e traduz o `Result` em resposta. Ele não aplica regra de negócio.

### J-11 · Código do backend sem agregado (4.10)

Só na revisão do módulo inteiro. O script lista as áreas do backend que não são de nenhum agregado (integrações externas, eventos, filas, workers) e as áreas do domínio fora de agregado (núcleo do módulo). Para cada uma:

- diga a qual agregado ela serve, ou que serve a vários;
- confira os achados do script nela (`AR-13`, `AR-19`, `AR-21`, `AR-26`): eles valem como os de um adaptador de agregado;
- leia o que o script não entende: entidade ou regra de negócio declarada dentro do backend (um `model/` em uma pasta de adaptadores), exceção usada como fluxo, classe base do pacote legado.

Confira também se controllers, providers, filas e workers estão na pasta do agregado a que servem, e se o que está em `app/` serve mesmo a mais de um agregado (4.1).

Uma área que nenhuma refatoração assumiu é divergência, mesmo com todos os agregados em zero.

## Exemplo de relatório

```markdown
**Veredito:** conforme com ressalvas. 4 divergências em `pedido`, todas no domínio.

## Divergências

| Regra | Seção | Local | O que está errado |
| --- | --- | --- | --- |
| AR-15 | 4.8 | `use-case/fechar-pedido.use-case.ts:21` (3 ocorrências no agregado) | Dependência `estoqueRepository` guarda `ConsultarEstoqueQuery` |
| AR-18 | 4.9 | `test/pedido/use-case/criar-pedido.use-case.test.ts:14` | Repositório simulado com objeto literal |
| J-02 | 4.7 | `use-case/reabrir-pedido.use-case.ts:48` | O DTO gravado é montado à mão, sem passar por `Pedido.toDTO` |
| J-04 | 4.6 | `service/lojas-acessiveis.service.ts:9` | O serviço consulta portas, mas só `listar-pedidos` o usa |

## Falsos positivos descartados

- AR-09 em `provider/pedido.repository.ts:14`: `obterProximoNumero` reserva o número, então é escrita.

## Não verificado

- Adaptadores do backend: a pasta não foi informada.

## Validação

| Comando | Resultado |
| --- | --- |
| `npm run build -w @namespace/vendas` | passou |
| `npm test -w @namespace/vendas` | 42 suítes, 310 testes |
```
