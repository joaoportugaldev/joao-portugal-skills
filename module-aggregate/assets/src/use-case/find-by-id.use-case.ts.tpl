import type { Result, UseCase } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";
import type { Buscar__CLASS__PorIdQuery } from "../provider/buscar-__NAME__-por-id.query";

export interface Obter__CLASS__PorIdIn {
  id: string;
}

/** Caso de uso de leitura: usa a consulta e não depende do repositório. */
export class Obter__CLASS__PorIdUseCase implements UseCase<Obter__CLASS__PorIdIn, __CLASS__DTO | null> {
  constructor(private readonly buscar__CLASS__PorIdQuery: Buscar__CLASS__PorIdQuery) {}

  execute({ id }: Obter__CLASS__PorIdIn): Promise<Result<__CLASS__DTO | null>> {
    return this.buscar__CLASS__PorIdQuery.execute({ id });
  }
}
