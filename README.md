# joao-portugal-skills

Coleção de skills para agentes de IA com foco em **Domain-Driven Design (DDD)** e **Clean Architecture**, pensada para padronizar a arquitetura e a forma de implementação em múltiplos projetos.

Este repositório foi desenhado para ser reutilizado como **Git submodule** em outros repositórios, permitindo compartilhar a mesma base de skills entre times e produtos.

## Propósito

O objetivo é oferecer um conjunto de instruções reutilizáveis para agentes que cubra, de ponta a ponta:

- bootstrap do projeto e setup de monorepo com **TurboRepo**;
- modelagem de domínio com **Entidades**, **Value Objects** e **Domain Services**;
- camada de aplicação com **Use Cases**, **DTOs** e **Controllers**;
- persistência e integração com **Prisma**;
- leitura com **CQRS (Query side)**;
- padronização de nomenclatura e estrutura de código.

## Pilares Arquiteturais

As skills deste repositório seguem estes pilares:

- **Domain-Driven Design (DDD)**
- **Clean Architecture**
- **Separation of Concerns** entre domínio, aplicação, interface e infraestrutura
- **Padronização de contratos e nomenclatura** para previsibilidade do código
- **Reuso de decisões arquiteturais** em múltiplos repositórios

## Estrutura de Skills

Principais skills disponíveis neste repositório:

- `config-project`: inicialização de monorepo com TurboRepo (web + backend)
- `config-new-module`, `config-shared-core` e `config-shared-frontend`: scaffolding de módulos/pacotes e shell web compartilhado
- `config-prisma`: setup inicial e padronização de Prisma no backend
- `module-entity`: modelagem de entidades de domínio
- `module-value-object`: criação de objetos de valor
- `module-domain-service`: regras de domínio transversais
- `module-use-case`: orquestração de regras de aplicação
- `module-dto`: contratos de entrada/saída e projeções
- `module-repository`: contratos e implementações de persistência
- `backend-prisma-data`: schema/migrações/adapters Prisma
- `module-query-cqrs`: consultas de leitura no padrão CQRS
- `backend-controller`: camada HTTP/NestJS
- `aggregate-review`: revisão de um agregado, ou do módulo inteiro, contra os padrões, com script de checagens e roteiro de julgamento (somente leitura)
- `aggregate-refactor`: refatoração de um agregado existente até o padrão, em fatias validadas pela `aggregate-review`
- `module-refactor`: refatoração de um módulo inteiro, no domínio e no backend, um agregado por vez com a `aggregate-refactor`

Skills de documentação:

- `to-adr`: cria ou atualiza um registro de decisão arquitetural (ADR)
- `to-prd`: cria ou atualiza um documento de requisitos de produto (PRD)
- `organize-docs`: cria ou ajusta a estrutura de documentação do projeto (`AGENTS.md`, contextos, `docs/`)

Também existem skills utilitárias para fluxo OpenSpec:

- `openspec-propose`
- `openspec-explore`
- `openspec-apply-change`
- `openspec-archive-change`

## Como usar como submódulo

O padrão é instalar em `.agents/skills`, a pasta que os agentes de IA têm em comum (Codex e outros). O Claude Code
procura as skills em `.claude/skills` e as instruções em `CLAUDE.md`, então ele recebe uma referência para as mesmas
fontes. Assim há **uma cópia só** das skills e das instruções:

```text
.agents/skills/            este repositório, como submódulo
.claude/skills             link simbólico para ../.agents/skills
AGENTS.md                  instruções do projeto (fonte única)
CLAUDE.md                  uma linha: @AGENTS.md
```

### Pelo Poiesis Kit

Com o projeto ativo, abra **Ferramentas › Skills do projeto** e clique em **Instalar**. Ele cria o submódulo, o link e o
`CLAUDE.md` e faz um commit só com esses arquivos. O mesmo botão atualiza as skills quando há versão nova.

### Pela linha de comando

Na raiz do projeto:

```bash
# 1. as skills
git submodule add https://github.com/joaoportugaldev/joao-portugal-skills.git .agents/skills

# 2. a referência para o Claude Code
mkdir -p .claude
ln -s ../.agents/skills .claude/skills
[ -e CLAUDE.md ] || echo '@AGENTS.md' > CLAUDE.md

# 3. o commit (-f porque alguns projetos ignoram .claude/ no git)
git add -f .gitmodules .agents/skills .claude/skills CLAUDE.md
git commit -m "chore(skills): instalar as skills via submódulo Git"
```

