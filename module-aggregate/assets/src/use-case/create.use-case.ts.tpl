import { Result, type UseCase } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";
import { __CLASS__ } from "../model/__NAME__.entity";
import type { __CLASS__Repository } from "../provider/__NAME__.repository";

export interface Criar__CLASS__In {
  id?: string;
}

export class Criar__CLASS__UseCase implements UseCase<Criar__CLASS__In, __CLASS__DTO> {
  constructor(private readonly repository: Pick<__CLASS__Repository, "create">) {}

  async execute(entrada: Criar__CLASS__In): Promise<Result<__CLASS__DTO>> {
    const criado = __CLASS__.tryCreate({ ...entrada });
    if (criado.isFailure) return criado.withFail;

    // O DTO gravado é sempre o produzido pela entidade.
    const dto = __CLASS__.toDTO(criado.instance);
    const salvo = await this.repository.create(dto);
    if (salvo.isFailure) return salvo.withFail;
    return Result.ok(dto);
  }
}
