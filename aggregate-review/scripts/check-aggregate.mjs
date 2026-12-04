#!/usr/bin/env node
// Checagens determinísticas de um agregado contra as regras de `skills-standards.md`.
// Somente leitura: o script lista achados com arquivo e linha e nunca altera arquivos.

import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

const usage = [
  'Um agregado:    node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module <pacote> --aggregate <agregado> [--backend <pasta dos adaptadores>] [--backend-match <trecho do caminho>] [--legacy <pacote,...>] [--json]',
  'Módulo inteiro: node <SKILLS_DIR>/aggregate-review/scripts/check-aggregate.mjs --module <pacote> [--backend <pasta do módulo no backend>] [--legacy <pacote,...>] [--json]',
].join('\n')

// Cada regra aponta para a seção de skills-standards.md que a define.
const RULES = {
  'AR-01': { section: '4.5', title: 'Estrutura de pastas do agregado' },
  'AR-02': { section: '4.2', title: 'Uma declaração por arquivo' },
  'AR-03': { section: '4.2', title: 'Caso de uso implementa UseCase e só declara In/Out' },
  'AR-04': { section: '4.2', title: 'Consulta estende Query e a entrada se chama <Query>In' },
  'AR-05': { section: '4.2', title: 'XxxIn não estende outro XxxIn' },
  'AR-06': { section: '4.4', title: 'Sem try/catch, throw ou classe de erro no domínio' },
  'AR-07': { section: '4.6', title: 'Serviço de domínio é classe XxxService' },
  'AR-08': { section: '4.7', title: 'Entidade ou objeto de valor em assinatura de porta' },
  'AR-09': { section: '4.7', title: 'findById é a única leitura do repositório' },
  'AR-10': { section: '4.7', title: 'Repositório e consulta por ID da mesma entidade no mesmo caso de uso' },
  'AR-11': { section: '4.7', title: 'DTO principal: <Entidade>DTO estende <Entidade>Props' },
  'AR-12': { section: '4.7', title: 'DTO de gravação alterado à mão' },
  'AR-13': { section: '4.8', title: 'Export nomeado' },
  'AR-14': { section: '4.8', title: 'DTO de objeto declarado com interface' },
  'AR-15': { section: '4.8', title: 'Dependência com o nome da porta' },
  'AR-16': { section: '4.9', title: 'Teste espelha o arquivo testado' },
  'AR-17': { section: '4.9', title: 'Dublês ficam em src/<agregado>/mock' },
  'AR-18': { section: '4.9', title: 'Repositório simulado com objeto literal' },
  'AR-19': { section: '4.6', title: 'Arquivo de adaptador com sufixo de tipo' },
  'AR-20': { section: '4.7', title: 'Adaptador monta entidade ou objeto de valor' },
  'AR-21': { section: '4.6', title: 'catch do adaptador descarta a causa do erro' },
  'AR-22': { section: '4.7', title: 'Adaptador trava tabela para proteger regra' },
  'AR-23': { section: '4.9', title: 'Arquivo de dublê com nome in-memory-* ou *.builder.ts' },
  'AR-24': { section: '1', title: 'Arquivo do domínio com sufixo de tipo, direto na pasta' },
  'AR-25': { section: '4.9', title: 'Repositório em memória não cria o dublê da consulta' },
  'AR-26': { section: '4.10', title: 'Import do pacote legado' },
  'AR-27': { section: '4.10', title: 'Pasta vazia' },
  'AR-28': { section: '4.10', title: 'Domínio importa outro módulo' },
  'AR-29': { section: '4.10', title: 'Manifesto do pacote depende de outro módulo ou do legado' },
  'AR-30': { section: '4.1', title: 'Estrutura de pastas do backend' },
}

const DOMAIN_FOLDERS = ['dto', 'enums', 'model', 'provider', 'service', 'use-case', 'mock']
const BACKEND_SUFFIX = /\.(controller|util|mapper|types|provider|factory|worker|schema|middleware|queue)\.ts$|\.(repository|query)\.[a-z0-9-]+\.ts$|(^|\/)index\.ts$/
const TECHNICAL_FOLDERS = ['config', 'controllers', 'db', 'middlewares', 'provider', 'providers', 'queries', 'queue', 'realtime', 'repositories', 'types', 'utils', 'workers']
const READ_METHOD = /^(find|get|list|search|count|exists|has|buscar|listar|obter|consultar|contar|existe|possui|pesquisar)/i
const DECLARATION = /^export\s+(?:default\s+)?(?:abstract\s+)?(interface|type|class|enum|const|function|async function)\s+(\w+)/

