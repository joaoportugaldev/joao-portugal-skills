import { __CLASS__RepositoryEmMemoria } from "../../../src/__NAME__/mock/in-memory-__NAME__.repository";
import { Criar__CLASS__UseCase } from "../../../src/__NAME__/use-case/criar-__NAME__.use-case";

test("cria e grava o DTO produzido pela entidade", async () => {
  const repository = new __CLASS__RepositoryEmMemoria();
  const useCase = new Criar__CLASS__UseCase(repository);

  const criado = await useCase.execute({});

  expect(criado.isOk).toBe(true);
  expect((await repository.findById(criado.instance.id)).instance).toEqual(criado.instance);
});

test("devolve a falha quando o ID é inválido", async () => {
  const useCase = new Criar__CLASS__UseCase(new __CLASS__RepositoryEmMemoria());

  expect((await useCase.execute({ id: "invalido" })).errors).toEqual(["__NAME__.id-invalido"]);
});
