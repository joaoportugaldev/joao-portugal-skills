# Playbook de refatoração de agregado

Os exemplos usam um pacote `vendas` com o agregado `pedido`. Troque pelos nomes do projeto.

## 1. Linha de base

Rode e anote o resultado de cada comando antes de tocar no código:

```bash
npm run build -w @namespace/vendas
npm test -w @namespace/vendas
npm run build -w backend
npm run test:unit -w backend
node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module vendas --aggregate pedido --backend apps/backend/src/modules/vendas/pedido --json
```

Inclua os testes de arquitetura, de integração e dos consumidores (frontend, SDK) quando o projeto tiver. Registre assim:

| Comando | Resultado antes |
| --- | --- |
| Build de `vendas` | passou |
| Testes de `vendas` | 61 suítes, 480 testes |
| Testes unitários do backend | 140 suítes, 790 testes; 1 falha já existente em `relatorio.unit.test.ts` |
| `aggregate-review` | 86 achados (AR-03: 25, AR-06: 14, AR-13: 15, ...) |

Uma falha que já existe é registrada com o nome do teste. Ela não é corrigida nesta refatoração, a menos que o usuário peça.

## 2. Inventário

Preencha uma tabela por tipo de peça. O objetivo é saber o tamanho do trabalho e o que é contrato público.

| Peça | O que levantar |
| --- | --- |
| Casos de uso | Nome, entrada, saída, portas que recebe, quem chama (controller, worker, outro agregado) |
| Portas | Métodos de cada repositório, consulta e provider; quais são leituras e quais são escritas |
| DTOs | Quem produz e quem consome; qual é o DTO da entidade |
| Serviços e utilitários | Regras compartilhadas, funções soltas, conversores |
| Falhas | Classes de erro, `throw`, códigos emitidos e onde são tratados |
| Adaptadores do backend | Repositórios, consultas, mappers, providers; onde montam entidade |
| Rotas HTTP | Método, caminho, formato da resposta de sucesso e de erro |
| Consumidores | Arquivos de frontend, SDK, workers e outros agregados que importam do agregado |
| Backend sem agregado | Integrações externas, eventos, webhooks e filas que só servem a este agregado e moram fora da pasta dele |
| Pacote legado | Cada import do pacote legado no domínio e nos adaptadores, e o que o pacote compartilhado oferece no lugar |
| Testes | Arquivos, o que simulam e como (repositório em memória ou objeto literal) |

Marque como **público** tudo o que é importado fora do pacote ou exposto por HTTP. Um contrato público pode mudar quando o padrão manda (seção 5); o inventário serve para saber quais consumidores ajustar junto.

## 3. Ordem das fatias

A ordem vai de dentro para fora: primeiro o que não tem dependentes, por último o que é visível de fora. Agregados pequenos podem juntar fatias vizinhas; agregados grandes dividem a fatia 4 por grupo de casos de uso.

| # | Fatia | O que faz | Skills | Pronto quando |
| --- | --- | --- | --- | --- |
| 1 | Modelo e falhas | Entidades e objetos de valor com construtor privado, `tryCreate` devolvendo `Result` e `toDTO`. Troca classes de erro e `throw` por códigos em `Result`. | `module-entity`, `module-value-object` | Nenhum `throw` ou classe de erro em `model/`; testes do modelo passam |
| 2 | DTOs e portas | Um DTO por arquivo, DTO principal `<Entidade>DTO`. Repositório com `findById` e comandos recebendo DTO. Cada leitura vira uma consulta que estende `Query`. | `module-dto`, `module-repository`, `module-query-cqrs` | AR-02, AR-04, AR-08, AR-09, AR-11 e AR-14 zerados |
| 3 | Serviços | Regras compartilhadas viram classes `XxxService`. Somem `*.util.ts`, conversores e funções soltas. | `module-domain-service` | AR-01 e AR-07 zerados |
| 4 | Casos de uso | Cada operação vira `XxxUseCase implements UseCase<XxxIn, XxxOut>`, sem `try`/`catch`, lendo pelo repositório ou por consulta e gravando `Entidade.toDTO`. Comece pelos de leitura. | `module-use-case` | AR-03, AR-05, AR-06, AR-10, AR-12 e AR-15 zerados; AR-13 zerado no domínio |
| 5 | Dublês e testes | Repositório em memória e builders em `src/<agregado>/mock/`. Testes espelham `src/` e trocam objetos literais pelo repositório em memória. | `module-use-case`, `module-entity` | AR-16, AR-17 e AR-18 zerados |
| 6 | Adaptadores do backend | Mapper só com `toTable(dto)` e `toDTO(row)`. Repositório e consultas devolvem `Result`, registram a causa de cada exceção e não montam entidade nem decidem regra. Classe com o nome da porta mais a tecnologia. Inclui a integração externa, os eventos e as filas que só servem ao agregado, e a saída do pacote legado desses arquivos. | `module-repository`, `module-query-cqrs`, `backend-provider` | AR-19 a AR-22 e AR-26 zerados; AR-23 zerado nos dublês; AR-13 zerado nos adaptadores |
| 7 | Composição e controller | Casos de uso construídos na raiz de composição e injetados direto. Sai a Facade. Controller só converte requisição e resposta. | `backend-controller` | Nenhuma Facade ou classe intermediária; rotas respondem como antes |
| 8 | Consumidores | Frontend, SDK, workers e outros agregados acompanham os contratos que mudaram. | as do consumidor | Build e testes dos consumidores passam; o script não acusa achado novo nos agregados tocados |
| 9 | Aceite final | Revisão completa com `aggregate-review` e repetição da linha de base. Apaga as pastas que ficaram vazias. | `aggregate-review` | Zero achados (inclusive AR-26 e AR-27), roteiro de julgamento sem divergência aberta, linha de base igual ou melhor |

