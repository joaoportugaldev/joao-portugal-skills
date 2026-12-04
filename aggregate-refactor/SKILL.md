---
name: aggregate-refactor
description: >-
  Refatore um agregado existente (domínio, adaptadores do backend, integrações e os consumidores afetados, incluindo frontend e SDK), até seguir os padrões de skills-standards.md, em fatias pequenas e validadas, preservando o comportamento. Use quando o pedido envolver "refatorar o agregado", "migrar o agregado para o padrão", "adequar o agregado", "tirar a facade", ou corrigir o resultado da revisão de um agregado com muitas divergências. Para o módulo inteiro, use module-refactor. Para criar um agregado novo, use module-aggregate. Para só apontar divergências, use aggregate-review.
---

# Aggregate Refactor

## Overview

Leve um agregado do padrão antigo ao padrão de [skills-standards.md](../skills-standards.md) sem mudar o que ele faz. Esta skill orquestra: ela define a ordem do trabalho, o tamanho das fatias e o critério de aceite. As regras de cada peça continuam nas skills `module-*` e `backend-*`, e a verificação é feita com [aggregate-review](../aggregate-review/SKILL.md).

O trabalho termina quando o script de `aggregate-review` devolve zero achados, o roteiro de julgamento não tem divergência aberta e todos os testes que passavam antes continuam passando.

Quando o pedido é o módulo inteiro, use [module-refactor](../module-refactor/SKILL.md), que chama esta skill para cada agregado.

## Entradas

- Pacote de domínio e nome do agregado.
- Pasta dos adaptadores do backend desse agregado. Se não for informada, procure-a pelo nome do agregado na pasta do módulo no backend.
- Consumidores conhecidos (frontend, SDK, workers, outros agregados). Se não forem informados, descubra-os no inventário.

## O que pertence ao agregado

A refatoração de um agregado cobre tudo isto, e o aceite vale para tudo isto:

- o domínio em `src/<agregado>/` e os testes em `test/<agregado>/`;
- os adaptadores na pasta do agregado no backend: controllers, repositórios, consultas, mappers, providers, filas e workers;
- o código do backend que só existe para servir a esse agregado e mora em outra pasta: integração com serviço externo, processamento de eventos, webhooks, filas. Ele não tem pasta em `src/`, então nenhum inventário de agregados o lista: procure-o pelos imports do agregado e entre com ele na fatia 6;
- os imports do pacote legado em todos esses arquivos, que saem na mesma refatoração.

Código do backend que serve a vários agregados não é de nenhum deles: anote-o como fora do escopo. Quem cuida dele é `module-refactor`.

Os adaptadores do agregado terminam na pasta dele no backend, com a estrutura da seção 4.1 de `skills-standards.md`. Se hoje estão em outra pasta, são movidos na fatia 6.

## Princípios

- **O padrão vence a preservação.** Quando uma regra de `skills-standards.md` define como algo deve ficar, aplique a regra, mesmo que isso mude um contrato público (resposta HTTP, código de erro, nome exportado), e ajuste os consumidores na mesma refatoração. Não proponha manter o formato antigo como "exceção arquitetural".
- **Comportamento preservado no que o padrão não cobre.** Regras de negócio, permissões, rotas e dados persistidos não mudam por iniciativa sua.
- **Vá até o fim.** O modo padrão é executar todas as fatias até o aceite final, sem pausas para aprovação. Decisões já respondidas por uma regra são aplicadas e registradas, não perguntadas. Só pare nos casos de "Quando parar e perguntar".
- **Uma fatia de cada vez.** Cada fatia compila, passa nos testes e é verificada antes da próxima começar. Não acumule várias fatias sem validar.
- **Critério de aceite objetivo.** Ao fim de cada fatia, rode o script de `aggregate-review` e compare o número de achados com o da fatia anterior: ele só pode cair.
- **Sem refatoração oportunista.** Outros agregados só mudam onde consomem o que mudou neste. Anote o que encontrar fora do escopo; não corrija.
- **Quem tocou, confere.** Uma mudança feita em outro agregado para acompanhar um contrato (uma porta renomeada, um tipo trocado) pode criar um achado nele. Rode o script nos agregados que você tocou e não deixe a contagem deles subir.
- **Nada de sobra.** Pasta que ficou vazia é apagada na fatia que a esvaziou. Import do pacote legado sai do domínio e dos adaptadores, não só do `package.json`.
- **Testes migram junto.** O teste de um arquivo é ajustado na mesma fatia que o arquivo. Nenhum teste é apagado para a fatia passar.

