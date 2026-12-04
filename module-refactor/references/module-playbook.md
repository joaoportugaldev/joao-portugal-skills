# Playbook de refatoração de módulo

Os exemplos usam um módulo `vendas`. Troque pelos nomes do projeto.

## 1. Levantamento

```bash
node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module vendas
```

O script usa `<backendAppPath>/src/modules/vendas` como pasta do backend. Informe `--backend` quando ela for outra. O fim da saída é o inventário:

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
  controllers
  gateway
```

O script considera agregado toda pasta com `model/` ou `use-case/`. Se o núcleo `app` aparecer como agregado, trate-o como núcleo e refatore-o no fechamento.

## 2. Donos

Dê um dono a cada pasta, no domínio e no backend:

| Situação | Dono |
| --- | --- |
| Pasta com o nome do agregado | O agregado |
| Adaptador que implementa uma porta do agregado em outra pasta (AR-30) | O agregado; o arquivo vai para a pasta dele |
| Pasta técnica direto no módulo, como `controllers/` ou `db/` (AR-30) | Cada arquivo vai para o agregado a que serve |
| Adaptador usado por vários agregados do módulo | `app/` |
| Integração, fila, evento ou worker que serve a um agregado | Esse agregado |
| Integração grande ou que serve a vários agregados | Etapa própria, em uma pasta com o nome da responsabilidade |
| Pasta do backend com o nome canônico novo, enquanto o domínio usa o antigo | O agregado antigo; registre o nome na configuração |
| Código que serve a vários módulos | `shared/` do backend; só mova se ele estiver no módulo por engano |

Para descobrir a quem um arquivo serve, veja qual porta ele implementa e quem o importa. O nome do arquivo não é prova.

### Nome canônico

Quando um ADR já definiu o nome novo e o domínio ainda usa o antigo, a pasta do backend pode usar o novo. Registre a correspondência em `skills.config.json`, para o script aceitá-la:

```json
{
  "version": 1,
  "defaults": {
    "backendAggregateFolders": {
      "vendas": { "pedido": "encomenda" }
    }
  }
}
```

A chave é o caminho do agregado no domínio, e o valor é a pasta no backend. Dois agregados podem apontar para a mesma pasta quando o modelo canônico os une. Não use esta configuração para esconder uma pasta com nome errado: sem um ADR, a pasta é renomeada.

## 3. Plano

Toda linha do inventário com trabalho a fazer pertence a uma etapa:

| Etapa | Cobre | Por quê nessa ordem |
| --- | --- | --- |
| 1 Pedido | `pedido` no domínio; os arquivos dele em `controllers/` no backend | Não depende de agregado pendente |
| 2 Cobrança | `pagamento/cobranca`; `gateway`, que só serve à cobrança | Depende de Pedido |
| 3 Estorno | `pagamento/estorno` | Depende de Cobrança |
| 4 Fechamento | `app` no domínio e no backend, `package.json`, sobras | Por último |

`cliente` já está em zero e não vira etapa.

Ordem:

1. Agregados que não dependem de outro ainda não refatorado.
2. Agregados que dependem deles. Se dois dependem um do outro, comece pelo que tem menos consumidores.
3. Áreas sem agregado, depois dos agregados que elas chamam.
4. Fechamento.

## 4. Pastas do backend, antes e depois

A regra está na seção 4.1 de `skills-standards.md`. Um módulo com as pastas técnicas na raiz fica assim:

```text
Antes                                      Depois
vendas/                                    vendas/
├── controllers/                           ├── pedido/
│   ├── pedido.controller.ts               │   ├── controllers/
│   └── cobranca.controller.ts             │   │   └── pedido.controller.ts
├── db/                                    │   └── db/
│   ├── pedido.repository.knex.ts          │       ├── pedido.repository.knex.ts
│   ├── pedido.mapper.ts                   │       └── pedido.mapper.ts
│   └── cobranca.repository.knex.ts        ├── pagamento/
├── gateway/                               │   └── cobranca/
│   └── gateway-api.ts                     │       ├── controllers/
└── providers/                             │       │   └── cobranca.controller.ts
    └── consulta-estoque.provider.ts       │       ├── db/
                                           │       │   └── cobranca.repository.knex.ts
                                           │       └── providers/
                                           │           └── gateway-api.provider.ts
                                           └── app/
                                               └── providers/
                                                   └── consulta-estoque.provider.ts
```

`consulta-estoque` foi para `app/` porque Pedido e Cobrança a usam. `gateway` foi para Cobrança, seu único consumidor.

Para mover os arquivos de um agregado:

1. Mova com `git mv`, sem editar o conteúdo.
2. Corrija os imports, os `index.ts` e a composição.
3. Procure o caminho antigo **como texto** no repositório inteiro, e não só nos imports.
4. Rode o build e os testes do backend e confira se a contagem de AR-30 caiu.
5. Só então comece a refatorar o conteúdo.

## 5. Fechamento

1. Remova do `package.json` do pacote o pacote legado e os outros módulos de negócio, e atualize o lockfile. A regra AR-29 aponta exatamente o que sai. Não remova mais nada: os pacotes de configuração do monorepo (TypeScript, ESLint, Jest) são ferramenta e ficam, com o `extends` que aponta para eles.
2. Refatore o núcleo do módulo (`app`), no domínio e no backend.
3. Confira os barrels (`index.ts`), os `exports` do pacote, a entrada de testes e os aliases de caminho. Remova exports que ninguém importa, classes mantidas só para preservar um nome antigo e pontes temporárias criadas nas etapas.
4. Rode o script do módulo inteiro. O aceite é zero achados.
5. Faça o roteiro de julgamento nos agregados e nas áreas sem agregado.
6. Repita a linha de base e compare.

## 6. Armadilhas conhecidas

- **Zero nos agregados, módulo fora do padrão.** Todos os agregados estão em zero e uma integração que só existe no backend ainda usa o pacote legado. O aceite é o do módulo inteiro, e não a soma dos agregados.
- **Caminho escrito fora do TypeScript.** O caminho de um worker aparece no gerenciador de processos, no Compose, em scripts do `package.json`, no registro de workers e em testes. O build passa, e o processo não sobe em produção. Procure o caminho antigo como texto, inclusive o do arquivo compilado.
- **Mover muda o nome do arquivo, não o da fila.** Nomes de filas, jobs, rotas e tabelas são contratos. Eles continuam iguais quando o arquivo muda de pasta.
- **`app/` vira depósito.** Um adaptador com um único consumidor fica no agregado. Ele só vai para `app/` quando o segundo agregado o usa.
- **Nome canônico corrigido por engano.** Uma pasta do backend tem nome diferente do domínio porque um ADR definiu o nome novo. Renomeá-la para o nome antigo desfaz uma decisão. Leia os ADRs antes.
- **Etapa tardia que suja uma etapa pronta.** Uma porta renomeada na etapa 3 cria um achado no agregado da etapa 1. Por isso o script do módulo inteiro roda ao fim de cada etapa.
- **Teste que ficou para trás.** Os testes do backend que espelham a pasta do módulo são movidos junto com o arquivo testado.