Durante as fatias 1 a 6, a Facade e os exports antigos podem continuar existindo como ponte para os consumidores. Eles só saem na fatia 7 ou 8, quando o último consumidor migrar. Registre cada ponte temporária e a fatia em que ela sai.

Os testes (fatia 5) acompanham cada fatia anterior no que for preciso para continuar passando; a fatia 5 é onde a reorganização da pasta de testes e a troca dos dublês são concluídas.

## 4. Critério de aceite de cada fatia

Ao terminar uma fatia, faça nesta ordem e registre:

1. Build do pacote e do backend.
2. Testes do pacote e testes unitários do backend. O número de testes só cai quando um teste foi movido ou unido, nunca apagado; explique cada diferença.
3. Script de `aggregate-review`. Compare a contagem por regra com a da fatia anterior. Uma regra que subiu precisa de explicação.
4. Busca pelo que a fatia deveria eliminar (por exemplo, o nome da classe de erro removida). O resultado esperado é zero.

Modelo de registro:

| Fatia | Build | Testes do pacote | Backend unitário | Achados | Observação |
| --- | --- | --- | --- | --- | --- |
| Base | ok | 480 | 790 | 86 | |
| 1 Modelo e falhas | ok | 480 | 790 | 71 | AR-06 de 14 para 0 |
| 2 DTOs e portas | ok | 482 | 790 | 44 | Dois testes novos para o DTO principal |

## 5. Decisões

### Decisões já respondidas pelo padrão

Estas situações aparecem em quase toda refatoração. A resposta já existe: aplique, ajuste os consumidores e registre. Não pergunte.