## Workflow

Leia [refactor-playbook.md](references/refactor-playbook.md) antes de começar. Ele tem o modelo de inventário, a ordem das fatias com o critério de cada uma, as decisões já respondidas pelo padrão e as armadilhas conhecidas.

1. **Linha de base.** Rode o build e os testes do pacote, do backend e dos consumidores, e anote os resultados e as falhas que já existem. Rode o script de `aggregate-review` com `--json` e guarde a contagem de achados por regra. Sem linha de base não é possível distinguir o que você quebrou do que já estava quebrado. Uma falha que já existe e não é do agregado é anotada e não impede o trabalho.
2. **Inventário.** Liste casos de uso, portas, DTOs, serviços, erros, adaptadores, rotas, consumidores e testes do agregado, e classifique cada contrato como interno ou público (usado fora do pacote ou exposto por HTTP).
3. **Decisões.** Para cada ponto em que a refatoração muda um contrato público ou um comportamento, procure a regra em `skills-standards.md` e na tabela "Decisões já respondidas pelo padrão" do playbook. Se a regra existe, aplique-a e anote no registro de decisões. Só o que nenhuma regra responde vai para o usuário.
4. **Plano em fatias.** Monte as fatias na ordem do playbook, adaptando ao tamanho do agregado. Quando o projeto usa OpenSpec, registre a mudança com `openspec-propose`: o inventário e o registro de decisões vão para o `design.md`, as fatias para o `tasks.md` e os critérios de aceite para o fim do `tasks.md`. Depois de registrar, siga para a execução sem esperar aprovação, a menos que o usuário tenha pedido para aprovar o plano antes.
5. **Execução.** Para cada fatia: implemente seguindo a skill da peça (`module-entity`, `module-dto`, `module-repository`, `module-query-cqrs`, `module-use-case`, `module-domain-service`, `backend-controller`, `backend-provider`), ajuste os testes, rode a validação da fatia e o script de `aggregate-review`, e registre o resultado. Ao terminar uma fatia, comece a próxima; um resumo da fatia não é motivo para parar.
6. **Consumidores.** Ajuste frontend, SDK, workers e outros agregados onde eles consomem contratos que mudaram. No frontend, limite-se ao necessário para acompanhar o contrato (tipos, nomes importados, formato de resposta e tratamento de erro); não reorganize o módulo de frontend.
7. **Aceite final.** Faça a revisão completa com `aggregate-review` (script e roteiro de julgamento), rode o script também nos agregados que você tocou como consumidores, rode todos os comandos da linha de base de novo e compare. Relate o que mudou, o registro de decisões, o que não foi validado e as divergências fora do escopo que você anotou.

## Quando parar e perguntar

Pare somente nestes casos. Em todos os outros, decida pela regra, registre e continue.

- **Nenhuma regra responde.** A mudança afeta contrato público ou comportamento, e nem `skills-standards.md` nem o playbook dizem como deve ficar.
- **Duas regras se contradizem** para o caso em questão.
- **Risco para dados já gravados.** A mudança exigiria migrar, converter ou descartar dados persistidos.
- **Regra de negócio teria que mudar.** Aplicar o padrão alteraria quem pode fazer o quê, um cálculo ou uma validação de negócio.
- **Um teste só passa se a asserção for enfraquecida ou removida**, e a asserção não verifica algo que o padrão mandou mudar.

Não são motivo para parar: mudar o formato de uma resposta HTTP porque o padrão manda, trocar um identificador legado pelo `Id` do pacote compartilhado, renomear um tipo para o nome que o padrão exige, uma falha que já existia na linha de base e não é do agregado.

## References

- [refactor-playbook.md](references/refactor-playbook.md): inventário, ordem das fatias, critério de aceite e armadilhas.
- [aggregate-review](../aggregate-review/SKILL.md): verificação de cada fatia e do resultado final.
- [skills-standards.md](../skills-standards.md): fonte das regras.

## Global Standards

Siga as convenções de `../skills-standards.md`. Responda no idioma do projeto consumidor e use o vocabulário do domínio.
