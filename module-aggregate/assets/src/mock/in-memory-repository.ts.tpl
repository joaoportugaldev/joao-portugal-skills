import { Result } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";
import type { __CLASS__Repository } from "../provider/__NAME__.repository";
__MOCK_IMPORTS__
/** Guarda só dados (DTO), como o adaptador real. */
export class __CLASS__RepositoryEmMemoria implements __CLASS__Repository {
  private readonly registros = new Map<string, __CLASS__DTO>();

  async findById(id: string): Promise<Result<__CLASS__DTO | null>> {
    const registro = this.registros.get(id);
    return Result.ok(registro ? { ...registro } : null);
  }

  async create(__VAR__: __CLASS__DTO): Promise<Result<void>> {
    if (this.registros.has(__VAR__.id)) return Result.fail("__NAME__.ja-existe");
    this.registros.set(__VAR__.id, { ...__VAR__ });
    return Result.ok();
  }
__CRUD_MOCK_METHODS__}