| Situação encontrada | O que fazer | Regra |
| --- | --- | --- |
| O agregado usa uma classe de identificador legada, ou aceita mais de um formato de ID | Usar o `Id` do pacote compartilhado (UUID). Remover os formatos extras e a lógica em volta deles | 4.3 |
| Uma operação devolve, dentro de um erro, dados que o cliente usa para decidir o próximo passo (texto de confirmação esperado, contagem de vínculos, itens que exigem confirmação) | Virar sucesso: `XxxOut` como união discriminada por `status`, resposta HTTP de sucesso com o desfecho no corpo. Ajustar SDK e frontend para ler `status` | 4.4 |
| Erros são classes ou exceções com contexto anexado (valor recusado, nome do caso de uso) | Virar `Result.fail` só com códigos `entidade.motivo`. O corpo do erro HTTP fica enxuto; ajustar os consumidores que liam o contexto | 4.4 |
| Um código de falha não segue o formato `entidade.motivo` | Renomear e atualizar quem o trata (frontend, SDK, testes) | 4.4 |
| O agregado tem tipos próprios de paginação, de resultado ou de contrato de caso de uso | Trocar pelos do pacote compartilhado; o envelope da resposta paginada passa a ser o compartilhado | 4.3 |
| Um tipo público tem nome fora do padrão (`XxxEstadoDTO`, `XxxFiltroDTO`, entrada de consulta sem `In`) | Renomear e atualizar todos os importadores | 4.2, 4.7 |
| O acesso passa por uma Facade | Remover a Facade; injetar os casos de uso direto no controller, worker ou adaptador | 4.5 |
| O repositório mistura leituras e escritas, ou devolve a entidade | `findById` e comandos com DTO; demais leituras viram consultas | 4.7 |
| Uma consulta ou repositório do backend decide uma regra | Mover a decisão para o domínio; a consulta devolve dados | 4.7 |
| Dois pedidos simultâneos poderiam quebrar uma regra de unicidade, e o banco não tem a restrição | Manter a checagem só no caso de uso, como já era. Não repetir a checagem no adaptador nem travar a tabela. Anotar a falta do índice no relatório final | 4.7 |
| O adaptador antigo deixava a exceção do banco subir, e agora devolve `Result` | O `catch` registra o erro original e devolve o código | 4.6 |
| A porta do repositório tem `findById`, mas nenhum caso de uso o chama | Manter `findById` na porta, no adaptador e no dublê em memória, com teste. Ele faz parte do contrato padrão | 4.7 |
| A entidade tem `create`, que lança exceção, e a regra proíbe exceção no domínio | Manter `create` e `tryCreate` na entidade. Trocar para `tryCreate` só as chamadas dentro de casos de uso, serviços e métodos de entidade do agregado. Não remover `create` nem migrar quem o chama em outros agregados | 4.4 |
| Um arquivo do domínio ou um adaptador importa do pacote legado (classe base, objeto de valor, erro de validação) | Trocar pelo equivalente do pacote compartilhado. Se não existe equivalente, declarar um objeto de valor ou contrato local sobre a base compartilhada, preservando a validação atual, e registrar a lacuna | 4.10 |
| O domínio importa outro módulo de negócio | Declarar uma porta no próprio módulo com só o que ele usa; o backend compõe o adaptador | 4.10 |
| Uma integração externa, um processamento de eventos ou uma fila do backend não segue as regras de adaptador | Aplicar as mesmas regras: sufixo de tipo no arquivo, export nomeado, `Result`, causa registrada, sem pacote legado | 4.10 |
| Um adaptador monta a entidade (do agregado ou de outro) para normalizar dados ou calcular um campo | A consulta devolve o DTO lido. O caso de uso, ou um serviço de domínio quando vários casos de uso repetem o passo, reconstrói a entidade com `tryCreate` | 4.7 |

Se uma dessas mudanças altera o que o frontend ou o SDK recebem, isso faz parte da refatoração: está previsto na fatia de consumidores.

### Decisões que são do usuário

Só o que nenhuma regra responde:

- Uma regra de negócio, permissão ou validação teria que mudar para o padrão ser aplicado.
- A mudança exige migrar ou converter dados já gravados.
- Há duas formas igualmente válidas pelo padrão e a escolha tem efeito visível para o usuário final (por exemplo, o texto de uma mensagem nova).
- O comando do repositório: `create`/`update`/`delete` ou um comando único com revisão esperada. Na dúvida, mantenha o estilo que o agregado já usa e registre.

Apresente cada uma com a situação atual, as opções e a sua recomendação, e continue nas fatias que não dependem da resposta.

### Registro de decisões

Mantenha uma tabela com todas as decisões, perguntadas ou não, no `design.md` da mudança ou no relatório final:

| # | Situação | Decisão | Regra | Consumidores ajustados |
| --- | --- | --- | --- | --- |
| 1 | O domínio aceitava ID hexadecimal de 24 caracteres além de UUID | Passou a usar o `Id` compartilhado; formato extra removido | 4.3 | nenhum |
| 2 | `excluir-pedido` devolvia a contagem de itens vinculados em um erro HTTP 409 | Passou a devolver HTTP 200 com `{ status: "BLOQUEADO", itensVinculados }` | 4.4 | SDK e tela de exclusão |

## 6. Armadilhas conhecidas

