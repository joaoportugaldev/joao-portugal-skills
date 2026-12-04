---
name: module-refactor
description: >-
  Refatore um módulo de negócio inteiro, um agregado por vez, até o pacote de domínio e a pasta do módulo no backend seguirem os padrões de skills-standards.md, preservando o comportamento. Use quando o pedido envolver "refatorar o módulo", "terminar a refatoração do módulo", "deixar o módulo no padrão", "organizar as pastas do módulo no backend" ou "tirar o legado do módulo". Para um único agregado, use aggregate-refactor. Para só apontar divergências, use aggregate-review. Para criar um módulo novo, use config-new-module.
---

# Module Refactor

## Overview

Leve um módulo inteiro ao padrão de [skills-standards.md](../skills-standards.md), nos dois lugares em que ele existe: o pacote de domínio (`modules/<módulo>`) e a pasta do módulo no backend (`<backend>/src/modules/<módulo>`).

Esta skill decide o que só se decide olhando o módulo todo: o que existe, quem é dono de cada pasta, em que ordem refatorar e quando o módulo está pronto. O trabalho dentro de cada agregado é de [aggregate-refactor](../aggregate-refactor/SKILL.md), e a verificação é de [aggregate-review](../aggregate-review/SKILL.md).

## Pronto quando

- O script de `aggregate-review`, sem `--aggregate`, devolve **zero achados** no módulo.
- O roteiro de julgamento de `aggregate-review` não tem divergência aberta, inclusive nas áreas sem agregado.
- Toda pasta do domínio e do backend tem um dono.
- Os comandos da linha de base têm resultado igual ou melhor que no início.

Zero achados sozinho não basta: o script lê texto e não enxerga regra de negócio no lugar errado.

## Entradas

- O nome do módulo. Um pedido curto, como "refatore o módulo vendas", é suficiente: o que falta fazer é descoberto no levantamento.
- A pasta do módulo no backend, quando não for `<backendAppPath>/src/modules/<módulo>`.

## Princípios

Valem os princípios de `aggregate-refactor`. Além deles:

- **O levantamento manda.** Não parta de uma lista de agregados informada de memória. O que não aparece na lista, como uma integração que só existe no backend, é o que costuma ficar para trás.
- **Um agregado por vez.** Uma etapa só começa quando a anterior passou no aceite.
- **Mover é uma mudança, reescrever é outra.** Mova os arquivos para a pasta certa sem mudar o conteúdo além dos imports, valide, e só então refatore.
- **Nomes do domínio não mudam aqui.** Trocar um nome antigo pelo canônico envolve banco, API e consumidores. Anote a troca pendente; ela é outra mudança.
- **Os limites dos agregados não mudam aqui.** Unir ou dividir agregados é decisão de negócio. Anote o indício e refatore com os limites atuais.

## Workflow

Leia [module-playbook.md](references/module-playbook.md) antes de começar. Ele tem os modelos do levantamento e do plano, um exemplo de pastas antes e depois e as armadilhas.

1. **Linha de base.** Rode o build e os testes do pacote, do backend e dos consumidores, e anote os resultados e as falhas que já existem.
2. **Levantamento.** Rode o script de `aggregate-review` sem `--aggregate` e guarde a contagem por agregado, os achados fora de agregado e as áreas sem agregado.
3. **Donos.** Dê um dono a cada pasta do domínio e do backend, com a tabela do playbook. Leia os ADRs e o vocabulário do módulo antes de concluir que uma pasta tem o nome errado.
4. **Plano.** Transforme os donos em etapas, na ordem de dependência. Quando o projeto usa OpenSpec, cada etapa é uma change. Siga para a execução sem esperar aprovação, a menos que o usuário tenha pedido para aprovar o plano.
5. **Etapas de agregado.** Execute `aggregate-refactor` do início ao aceite final, um agregado por vez. Ao terminar, rode o script do módulo inteiro: a contagem total só pode cair.
6. **Etapas de área sem agregado.** Aplique as fatias 6 a 9 do [playbook do agregado](../aggregate-refactor/references/refactor-playbook.md), que cobrem adaptadores, composição, consumidores e aceite.
7. **Fechamento.** Limpe o que nenhuma etapa de agregado olha e faça o aceite do módulo, como descrito no playbook. Um achado que reapareceu em um agregado já entregue é corrigido aqui, e não relatado como pendência.
8. **Relatório.** Entregue o plano com a contagem de achados antes e depois de cada etapa, as decisões tomadas, a comparação com a linha de base, o que não foi validado e o que foi anotado como fora do escopo.

## Retomar um módulo já começado

Rode o levantamento de novo. Um agregado em zero não vira etapa, mas continua contando no aceite do módulo. Confira nele só o roteiro de julgamento, no fechamento.

## Quando parar e perguntar

Valem os casos de "Quando parar e perguntar" de `aggregate-refactor`. Nesta skill há mais um: uma pasta tem dois donos possíveis, e a escolha muda qual agregado responde por uma regra de negócio. Continue nas etapas que não dependem da resposta.

## Fora do escopo

- Outros módulos, o frontend e o SDK só mudam onde consomem um contrato que mudou.
- Um módulo que só existe no backend, sem pacote de domínio, não é coberto. Criar o domínio dele é outra tarefa.

## References

- [module-playbook.md](references/module-playbook.md): levantamento, donos, plano, pastas antes e depois, fechamento e armadilhas.
- [aggregate-refactor](../aggregate-refactor/SKILL.md): execução de cada agregado.
- [aggregate-review](../aggregate-review/SKILL.md): verificação de cada etapa e do módulo.
- [skills-standards.md](../skills-standards.md): fonte das regras; a seção 4.1 define as pastas.

## Global Standards

Siga as convenções de `../skills-standards.md`. Responda no idioma do projeto consumidor e use o vocabulário do domínio.
