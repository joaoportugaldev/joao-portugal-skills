<!--
Modelo canônico para registros de decisão arquitetural.

Regras:
- Escrever integralmente em português, inclusive título, seções e nome do arquivo.
- Usar `docs/adrs/<modulo>/adr-<modulo>-<nome-em-portugues>.md` ou `docs/adrs/shared/adr-shared-<nome-em-portugues>.md`. O nome do arquivo sem `.md` é o ID estável.
- Em `Data`, registrar no formato `AAAA-MM-DD` o dia em que a decisão foi registrada pela primeira vez. Não alterar essa data ao ajustar a redação nem ao arquivar o ADR.
- Registrar uma única decisão confirmada.
- Explicar a escolha e seu motivo para um engenheiro júnior, em linguagem direta.
- Separar decisões com responsabilidades ou ciclos distintos em ADRs ligados; remover detalhes de fluxo, histórico de implementação e regras de produto que não expliquem a escolha.
- Preferir um parágrafo curto para a decisão e outro para o motivo; acrescentar detalhes somente quando forem necessários para entender a troca feita.
- Manter apenas Estado, Decisão e Motivo.
- Adicionar Substitui, Pendências ou Referências somente quando indispensáveis.
- Usar `Aceita` somente quando a decisão estiver confirmada.
- Usar `Rascunho` somente por solicitação explícita e declarar os bloqueios.
- Preservar decisões substituídas; não reescrever o histórico.
- Arquivar um ADR somente após os sucessores cobrirem integralmente suas decisões ainda válidas; não usar estado de substituição parcial.
- Não incluir tarefas, planos ou recomendações não confirmadas.
-->

# ADR — <Título>

**ID:** adr-<modulo>-<assunto>

**Data:** <AAAA-MM-DD>

## Estado

Aceita.

## Decisão

<Decisão e limite de aplicação.>

## Motivo

<Razão determinante da escolha.>