- **Validação que some junto com a entidade no adaptador.** Se o repositório antigo montava a entidade antes de gravar, ele também validava o estado. Ao passar a gravar o DTO, confirme que todo caso de uso produz esse DTO com `Entidade.toDTO`; caso contrário, um estado inválido passa a ser gravado.
- **Projeção calculada no adaptador.** Uma listagem que devolvia campos calculados pela entidade passa a devolver o DTO principal, e o caso de uso de leitura calcula a projeção. Confira todos os consumidores da consulta.
- **Revisão contada duas vezes.** Dois métodos da entidade aplicados em sequência podem incrementar a revisão duas vezes. Não corrija o número no DTO à mão; crie um método da entidade para a operação composta.
- **Mensagem da exceção virando código.** `Result.tryAsync` usa a mensagem de uma exceção inesperada como código de falha. Onde o código antigo devolvia um código fixo para qualquer exceção, isso muda o que o cliente recebe: decida e registre.
- **Constantes de erro mortas.** Depois de trocar exceções por códigos, procure cada constante de erro no projeto e apague as que ninguém emite.
- **Teste que passa por coincidência.** Uma comparação com `toEqual` entre dois DTOs diferentes pode passar quando os campos extras são `undefined`. Depois de mudar o tipo de retorno de uma porta, releia as asserções que a usam.
- **Dublê que ninguém recebe.** Ao mudar o construtor de um caso de uso, sobra no teste um `jest.fn()` que não é mais passado a ele, com uma asserção `not.toHaveBeenCalled()` que passa sempre. Remova os dois.
- **Tipos estruturais.** O TypeScript aceita uma entidade onde a porta espera o DTO, se a entidade tiver os mesmos campos. O compilador não avisa; o script de `aggregate-review` e a revisão avisam.
- **Exceção que desaparece.** Ao trocar `throw` por `Result` no adaptador, um `catch {` vazio apaga a causa do erro: o cliente recebe um código e o log fica sem nada. Todo `catch` de adaptador nomeia o erro e o registra.
- **Proteger concorrência no lugar errado.** Ao ver que a checagem de duplicidade do caso de uso não protege contra dois pedidos simultâneos, a tentação é repeti-la no repositório, dentro de uma transação com trava. Isso duplica a regra. A proteção é um índice do banco; se ele não existe, a refatoração não o cria por conta própria: mantém o comportamento anterior e relata a lacuna.
- **Remover proteção que já existia.** Uma escrita que confere o estado das próprias linhas antes de gravar ou apagar (revisão esperada, `FOR UPDATE` nas linhas a apagar) não é regra duplicada; é proteção contra alteração concorrente. Se o adaptador antigo já fazia isso, mantenha e só troque a exceção por um código de falha.
- **Dublê com o contrato antigo.** O repositório em memória ganha os métodos novos da porta, mas os antigos continuam lá e os testes seguem usando. Remova os métodos que a porta não tem mais e troque os testes para a porta ou para o dublê da consulta.
- **Sobras fora da pasta espelhada.** Testes antigos do agregado em pastas genéricas (`test/data/`, `test/model/`, raiz de `test/`) não são vistos pelo script. Procure pelo nome do agregado em toda a pasta `test/` e mova ou apague o que sobrou.
- **Constantes e tipos sem lugar.** Ao desfazer uma pasta `constants/` ou `types/`, a saída não é uma subpasta nova (`model/tabelas/`). Cada arquivo vai direto para `model/` com sufixo de tipo: `tabela-precos.constant.ts`, `codigo-componente.type.ts`.
- **Formatação fora do escopo.** Ao trocar uma chamada em um arquivo consumidor, altere só as linhas da chamada. Não reformate o resto do arquivo.
- **Pasta de backend dividida.** Quando os adaptadores do agregado ficam na pasta de outro, rode o script com `--backend-match <agregado>` para medir só os arquivos dele. Não corrija os achados do agregado vizinho: eles são outra refatoração.
- **Registro com código de um só chamador.** Ao registrar a causa de um erro em um adaptador usado por vários casos de uso, a mensagem do registro nomeia o adaptador, não o código de falha de um dos chamadores.
- **`null` e `undefined` no mesmo campo.** O mapper devolve um campo vazio no mesmo formato que `Entidade.toDTO` (se a entidade normaliza para `null`, o mapper devolve `null`). Assim o DTO lido do banco e o DTO produzido pela entidade são iguais.
- **Evidência versionada.** Saída bruta de comando (lista de testes, erros de tipo) usada para comparar antes e depois fica fora do repositório. No documento da fatia entra só o resumo: quantos testes, quais falhas.
- **Porta renomeada, dependência com o nome antigo.** Ao renomear uma porta (`ProvedorAssinatura` para `ClienteCobrancaProvider`), o tipo muda em todos os casos de uso que a recebem, mas o nome do parâmetro fica. O compilador aceita; a regra AR-15 não. Renomeie o parâmetro junto, inclusive em outros agregados, e rode o script neles.
- **Pasta vazia que ninguém vê.** Ao mover o último arquivo de `adapters/`, `usecases/` ou de uma pasta antiga de testes, a pasta continua no disco. O git não a rastreia, então ela não aparece no diff nem na revisão. A regra AR-27 a encontra; apague-a na mesma fatia.
- **Legado que sobrevive no backend.** Tirar o pacote legado do `package.json` do pacote de domínio não o tira dos adaptadores: controller, provider, mapper e o modelo de uma integração continuam importando dele, e o build do backend passa porque o backend ainda o declara. A regra AR-26 cobre o domínio e os adaptadores.
- **Código do backend sem agregado.** Uma integração externa ou um processamento de eventos que só existe no backend não aparece em uma lista de agregados e fica para trás. Na refatoração de um agregado, procure o que ele importa do backend fora da própria pasta; na do módulo, use a lista de áreas sem agregado do script.
- **Isolar demais.** "O módulo só depende do pacote compartilhado" fala de código de negócio. Tirar o pacote de configuração do TypeScript ou do ESLint e copiar as opções para o módulo faz ele divergir dos outros na próxima mudança da base. Eles ficam em `devDependencies` e no `extends`.
- **Renomeação em massa.** Ao renomear um tipo cujo nome novo já pertence a outro tipo, faça em três passos com um nome intermediário, e confira os arquivos de documentação e de especificação junto com o código.

