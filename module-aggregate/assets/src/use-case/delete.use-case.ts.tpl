import { Result, type UseCase } from "__SHARED_PACKAGE__";
import type { __CLASS__Repository } from "../provider/__NAME__.repository";

export interface Excluir__CLASS__In {
  id: string;
}

export class Excluir__CLASS__UseCase implements UseCase<Excluir__CLASS__In, void> {
  constructor(private readonly repository: Pick<__CLASS__Repository, "delete">) {}

  async execute({ id }: Excluir__CLASS__In): Promise<Result<void>> {
    const excluido = await this.repository.delete(id);
    if (excluido.isFailure) return excluido.withFail;
    if (!excluido.instance) return Result.fail("__NAME__.nao-encontrado");
    return Result.ok();
  }
}
