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
| 6 | Adaptadores do backend | Mapper só com `toTable(dto)` e `toDTO(row)`. Repositório e consultas devolvem `Result`, registram a causa de cada exceção e não montam entidade nem decidem regra. Classe com o nome da porta mais a tecnologia. | `module-repository`, `module-query-cqrs`, `backend-provider` | AR-19 a AR-22 zerados; AR-23 zerado nos dublês; AR-13 zerado nos adaptadores |
| 7 | Composição e controller | Casos de uso construídos na raiz de composição e injetados direto. Sai a Facade. Controller só converte requisição e resposta. | `backend-controller` | Nenhuma Facade ou classe intermediária; rotas respondem como antes |
| 8 | Consumidores | Frontend, SDK, workers e outros agregados acompanham os contratos que mudaram. | as do consumidor | Build e testes dos consumidores passam |
| 9 | Aceite final | Revisão completa com `aggregate-review` e repetição da linha de base. | `aggregate-review` | Zero achados, roteiro de julgamento sem divergência aberta, linha de base igual ou melhor |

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
- **Renomeação em massa.** Ao renomear um tipo cujo nome novo já pertence a outro tipo, faça em três passos com um nome intermediário, e confira os arquivos de documentação e de especificação junto com o código.

## 7. Relatório final

Entregue, nesta ordem:

1. O que o agregado passou a ser, em uma ou duas frases, e o resultado do aceite (achados antes e depois).
2. Mudanças de comportamento, se houve, cada uma com a decisão que a autorizou.
3. A tabela de validação: os comandos da linha de base, com o resultado antes e depois.
4. O que não foi validado.
5. Divergências fora do escopo que você anotou (outros agregados, falhas que já existiam).