## 7. Módulo inteiro

### Levantamento

```bash
node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module vendas --backend apps/backend/src/modules/vendas
```

O fim da saída é o inventário do módulo:

```text
Agregados
  cliente: 0
  pedido: 86
  pagamento/cobranca: 41
  pagamento/estorno: 12

Achados fora de agregado
  apps/backend/src/modules/vendas/gateway: 38

Áreas do domínio sem agregado (núcleo do módulo, entrada de testes)
  app
  testing

Áreas do backend sem agregado (integrações, eventos, filas, workers)
  app
  gateway
  pagamento/workers
```

### Plano

Monte uma tabela em que toda linha do inventário tem uma etapa:

| Etapa | Cobre | Por quê nessa ordem |
| --- | --- | --- |
| 1 Pedido | `pedido` no domínio e no backend | Não depende de agregado pendente |
| 2 Cobrança | `pagamento/cobranca`; `gateway`, que só serve à cobrança | Depende de Pedido |
| 3 Estorno | `pagamento/estorno`; `pagamento/workers` | Depende de Cobrança |
| 4 Fechamento | `app` no domínio e no backend, `package.json`, sobras | Por último |

`cliente` já está em zero e não vira etapa. `gateway` foi absorvido pela etapa do agregado a que serve; se servisse a Cobrança e a Estorno, seria uma etapa própria depois das duas.

### Fechamento

1. Remova do `package.json` do pacote o pacote legado e os outros módulos de negócio, e atualize o lockfile. O script (AR-29) aponta exatamente o que sai. Não remova mais nada: `@repo/typescript-config`, `@repo/eslint-config` e os demais pacotes de configuração do monorepo são ferramenta, não dependência de negócio.
2. Procure o que nenhuma etapa de agregado olha: o núcleo do módulo, os barrels (`index.ts`), a entrada de testes, aliases de caminho, exports que ninguém importa.
3. Rode o script sem `--aggregate`. O aceite é zero achados no módulo inteiro, todos os agregados em zero e nenhuma área sem etapa dona.
4. Um achado que apareceu em um agregado já entregue (uma etapa posterior mexeu nele) é corrigido aqui.
5. Repita a linha de base de todos os workspaces afetados.

O relatório final do módulo traz a tabela do plano com a contagem de achados antes e depois de cada etapa e as lacunas do pacote compartilhado que viraram contrato local.

## 8. Relatório final

Entregue, nesta ordem:

1. O que o agregado passou a ser, em uma ou duas frases, e o resultado do aceite (achados antes e depois).
2. Mudanças de comportamento, se houve, cada uma com a decisão que a autorizou.
3. A tabela de validação: os comandos da linha de base, com o resultado antes e depois.
4. O que não foi validado.
5. Divergências fora do escopo que você anotou (outros agregados, falhas que já existiam).