const findings = []
const add = (rule, file, line, message) => findings.push({ rule, file, line, message })

function walk(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name === 'dist' ? [] : walk(full)
    return /\.tsx?$/.test(entry.name) ? [full] : []
  })
}

// Remove comentários preservando as quebras de linha, para os números de linha continuarem corretos.
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:"'`\\])\/\/.*$/gm, (match, prefix) => prefix)
}

function read(file) {
  const lines = stripComments(fs.readFileSync(file, 'utf8')).split('\n')
  return { lines, text: lines.join('\n') }
}

const each = (lines, regex, callback) => lines.forEach((line, index) => {
  const match = regex.exec(line)
  if (match) callback(match, index + 1, line)
})

const declarations = lines => {
  const found = []
  each(lines, DECLARATION, (match, line) => found.push({ kind: match[1], name: match[2], line }))
  return found
}

function checkDomain(srcDir, rel) {
  const files = walk(srcDir)
  if (files.length === 0) throw new Error(`Agregado não encontrado em ${rel(srcDir)}.`)

  // AR-01: pastas e arquivos que o padrão não aceita.
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !DOMAIN_FOLDERS.includes(entry.name)) {
      add('AR-01', rel(path.join(srcDir, entry.name)), 1, `Pasta "${entry.name}" não faz parte do agregado (aceitas: ${DOMAIN_FOLDERS.join(', ')}).`)
    }
  }
  for (const file of files) {
    if (/\.util\.ts$|facade|converter/i.test(path.basename(file))) {
      add('AR-01', rel(file), 1, 'Arquivo de util, facade ou converter não é aceito no domínio.')
    }
  }

  const entities = files.filter(f => f.endsWith('.entity.ts')).flatMap(f => declarations(read(f).lines).filter(d => d.kind === 'class').map(d => d.name))
  const valueObjects = files.filter(f => f.endsWith('.vo.ts')).flatMap(f => declarations(read(f).lines).filter(d => d.kind === 'class').map(d => d.name))
  const modelClasses = [...entities, ...valueObjects]

  for (const file of files) {
    const name = path.basename(file)
    const folder = path.relative(srcDir, file).split(path.sep)[0]
    const { lines, text } = read(file)
    const decls = declarations(lines)
    const isIndex = name === 'index.ts'
    const isMock = folder === 'mock'

    // AR-13: export default.
    each(lines, /^export default\b/, (_m, line) => add('AR-13', rel(file), line, 'Use export nomeado.'))

    if (isIndex) continue

    // AR-24: <nome>.<tipo>.ts direto em uma das pastas do agregado. Arquivos da raiz são entradas do pacote.
    const parts = path.relative(srcDir, file).split(path.sep)
    if (parts.length > 2) {
      add('AR-24', rel(file), 1, `Subpasta "${parts.slice(0, -1).join('/')}". Os arquivos ficam direto em ${folder}/.`)
    } else if (parts.length === 2 && !isMock && !/^[a-z0-9-]+\.[a-z-]+\.ts$/.test(name)) {
      add('AR-24', rel(file), 1, 'Arquivo sem sufixo de tipo. Use <nome>.<tipo>.ts (.entity.ts, .vo.ts, .dto.ts, .constant.ts, .type.ts).')
    }
    if (isMock && /^in-memory-.+\.repository\.ts$/.test(name)) {
      each(lines, /\bnew\s+\w+EmMemoria\s*\(/, (_m, line) => add('AR-25', rel(file), line, 'O repositório em memória cria outro dublê. O dublê da consulta é que recebe o repositório em memória.'))
    }

    if (isMock && !/^in-memory-.+\.ts$|\.builder\.ts$/.test(name)) {
      add('AR-23', rel(file), 1, 'Dublê fora do padrão de nome. Use in-memory-<arquivo da porta>.ts (in-memory-pedido.repository.ts, in-memory-listagem-pedidos.query.ts) ou <entidade>.builder.ts.')
    }

    // AR-06: falhas usam Result. Dublês de teste ficam fora, porque o builder lança de propósito.
    if (!isMock) {
      each(lines, /\btry\s*\{|\bcatch\s*[({]|\bthrow\s/, (_m, line) => add('AR-06', rel(file), line, 'try/catch ou throw no domínio. Use Result (Result.tryAsync para etapa que pode lançar).'))
      each(lines, /class\s+\w+\s+extends\s+Error\b/, (_m, line) => add('AR-06', rel(file), line, 'Classe de erro declarada no domínio.'))
    }

    if (name.endsWith('.use-case.ts')) {
      const classes = decls.filter(d => d.kind === 'class')
      if (classes.length !== 1 || !classes[0].name.endsWith('UseCase')) {
        add('AR-03', rel(file), classes[0]?.line ?? 1, 'O arquivo deve exportar uma única classe XxxUseCase.')
      } else if (!new RegExp(`class\\s+${classes[0].name}\\s+implements\\s+UseCase<`).test(text.replace(/\s+/g, ' '))) {
        add('AR-03', rel(file), classes[0].line, `${classes[0].name} não implementa UseCase<IN, OUT>.`)
      }
      const base = classes[0]?.name.replace(/UseCase$/, '')
      for (const decl of decls.filter(d => d.kind !== 'class')) {
        if (decl.name !== `${base}In` && decl.name !== `${base}Out`) {
          add('AR-03', rel(file), decl.line, `"${decl.name}" não é a entrada (${base}In) nem a saída (${base}Out) do caso de uso. Mova para dto/.`)
        }
      }
      // AR-10: repositório e consulta por ID da mesma entidade.
      const params = [...text.matchAll(/private readonly (\w+):\s*(?:Pick<)?(\w+)/g)].map(m => ({ name: m[1], type: m[2] }))
      for (const repo of params.filter(p => p.type.endsWith('Repository'))) {
        const entity = repo.type.replace(/Repository$/, '')
        const query = params.find(p => new RegExp(`^(Buscar|Obter|Find)\\w*${entity}\\w*(PorId|ById)Query$`).test(p.type))
        if (query) {
          const line = lines.findIndex(l => l.includes(query.type) && l.includes('private readonly')) + 1
          add('AR-10', rel(file), line || 1, `O caso de uso já recebe ${repo.type}; carregue a entidade com findById em vez de ${query.type}.`)
        }
      }
      // AR-15: nome da dependência.
      for (const param of params) {
        const kind = param.type.endsWith('Query') ? 'Query' : param.type.endsWith('Provider') ? 'Provider' : null
        const lineOf = () => lines.findIndex(l => l.includes(`private readonly ${param.name}:`)) + 1 || 1
        if (kind && /reposit/i.test(param.name)) {
          add('AR-15', rel(file), lineOf(), `"${param.name}" guarda ${param.type}; a palavra repository não nomeia consulta nem provider.`)
        } else if (kind === 'Query' && !param.name.endsWith('Query')) {
          add('AR-15', rel(file), lineOf(), `"${param.name}" guarda ${param.type}; use o nome da consulta terminado em Query.`)
        } else if (param.type.endsWith('Repository') && !/repository$/i.test(param.name)) {
          const expected = param.type[0].toLowerCase() + param.type.slice(1)
          add('AR-15', rel(file), lineOf(), `"${param.name}" guarda ${param.type}; use "repository" ou "${expected}".`)
        } else if (param.type.endsWith('Provider') && !/provider$/i.test(param.name)) {
          const expected = param.type[0].toLowerCase() + param.type.slice(1)
          add('AR-15', rel(file), lineOf(), `"${param.name}" guarda ${param.type}; use "${expected}".`)
        }
      }
      // AR-12: DTO alterado à mão antes de gravar.
      each(lines, /\.\.\.\s*\w+\.toDTO\(/, (_m, line) => add('AR-12', rel(file), line, 'O DTO produzido pela entidade é alterado com spread. A mudança de estado pertence a um método da entidade.'))
    } else if (name.endsWith('.query.ts') && !isMock) {
      const interfaces = decls.filter(d => d.kind === 'interface' || d.kind === 'type')
      const query = interfaces.find(d => d.name.endsWith('Query'))
      if (!query) {
        add('AR-04', rel(file), 1, 'O arquivo deve exportar uma interface XxxQuery.')
      } else {
        if (!new RegExp(`interface\\s+${query.name}\\s+extends\\s+Query<`).test(text.replace(/\s+/g, ' '))) {
          add('AR-04', rel(file), query.line, `${query.name} não estende Query<IN, OUT>.`)
        }
        for (const decl of decls.filter(d => d !== query)) {
          if (decl.name !== `${query.name}In`) add('AR-04', rel(file), decl.line, `"${decl.name}" deveria se chamar ${query.name}In ou ir para dto/.`)
        }
      }
    } else if (name.endsWith('.service.ts')) {
      const classes = decls.filter(d => d.kind === 'class')
      if (classes.length !== 1 || !classes[0].name.endsWith('Service')) {
        add('AR-07', rel(file), decls[0]?.line ?? 1, 'O arquivo deve exportar uma única classe XxxService.')
      }
      for (const decl of decls.filter(d => d.kind !== 'class')) {
        add('AR-07', rel(file), decl.line, `"${decl.name}" é exportado solto de um arquivo de serviço.`)
      }
    } else if (name.endsWith('.entity.ts')) {
      for (const decl of decls.filter(d => d.kind === 'class').slice(1)) {
        add('AR-02', rel(file), decl.line, `Segunda classe "${decl.name}" no arquivo da entidade.`)
      }
      const extra = decls.filter(d => d.kind !== 'class' && !d.name.endsWith('Props'))
      for (const decl of extra) add('AR-02', rel(file), decl.line, `"${decl.name}" não é a entidade nem suas Props.`)
    } else if (!isMock && decls.length > 1) {
      for (const decl of decls.slice(1)) add('AR-02', rel(file), decl.line, `Mais de uma declaração exportada: "${decl.name}".`)
    }

    // AR-05: entrada que estende outra entrada.
    each(lines, /interface\s+(\w+In)\s+extends\s+([^{]+)/, (match, line) => {
      if (/\b\w+In\b/.test(match[2].replace(/<[^>]*>/g, ''))) add('AR-05', rel(file), line, `${match[1]} estende outra entrada. Cada XxxIn declara os próprios campos.`)
    })
    each(lines, /\b\w*FiltroDTO\b/, (match, line) => add('AR-04', rel(file), line, `"${match[0]}": a entrada de uma consulta se chama <Query>In.`))

    if (folder === 'provider') {
      // AR-08: classes do modelo em assinaturas de portas.
      lines.forEach((line, index) => {
        if (/^\s*import\b/.test(line)) return
        const used = modelClasses.find(cls => new RegExp(`(?<![\\w.])${cls}(?![\\w.])`).test(line))
        if (used) add('AR-08', rel(file), index + 1, `${used} aparece em uma porta. O que atravessa uma porta é dado (DTO).`)
      })
      // AR-09: leituras em repositório.
      if (name.endsWith('.repository.ts')) {
        each(lines, /^\s+(\w+)\s*\(/, (match, line) => {
          if (match[1] !== 'findById' && READ_METHOD.test(match[1])) add('AR-09', rel(file), line, `"${match[1]}" é uma leitura. Além de findById, leituras são consultas em *.query.ts.`)
        })
      }
    }

    if (folder === 'dto') {
      // AR-14: DTO de objeto declarado com type.
      each(lines, /^export type (\w+)\s*=\s*(?:Readonly<)?\{/, (match, line) => add('AR-14', rel(file), line, `${match[1]} descreve um objeto: declare com interface.`))
      each(lines, /\b\w+EstadoDTO\b/, (match, line) => add('AR-11', rel(file), line, `"${match[0]}": o DTO principal leva só o nome da entidade mais DTO.`))
    }
  }

  // AR-11: DTO principal de cada entidade.
  for (const entityFile of files.filter(f => f.endsWith('.entity.ts'))) {
    const base = path.basename(entityFile, '.entity.ts')
    const entity = declarations(read(entityFile).lines).find(d => d.kind === 'class')?.name
    if (!entity) continue
    const dtoFile = path.join(srcDir, 'dto', `${base}.dto.ts`)
    if (!fs.existsSync(dtoFile)) {
      add('AR-11', rel(entityFile), 1, `Falta dto/${base}.dto.ts com ${entity}DTO, o DTO principal de ${entity}.`)
      continue
    }
    const text = read(dtoFile).text.replace(/\s+/g, ' ')
    if (!new RegExp(`interface ${entity}DTO extends [^{]*${entity}Props`).test(text)) {
      add('AR-11', rel(dtoFile), 1, `${entity}DTO deve ser uma interface que estende ${entity}Props.`)
    }
  }

  return { files, modelClasses }
}

function checkTests(testDir, srcDir, rel) {
  for (const file of walk(testDir)) {
    const relative = path.relative(testDir, file)
    const { lines } = read(file)
    if (relative.split(path.sep)[0] === 'mock') {
      add('AR-17', rel(file), 1, 'Dublê em test/<agregado>/mock. Mova para src/<agregado>/mock e exporte pela entrada de testes do pacote.')
      continue
    }
    if (!file.endsWith('.test.ts')) continue
    const tested = path.join(srcDir, relative.replace(/\.test\.ts$/, '.ts'))
    if (!fs.existsSync(tested)) {
      add('AR-16', rel(file), 1, `Não existe ${rel(tested)}. O teste repete a pasta e o nome exato do arquivo testado.`)
    }
    each(lines, /\b(findById|create|update|delete)\s*:\s*jest\.fn\b/, (match, line) => add('AR-18', rel(file), line, `"${match[1]}: jest.fn" simula um repositório. Use o repositório em memória de src/<agregado>/mock.`))
  }
}

function checkBackend(backendDir, modelClasses, rel, match) {
  let checked = 0
  for (const file of walk(backendDir)) {
    const relative = path.relative(backendDir, file)
    // Pasta dividida com outro agregado: só entram os arquivos cujo caminho contém o trecho informado.
    if (match && !relative.includes(match)) continue
    checked++
    const { lines } = read(file)
    if (!BACKEND_SUFFIX.test(relative)) add('AR-19', rel(file), 1, 'Arquivo sem sufixo de tipo (ex.: .util.ts, .mapper.ts, .factory.ts, .repository.<tecnologia>.ts).')
    each(lines, /^export default\b/, (_m, line) => add('AR-13', rel(file), line, 'Use export nomeado.'))
    each(lines, /\bcatch\s*\{/, (_m, line) => add('AR-21', rel(file), line, 'catch sem variável. Nomeie o erro, registre a causa e só então devolva o código.'))
    each(lines, /\bLOCK\s+TABLE\b/i, (_m, line) => add('AR-22', rel(file), line, 'LOCK TABLE no adaptador. Concorrência é protegida por restrição do banco; a regra fica só no caso de uso.'))
    const kind = /\.(repository|query)\.[a-z0-9-]+\.ts$/.exec(relative)?.[1]
    if (kind) {
      const suffix = kind === 'repository' ? 'Repository' : 'Query'
      each(lines, /^export\s+(?:default\s+)?class\s+(\w+)/, (match, line) => {
        if (!match[1].includes(suffix)) add('AR-19', rel(file), line, `A classe "${match[1]}" está em um arquivo .${kind}; o nome repete a porta (…${suffix}) mais a tecnologia.`)
      })
    }
    each(lines, /\btoDomain\w*\s*\(/, (_m, line) => add('AR-20', rel(file), line, 'toDomain no adaptador. O mapper converte só entre linha e DTO.'))
    if (/\.controller\.ts$/.test(file)) continue
    for (const cls of modelClasses) {
      each(lines, new RegExp(`(?:new\\s+${cls}\\s*\\(|(?<![\\w.])${cls}\\.(?:tryCreate|create)\\s*\\()`), (_m, line) => add('AR-20', rel(file), line, `O adaptador monta ${cls}. Entidades e objetos de valor são montados no domínio.`))
    }
    // tryCreate é a fábrica de entidades e objetos de valor: pega também os de outro agregado e os do pacote compartilhado.
    each(lines, /(?<![\w.])([A-Z]\w*)\.tryCreate\s*\(/, (match, line) => {
      if (!modelClasses.includes(match[1])) add('AR-20', rel(file), line, `O adaptador monta ${match[1]}. A consulta devolve o DTO; quem reconstrói a entidade é o caso de uso ou um serviço de domínio.`)
    })
  }
  return checked
}

const IMPORT = /(?:\bfrom\s*|\brequire\s*\(\s*|\bimport\s*\(\s*|^\s*import\s+)['"]([^'"]+)['"]/
const isPackage = (specifier, name) => specifier === name || specifier.startsWith(`${name}/`)

// AR-26 e AR-28: de onde o código importa. `otherModules` só é informado para o domínio e seus testes.
function checkImports(files, rel, { legacy, otherModules = [] }) {
  for (const file of files) {
    each(read(file).lines, IMPORT, (match, line) => {
      const specifier = match[1]
      if (/legacy/i.test(specifier) || legacy.some(name => isPackage(specifier, name))) {
        add('AR-26', rel(file), line, `Import de "${specifier}". Use o pacote compartilhado; se ele não tem equivalente, declare o contrato ou objeto de valor local e registre a lacuna.`)
      }
      const other = otherModules.find(name => isPackage(specifier, name))
      if (other) add('AR-28', rel(file), line, `O domínio importa "${specifier}". Um módulo só depende do pacote compartilhado; o que vem de outro módulo chega por uma porta, e o backend compõe.`)
    })
  }
}

// AR-27: pasta sem nenhum arquivo. O git não a rastreia, então ela não aparece em diff nem em revisão.
function checkEmptyFolders(dir, rel) {
  if (!fs.existsSync(dir)) return
  const skip = name => name === 'node_modules' || name === 'dist'
  const hasFiles = current => fs.readdirSync(current, { withFileTypes: true }).some(entry =>
    entry.isDirectory() ? !skip(entry.name) && hasFiles(path.join(current, entry.name)) : entry.name !== '.DS_Store')
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || skip(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (hasFiles(full)) checkEmptyFolders(full, rel)
    else add('AR-27', rel(full), 1, 'Pasta sem arquivos. Apague a pasta que a refatoração esvaziou.')
  }
}

const subfolders = dir => fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
const isAggregate = dir => subfolders(dir).some(name => name === 'model' || name === 'use-case')

// Módulo inteiro: um agregado é uma pasta com model/ ou use-case/. Uma pasta que só agrupa agregados
// (comissao/vendedor) é percorrida; o resto (núcleo do módulo, entrada de testes) é listado à parte.
function listAggregates(srcRoot) {
  const aggregates = []
  const others = []
  const visit = (dir, prefix) => {
    for (const name of subfolders(dir)) {
      const full = path.join(dir, name)
      const relative = prefix ? `${prefix}/${name}` : name
      if (isAggregate(full)) aggregates.push(relative)
      else if (subfolders(full).some(child => isAggregate(path.join(full, child)))) visit(full, relative)
      else others.push(relative)
    }
  }
  visit(srcRoot, '')
  return { aggregates, others }
}

// AR-30: a pasta do agregado existe no backend, tem o nome dele e contém os adaptadores das portas dele.
// `folderOf` devolve a pasta do agregado no backend: o mesmo caminho do domínio ou o nome canônico configurado.
function checkBackendStructure(backendDir, srcRoot, aggregates, folderOf, rel) {
  const owners = new Map()
  for (const aggregate of aggregates) {
    for (const file of walk(path.join(srcRoot, aggregate, 'provider'))) {
      for (const { kind, name } of declarations(read(file).lines)) {
        if (kind === 'interface') owners.set(name, [...(owners.get(name) ?? []), aggregate])
      }
    }
  }
  for (const file of walk(backendDir)) {
    if (!/\.(repository|query)\./.test(path.basename(file))) continue
    const inside = path.relative(backendDir, file).split(path.sep).join('/')
    if (inside.startsWith('app/')) continue
    const { text } = read(file)
    const ports = [...text.matchAll(/\bimplements\s+([^{]+)\{/g)].flatMap(match => match[1].match(/\w+/g) ?? [])
    const candidates = [...new Set(ports.flatMap(port => owners.get(port) ?? []))]
    if (candidates.length === 0 || candidates.some(aggregate => inside.startsWith(`${folderOf(aggregate)}/`))) continue
    const line = text.slice(0, text.search(/\bimplements\s/)).split('\n').length
    add('AR-30', rel(file), line, `Implementa uma porta de "${candidates[0]}", mas está fora de ${rel(path.join(backendDir, folderOf(candidates[0])))}/.`)
  }
}

function checkBackendLayers(backendDir, rel, isModuleRoot) {
  const visit = (dir, depth) => {
    for (const name of subfolders(dir)) {
      const full = path.join(dir, name)
      if (isModuleRoot && depth === 0 && TECHNICAL_FOLDERS.includes(name)) add('AR-30', rel(full), 1, `Pasta técnica "${name}" direto no módulo. Ela fica dentro da pasta do agregado, ou de app/ quando serve a vários.`)
      if (['adapters', 'inbound', 'outbound'].includes(name)) add('AR-30', rel(full), 1, `Nível "${name}" não é usado. As pastas técnicas ficam direto na pasta do agregado.`)
      else visit(full, depth + 1)
    }
  }
  visit(backendDir, 0)
}

// Pastas do backend que não são de nenhum agregado: integrações externas, eventos, filas, workers.
function listBackendAreas(backendDir, aggregates) {
  const areas = []
  const visit = (dir, prefix) => {
    for (const name of subfolders(dir)) {
      const relative = prefix ? `${prefix}/${name}` : name
      if (aggregates.includes(relative)) continue
      if (aggregates.some(aggregate => aggregate.startsWith(`${relative}/`))) visit(path.join(dir, name), relative)
      else areas.push(relative)
    }
  }
  visit(backendDir, '')
  return areas
}

function workspaceNames(dir) {
  if (!fs.existsSync(dir)) return []
  return subfolders(dir).flatMap(name => {
    const manifest = path.join(dir, name, 'package.json')
    return fs.existsSync(manifest) ? [JSON.parse(fs.readFileSync(manifest, 'utf8')).name] : []
  }).filter(Boolean)
}

// AR-29: o manifesto do pacote não declara outro módulo de negócio nem o pacote legado.
function checkManifest(moduleDir, rel, { legacy, otherModules }) {
  const file = path.join(moduleDir, 'package.json')
  if (!fs.existsSync(file)) return
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  for (const group of ['dependencies', 'devDependencies', 'peerDependencies']) {
    for (const name of Object.keys(manifest[group] ?? {})) {
      const isLegacy = /legacy/i.test(name) || legacy.includes(name)
      if (!isLegacy && !otherModules.includes(name)) continue
      const line = lines.findIndex(text => text.includes(`"${name}"`)) + 1 || 1
      add('AR-29', rel(file), line, `${group} declara "${name}" (${isLegacy ? 'pacote legado' : 'outro módulo'}). A única dependência interna de um módulo é o pacote compartilhado.`)
    }
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      module: { type: 'string' },
      aggregate: { type: 'string' },
      backend: { type: 'string' },
      'backend-match': { type: 'string' },
      legacy: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) return console.log(usage)
  if (!values.module) throw new Error(`Informe --module.\n${usage}`)
  if (values['backend-match'] && !values.aggregate) throw new Error('--backend-match só vale com --aggregate.')

  const { config } = await import('../../config-utils/workspace.mjs')
  const settings = config()
  const modulesDir = settings.modulesDir ?? 'modules'
  const root = process.cwd()
  const rel = file => path.relative(root, file)
  const moduleDir = path.resolve(modulesDir, values.module)
  const srcRoot = path.join(moduleDir, 'src')
  const testRoot = path.join(moduleDir, 'test')
  if (!fs.existsSync(srcRoot)) throw new Error(`Módulo não encontrado em ${rel(srcRoot)}.`)

  const ownName = fs.existsSync(path.join(moduleDir, 'package.json'))
    ? JSON.parse(fs.readFileSync(path.join(moduleDir, 'package.json'), 'utf8')).name
    : undefined
  const imports = {
    legacy: (values.legacy ?? '').split(',').map(name => name.trim()).filter(Boolean),
    otherModules: workspaceNames(path.resolve(modulesDir)).filter(name => name !== ownName),
  }
  const adapterImports = { legacy: imports.legacy }

  // Nome canônico da pasta no backend quando o domínio ainda usa o nome antigo (skills-standards 4.1).
  const canonicalFolders = settings.backendAggregateFolders?.[values.module] ?? {}
  const folderOf = aggregate => canonicalFolders[aggregate] ?? aggregate
  const defaultBackend = settings.backendAppPath ? path.join(settings.backendAppPath, 'src', 'modules', values.module) : undefined

  let summary
  if (values.aggregate) {
    const srcDir = path.join(srcRoot, values.aggregate)
    const testDir = path.join(testRoot, values.aggregate)
    const { modelClasses } = checkDomain(srcDir, rel)
    checkTests(testDir, srcDir, rel)
    checkImports([...walk(srcDir), ...walk(testDir)], rel, imports)
    checkEmptyFolders(srcDir, rel)
    checkEmptyFolders(testDir, rel)
    if (values.backend) {
      const backendDir = path.resolve(values.backend)
      if (!fs.existsSync(backendDir)) throw new Error(`Pasta de adaptadores não encontrada: ${values.backend}`)
      const match = values['backend-match']
      const checked = checkBackend(backendDir, modelClasses, rel, match)
      if (checked === 0) throw new Error(`Nenhum arquivo de adaptador verificado em ${values.backend}. Confira --backend e --backend-match.`)
      checkImports(walk(backendDir).filter(file => !match || path.relative(backendDir, file).includes(match)), rel, adapterImports)
      if (!match) {
        checkEmptyFolders(backendDir, rel)
        checkBackendLayers(backendDir, rel, false)
      }
      // A porta do agregado pode estar implementada em outra pasta: procura no módulo inteiro.
      if (defaultBackend && fs.existsSync(path.resolve(defaultBackend))) checkBackendStructure(path.resolve(defaultBackend), srcRoot, [values.aggregate], folderOf, rel)
    }
  } else {
    // Módulo inteiro: todos os agregados, o que sobra fora deles e o manifesto do pacote.
    const { aggregates, others } = listAggregates(srcRoot)
    if (aggregates.length === 0) throw new Error(`Nenhum agregado (pasta com model/ ou use-case/) em ${rel(srcRoot)}.`)
    const modelClasses = new Set()
    for (const aggregate of aggregates) {
      const srcDir = path.join(srcRoot, aggregate)
      checkDomain(srcDir, rel).modelClasses.forEach(name => modelClasses.add(name))
      checkTests(path.join(testRoot, aggregate), srcDir, rel)
    }
    checkImports([...walk(srcRoot), ...walk(testRoot)], rel, imports)
    checkEmptyFolders(srcRoot, rel)
    checkEmptyFolders(testRoot, rel)
    checkManifest(moduleDir, rel, imports)

    const backend = values.backend ?? defaultBackend
    let backendAreas
    if (backend && fs.existsSync(path.resolve(backend))) {
      const backendDir = path.resolve(backend)
      checkBackend(backendDir, [...modelClasses], rel)
      checkImports(walk(backendDir), rel, adapterImports)
      checkEmptyFolders(backendDir, rel)
      checkBackendLayers(backendDir, rel, true)
      checkBackendStructure(backendDir, srcRoot, aggregates, folderOf, rel)
      backendAreas = listBackendAreas(backendDir, aggregates.map(folderOf))
    } else if (values.backend) {
      throw new Error(`Pasta do módulo no backend não encontrada: ${values.backend}`)
    }

    // Cada achado é contado no agregado dono do caminho; o que não é de nenhum fica na área onde está.
    const owner = file => {
      const normalized = file.split(path.sep).join('/')
      const bases = [rel(srcRoot), rel(testRoot), backend ? rel(path.resolve(backend)) : null].filter(Boolean).map(base => base.split(path.sep).join('/'))
      const base = bases.find(candidate => normalized.startsWith(`${candidate}/`))
      if (!base) return 'módulo'
      const inside = normalized.slice(base.length + 1)
      const aggregate = aggregates.filter(name => inside === name || inside.startsWith(`${name}/`)).sort((a, b) => b.length - a.length)[0]
      return aggregate ?? `${base}/${inside.split('/')[0]}`
    }
    const count = {}
    for (const finding of findings) count[owner(finding.file)] = (count[owner(finding.file)] ?? 0) + 1
    summary = {
      backend: backend ? rel(path.resolve(backend)) : null,
      aggregates: aggregates.map(name => ({ name, total: count[name] ?? 0 })),
      outsideAggregates: Object.entries(count).filter(([name]) => !aggregates.includes(name)).map(([name, total]) => ({ name, total })),
      domainAreasWithoutAggregate: others,
      backendAreasWithoutAggregate: backendAreas ?? [],
    }
  }

  findings.sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line)
  const label = values.aggregate ?? `módulo ${values.module}`
  if (values.json) {
    console.log(JSON.stringify({
      ...(values.aggregate ? { aggregate: values.aggregate } : { module: values.module, ...summary }),
      total: findings.length,
      findings: findings.map(f => ({ ...f, ...RULES[f.rule] })),
    }, null, 2))
  } else {
    let current
    for (const finding of findings) {
      if (finding.rule !== current) {
        current = finding.rule
        const count = findings.filter(f => f.rule === current).length
        console.log(`\n${current} · ${RULES[current].title} (skills-standards ${RULES[current].section}) · ${count}`)
      }
      console.log(`  ${finding.file}:${finding.line}  ${finding.message}`)
    }
    if (summary) {
      console.log('\nAgregados')
      for (const { name, total } of summary.aggregates) console.log(`  ${name}: ${total}`)
      if (summary.outsideAggregates.length) {
        console.log('\nAchados fora de agregado')
        for (const { name, total } of summary.outsideAggregates) console.log(`  ${name}: ${total}`)
      }
      const list = (title, items) => items.length && console.log(`\n${title}\n${items.map(item => `  ${item}`).join('\n')}`)
      list('Áreas do domínio sem agregado (núcleo do módulo, entrada de testes): confira os imports e as pastas à mão', summary.domainAreasWithoutAggregate)
      list('Áreas do backend sem agregado (integrações, eventos, filas, workers): cada uma precisa de uma etapa dona', summary.backendAreasWithoutAggregate)
      if (!summary.backend) console.log('\nAdaptadores não verificados: informe --backend ou configure backendAppPath.')
    }
    const scope = values.aggregate && !values.backend ? 'domínio e testes (adaptadores não verificados: informe --backend)' : 'domínio, testes e adaptadores'
    console.log(`\n[aggregate-review] ${label}: ${findings.length} achado(s) em ${summary && !summary.backend ? 'domínio e testes' : scope}.`)
  }
  if (findings.length > 0) process.exitCode = 1
}

main().catch(error => {
  console.error(`[aggregate-review] ${error.message}`)
  process.exitCode = 2
})