- O link e o `CLAUDE.md` são versionados no **projeto consumidor**: um submódulo não cria arquivos fora da própria pasta.
- O passo do `CLAUDE.md` pressupõe que o projeto tem um `AGENTS.md`. Se o projeto já tem um `CLAUDE.md` próprio,
  acrescente nele a linha `@AGENTS.md`.
- Se `.claude/skills` já existe como pasta, mova o conteúdo dela antes de criar o link.
- No Windows, links simbólicos no git exigem o modo de desenvolvedor e `git config core.symlinks true`.

### Depois de clonar um projeto que já usa as skills

```bash
git submodule update --init --recursive
```

## Atualizar skills no projeto consumidor

Para atualizar o ponteiro do submódulo para a versão mais recente:

```bash
cd .agents/skills
git checkout main
git pull origin main
cd -

git add .agents/skills
git commit -m "chore(skills): atualizar as skills"
```

O link `.claude/skills` acompanha sozinho, porque aponta para a mesma pasta.

## Como contribuir com novas skills (a partir de outro projeto)

É possível evoluir as skills diretamente do repositório consumidor (onde o submódulo está instalado):

1. Entrar na pasta do submódulo.
2. Criar uma branch no repositório de skills.
3. Implementar/ajustar as skills.
4. Commitar e enviar para o remoto do repositório de skills.
5. Abrir PR e fazer merge.
6. Voltar ao projeto consumidor e atualizar o ponteiro do submódulo.

Exemplo:

```bash
cd .agents/skills
git checkout -b feat/nova-skill-ou-ajuste
# editar arquivos...
git add .
git commit -m "feat(skill): adiciona nova skill"
git push -u origin feat/nova-skill-ou-ajuste

# depois do merge no repo de skills
cd .agents/skills
git checkout main
git pull origin main
cd -
git add .agents/skills
git commit -m "chore(skills): aponta para nova versão"
```

## Configuração de namespace e padrões

A configuração é **do projeto consumidor**, não deste repositório de skills. Crie `skills.config.json` na raiz do
monorepo que usa as skills (modelo em `.env/skills.config.example.json`). Ordem de busca: raiz do projeto, depois
`.env/` do projeto. O diretório onde este repositório é montado nunca é consultado. Override local (gitignored):
`skills.config.local.json` no mesmo diretório. Precedência do namespace: `--scope` > `PROJECT_NAMESPACE`/`SKILLS_NAMESPACE` > local > versionado.

Nenhum namespace de projeto real deve ser versionado neste repositório; use placeholders (`@namespace`, `@my-org`).

Nos comandos documentados, `<SKILLS_DIR>` representa o diretório onde este repositório está montado no projeto
(`.agents/skills`, no padrão acima). Os scripts resolvem o próprio caminho
em runtime e funcionam em qualquer local.

Parâmetros principais disponíveis hoje:

- `namespace`: namespace dos packages do projeto (ex.: `@my-org`). Não se aplica ao shared, cujo nome é fixo: `@poiesis/shared`
- `sharedModulePath`: caminho relativo completo do módulo shared (ex.: `packages/shared`, `packages/common-shared`)
- `sharedSubmoduleUrl`: URL Git do submódulo shared (default: `https://github.com/joaoportugaldev/shared.git`)
- `frontendAppPath`: caminho relativo completo da app frontend (ex.: `apps/frontend`, `applications/front`)
- `backendAppPath`: caminho relativo completo da app backend (ex.: `apps/backend`, `services/api`)
- `backendAggregateFolders`: por módulo, a pasta do agregado no backend quando ela usa um nome canônico diferente do nome no domínio (ex.: `{ "vendas": { "pedido": "encomenda" } }`)
- `frontendPort`: porta padrão da app frontend
- `backendPort`: porta padrão da app backend
- `frontendApiUrlEnvVar`: nome da env var de URL de API no frontend
- `backendPortEnvVar`: nome da env var de porta no backend

Convenção global de nomenclatura e padrões gerais:

- `<SKILLS_DIR>/skills-standards.md`

## Benefícios esperados

- consistência arquitetural entre projetos;
- menor tempo de setup e implementação;
- redução de divergências de naming e organização;
- evolução centralizada das práticas de DDD + Clean Architecture.