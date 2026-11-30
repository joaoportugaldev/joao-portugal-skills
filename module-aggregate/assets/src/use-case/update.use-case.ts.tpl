import { Result, type UseCase } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";
import { __CLASS__ } from "../model/__NAME__.entity";
import type { __CLASS__Repository } from "../provider/__NAME__.repository";

export interface Atualizar__CLASS__In {
  id: string;
}

export class Atualizar__CLASS__UseCase implements UseCase<Atualizar__CLASS__In, __CLASS__DTO> {
  constructor(private readonly repository: Pick<__CLASS__Repository, "findById" | "update">) {}

  async execute({ id, ...alteracoes }: Atualizar__CLASS__In): Promise<Result<__CLASS__DTO>> {
    // Carrega o estado (DTO) pelo repositório e reconstrói a entidade.
    const encontrado = await this.repository.findById(id);
    if (encontrado.isFailure) return encontrado.withFail;
    if (!encontrado.instance) return Result.fail("__NAME__.nao-encontrado");

    const atualizado = __CLASS__.tryCreate({ ...encontrado.instance, ...alteracoes, updatedAt: new Date() });
    if (atualizado.isFailure) return atualizado.withFail;

    const dto = __CLASS__.toDTO(atualizado.instance);
    const salvo = await this.repository.update(dto);
    if (salvo.isFailure) return salvo.withFail;
    return Result.ok(dto);
  }
}
