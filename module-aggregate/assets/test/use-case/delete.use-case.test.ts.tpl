import { __CLASS__Builder } from "../../../src/__NAME__/mock/__NAME__.builder";
import { __CLASS__RepositoryEmMemoria } from "../../../src/__NAME__/mock/in-memory-__NAME__.repository";
import { Excluir__CLASS__UseCase } from "../../../src/__NAME__/use-case/excluir-__NAME__.use-case";

test("exclui o registro existente", async () => {
  const repository = new __CLASS__RepositoryEmMemoria();
  const existente = __CLASS__Builder.criar().dto();
  await repository.create(existente);

  expect((await new Excluir__CLASS__UseCase(repository).execute({ id: existente.id })).isOk).toBe(true);
  expect((await repository.findById(existente.id)).instance).toBeNull();
});

test("falha quando o registro não existe", async () => {
  const useCase = new Excluir__CLASS__UseCase(new __CLASS__RepositoryEmMemoria());

  expect((await useCase.execute({ id: "ausente" })).errors).toEqual(["__NAME__.nao-encontrado"]);
});
