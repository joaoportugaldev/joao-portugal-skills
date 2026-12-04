---
name: aggregate-review
description: >-
  Revise um agregado (domínio, testes e adaptadores do backend) contra os padrões arquiteturais de skills-standards.md e produza um relatório de divergências, sem alterar código. Use quando o pedido envolver "revisar o agregado", "o agregado está no padrão?", "auditar a arquitetura", "checar conformidade", conferir o resultado de uma refatoração ou validar o critério de aceite de uma fatia. Não use para revisar um diff qualquer em busca de bugs.
---

# Aggregate Review

## Overview

Verifique se um agregado segue o padrão definido em [skills-standards.md](../skills-standards.md) e nas skills `module-*` e `backend-*`. A revisão tem duas camadas: um script com as checagens determinísticas e um roteiro com as checagens que exigem leitura e julgamento. A skill é somente de leitura: ela relata divergências e não corrige nada.

## Entradas

- Pacote de domínio e nome do agregado (por exemplo, pacote `vendas`, agregado `pedido`). Quando o pedido é o módulo inteiro, só o pacote.
- Pasta dos adaptadores do backend desse agregado, quando existir. Sem ela, a revisão cobre só domínio e testes; diga isso no relatório.

Se o usuário não informar a pasta do backend, procure-a pelo nome do agregado na aplicação de backend antes de perguntar.

## Workflow

1. Leia [skills-standards.md](../skills-standards.md), seções 4.1 a 4.10. Elas são a fonte das regras; esta skill não as redefine.
2. Rode o script na raiz do projeto:

   ```bash
   node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module vendas --aggregate pedido --backend apps/backend/src/modules/vendas/pedido
   ```

   Quando a pasta do backend é dividida com outro agregado (os adaptadores de `item-pedido` dentro de `pedido/`, por exemplo), acrescente `--backend-match item-pedido`: só os arquivos cujo caminho contém esse trecho são verificados. Sem isso, os achados do outro agregado entram na conta. Confira no relatório se algum adaptador do agregado tem nome sem o trecho e ficou de fora.

   Ele lista os achados por regra (`AR-01` a `AR-30`), com arquivo e linha, e termina com código 1 quando há achados. Use `--json` para processar a saída. Quando o pacote legado do projeto não tem `legacy` no nome, informe-o com `--legacy <pacote>`.

   Para revisar o módulo inteiro, omita `--aggregate`:

   ```bash
   node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module vendas --backend apps/backend/src/modules/vendas
   ```

   Nesse modo o script descobre os agregados (pastas com `model/` ou `use-case/`), verifica todos, percorre a pasta inteira do módulo no backend e confere o `package.json` do pacote. No fim ele mostra a contagem por agregado, os achados fora de agregado e as áreas que não pertencem a nenhum agregado (núcleo do módulo no domínio; integrações, eventos, filas e workers no backend). Sem `--backend`, ele usa `<backendAppPath>/src/modules/<módulo>` da configuração das skills.

   Quando a pasta do agregado no backend usa um nome canônico diferente do nome no domínio, o projeto registra a correspondência em `backendAggregateFolders`, no `skills.config.json`. Confira se existe um ADR que sustente cada correspondência.
3. Confira cada achado do script abrindo o arquivo. O script usa expressões regulares: descarte os falsos positivos e diga quais descartou e por quê.
4. Faça as checagens de julgamento de [review-checklist.md](references/review-checklist.md). Elas cobrem o que o script não enxerga, como regra de negócio no lugar errado.
5. Rode o build e os testes do pacote e, se houver, os testes de arquitetura do projeto. Uma revisão que só lê o código não prova que ele funciona.
6. Entregue o relatório no formato abaixo. Não edite arquivos. Se o usuário quiser as correções, elas são outra tarefa.

## Relatório

Comece pelo veredito em uma frase: conforme, conforme com ressalvas, ou não conforme, e quantas divergências há. Depois:

- **Divergências**: uma tabela com regra (`AR-xx` ou o item do roteiro), seção de `skills-standards.md`, arquivo e linha, e o que está errado. Agrupe achados repetidos da mesma regra em uma linha com a contagem e um exemplo.
- **Falsos positivos descartados**: achados do script que você conferiu e não são divergência, com o motivo.
- **Não verificado**: o que ficou de fora (backend sem pasta informada, testes que não rodaram, checagem que dependia de decisão de produto).
- **Validação**: comandos executados e resultado de cada um.

Separe o que é divergência de regra escrita do que é opinião sua. Uma sugestão que nenhuma regra exige vai em uma seção própria, marcada como sugestão.

## Limites

- A skill avalia aderência ao padrão, não corretude de negócio. Ela não substitui revisão de bugs nem testes.
- Um agregado ainda no padrão antigo gera dezenas de achados. Nesse caso, resuma por regra e recomende a refatoração (`aggregate-refactor` para um agregado, `module-refactor` para o módulo), em vez de listar linha por linha.
- Quando uma regra de `skills-standards.md` parecer errada para o caso, relate o conflito. Não ignore a regra nem a reinterprete.

## References

- [review-checklist.md](references/review-checklist.md): checagens de julgamento, tabela das regras do script e exemplos de achado.
- [skills-standards.md](../skills-standards.md): fonte das regras.

## Global Standards

Siga as convenções de `../skills-standards.md`. Responda no idioma do projeto consumidor e use o vocabulário do domínio.
