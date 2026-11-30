#!/usr/bin/env node

const fs = require('node:fs')
const path = require('node:path')
const { parseArgs } = require('node:util')

const usage = 'node <SKILLS_DIR>/module-aggregate/scripts/create-aggregate.js --module <pacote> --aggregate <agregado> --mode <crud|example>'
const operations = [
  { key: 'create', filename: name => `criar-${name}`, exports: cls => [`Criar${cls}UseCase`, `Criar${cls}In`] },
  { key: 'update', filename: name => `atualizar-${name}`, exports: cls => [`Atualizar${cls}UseCase`, `Atualizar${cls}In`] },
  { key: 'delete', filename: name => `excluir-${name}`, exports: cls => [`Excluir${cls}UseCase`, `Excluir${cls}In`] },
  { key: 'find-by-id', filename: name => `obter-${name}-por-id`, exports: cls => [`Obter${cls}PorIdUseCase`, `Obter${cls}PorIdIn`] },
]

async function main() {
  const { values } = parseArgs({
    options: {
      module: { type: 'string' },
      aggregate: { type: 'string' },
      mode: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) {
    console.log(usage)
    return
  }

  const { module: moduleName, aggregate, mode } = values
  if (!moduleName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(moduleName)) {
    throw new Error('Informe --module com o nome de um pacote existente.')
  }
  if (!['crud', 'example'].includes(mode)) throw new Error('Informe --mode crud ou example.')

  const name = (aggregate ?? '').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
  if (!/^[a-z]/.test(name)) throw new Error('Informe --aggregate com um nome iniciado por letra.')

  const { config, name: validateDirectoryName } = await import('../../config-utils/workspace.mjs')
  const modulesDir = validateDirectoryName(config().modulesDir ?? 'modules')
  const moduleDir = path.resolve(modulesDir, moduleName)
  const moduleIndex = path.join(moduleDir, 'src', 'index.ts')
  const moduleContent = fs.readFileSync(moduleIndex, 'utf8')
  const aggregateDir = path.join(moduleDir, 'src', name)
  const testDir = path.join(moduleDir, 'test', name)
  const exportLine = `export * from "./${name}";`
  const staleExport = new RegExp(`from\\s*['"]\\./${name}(?:/index)?['"]`)
  if (fs.existsSync(aggregateDir) || fs.existsSync(testDir) || staleExport.test(moduleContent)) {
    throw new Error(`Já existe estrutura ou export para ${name} em ${moduleName}.`)
  }

  const manifest = JSON.parse(fs.readFileSync('packages/shared/package.json', 'utf8'))
  if (!/^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(manifest.name ?? '')) {
    throw new Error('Nome inválido em packages/shared/package.json.')
  }

  const crud = mode === 'crud'
  const selected = crud ? operations : [operations[0]]
  const className = name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')
  const variable = className[0].toLowerCase() + className.slice(1)
  const replacements = {
    __NAME__: name,
    __CLASS__: className,
    __VAR__: variable,
    __SHARED_PACKAGE__: manifest.name,
  }
  const sections = {
    __CRUD_METHODS__: crud
      ? [
          `  /** Falha quando o registro não existe. */`,
          `  update(${variable}: ${className}DTO): Promise<Result<void>>;`,
          `  /** Retorna false quando o registro já não existe. */`,
          `  delete(id: string): Promise<Result<boolean>>;`,
          '',
        ].join('\n')
      : '',
    __QUERY_EXPORT__: crud
      ? `export type { Buscar${className}PorIdQuery } from "./buscar-${name}-por-id.query";\n`
      : '',
    __MOCK_IMPORTS__: crud
      ? `import type { Buscar${className}PorIdQuery } from "../provider/buscar-${name}-por-id.query";\n`
      : '',
    __CRUD_MOCK_METHODS__: crud
      ? [
          '',
          `  async update(${variable}: ${className}DTO): Promise<Result<void>> {`,
          `    if (!this.registros.has(${variable}.id)) return Result.fail("${name}.nao-encontrado");`,
          `    this.registros.set(${variable}.id, { ...${variable} });`,
          `    return Result.ok();`,
          `  }`,
          '',
          `  async delete(id: string): Promise<Result<boolean>> {`,
          `    return Result.ok(this.registros.delete(id));`,
          `  }`,
          '',
          `  /** Consulta de exibição apoiada nos mesmos registros. */`,
          `  readonly buscar${className}PorIdQuery: Buscar${className}PorIdQuery = {`,
          `    execute: ({ id }) => this.findById(id),`,
          `  };`,
          '',
        ].join('\n')
      : '',
    __EXPORTS__: selected.map(op => {
      const [useCase, input] = op.exports(className)
      const file = `./${op.filename(name)}.use-case`
      return `export { ${useCase} } from "${file}";\nexport type { ${input} } from "${file}";`
    }).join('\n'),
  }

  const files = []
  const add = (template, output) => {
    let content = fs.readFileSync(path.join(__dirname, '..', 'assets', template + '.tpl'), 'utf8')
    for (const [token, value] of Object.entries({ ...sections, ...replacements })) {
      content = content.replaceAll(token, () => value)
    }
    if (/__[A-Z_]+__/.test(content)) throw new Error(`Template incompleto: ${template}`)
    files.push({ output, content })
  }

  for (const [template, output] of [
    ['index.ts', 'index.ts'],
    ['dto/aggregate.dto.ts', `dto/${name}.dto.ts`],
    ['model/entity.ts', `model/${name}.entity.ts`],
    ['model/index.ts', 'model/index.ts'],
    ['provider/repository.ts', `provider/${name}.repository.ts`],
    ['provider/index.ts', 'provider/index.ts'],
    ['use-case/index.ts', 'use-case/index.ts'],
    ...(crud ? [['provider/find-by-id.query.ts', `provider/buscar-${name}-por-id.query.ts`]] : []),
  ]) {
    add(`src/${template}`, path.join(aggregateDir, output))
  }
  add('src/mock/in-memory-repository.ts', path.join(aggregateDir, 'mock', `in-memory-${name}.repository.ts`))
  add('src/mock/builder.ts', path.join(aggregateDir, 'mock', `${name}.builder.ts`))
  for (const op of selected) {
    const filename = op.filename(name)
    add(`src/use-case/${op.key}.use-case.ts`, path.join(aggregateDir, 'use-case', `${filename}.use-case.ts`))
    add(`test/use-case/${op.key}.use-case.test.ts`, path.join(testDir, 'use-case', `${filename}.use-case.test.ts`))
  }

  const created = []
  try {
    fs.mkdirSync(aggregateDir)
    created.push(aggregateDir)
    fs.mkdirSync(path.dirname(testDir), { recursive: true })
    fs.mkdirSync(testDir)
    created.push(testDir)
    for (const { output, content } of files) {
      fs.mkdirSync(path.dirname(output), { recursive: true })
      fs.writeFileSync(output, content, { flag: 'wx' })
    }
    if (fs.readFileSync(moduleIndex, 'utf8') !== moduleContent) {
      throw new Error('O index.ts mudou durante a geração. Revise o arquivo e tente novamente.')
    }
    const separator = moduleContent && !moduleContent.endsWith('\n') ? '\n' : ''
    fs.appendFileSync(moduleIndex, `${separator}${exportLine}\n`)
    // Dublês de teste saem só pela entrada de testes do pacote, nunca pelo barrel principal.
    const testingIndex = path.join(moduleDir, 'src', 'testing', 'index.ts')
    if (fs.existsSync(testingIndex)) {
      const current = fs.readFileSync(testingIndex, 'utf8')
      fs.appendFileSync(testingIndex, [
        current && !current.endsWith('\n') ? '\n' : '',
        `export { ${className}Builder } from "../${name}/mock/${name}.builder";\n`,
        `export { ${className}RepositoryEmMemoria } from "../${name}/mock/in-memory-${name}.repository";\n`,
      ].join(''))
    } else {
      console.log(`[module-aggregate] ${modulesDir}/${moduleName}/src/testing/index.ts não existe: exporte os dublês de ${name}/mock por uma entrada de testes do pacote.`)
    }
  } catch (error) {
    for (const dir of created.reverse()) fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
  console.log(`[module-aggregate] Estrutura criada em ${modulesDir}/${moduleName} para ${name} (${mode}).`)
}

main().catch(error => {
  console.error(`[module-aggregate] ${error.message}`)
  process.exitCode = 1
})
