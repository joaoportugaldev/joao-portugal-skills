import { __CLASS__Builder } from "../../../src/__NAME__/mock/__NAME__.builder";
import { __CLASS__RepositoryEmMemoria } from "../../../src/__NAME__/mock/in-memory-__NAME__.repository";
import { Atualizar__CLASS__UseCase } from "../../../src/__NAME__/use-case/atualizar-__NAME__.use-case";

test("carrega pelo repositório, reconstrói a entidade e grava o novo estado", async () => {
  const repository = new __CLASS__RepositoryEmMemoria();
  const existente = __CLASS__Builder.criar().dto();
  await repository.create(existente);

  const atualizado = await new Atualizar__CLASS__UseCase(repository).execute({ id: existente.id });

  expect(atualizado.isOk).toBe(true);
  expect((await repository.findById(existente.id)).instance).toEqual(atualizado.instance);
});

test("falha quando o registro não existe", async () => {
  const useCase = new Atualizar__CLASS__UseCase(new __CLASS__RepositoryEmMemoria());

  expect((await useCase.execute({ id: "ausente" })).errors).toEqual(["__NAME__.nao-encontrado"]);
});
