import { __CLASS__Builder } from "../../../src/__NAME__/mock/__NAME__.builder";
import { __CLASS__RepositoryEmMemoria } from "../../../src/__NAME__/mock/in-memory-__NAME__.repository";
import { Obter__CLASS__PorIdUseCase } from "../../../src/__NAME__/use-case/obter-__NAME__-por-id.use-case";

test("devolve o DTO pela consulta, ou null quando o ID não existe", async () => {
  const repository = new __CLASS__RepositoryEmMemoria();
  const existente = __CLASS__Builder.criar().dto();
  await repository.create(existente);
  const useCase = new Obter__CLASS__PorIdUseCase(repository.buscar__CLASS__PorIdQuery);

  expect((await useCase.execute({ id: existente.id })).instance).toEqual(existente);
  expect((await useCase.execute({ id: "ausente" })).instance).toBeNull();
});
