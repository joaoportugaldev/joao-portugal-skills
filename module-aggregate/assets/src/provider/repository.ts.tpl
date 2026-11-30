import type { Result } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";

/**
 * Persistência de __NAME__. Os comandos recebem o DTO produzido por `__CLASS__.toDTO`.
 * `findById` carrega o estado que um caso de uso vai validar e alterar; as demais leituras são consultas.
 */
export interface __CLASS__Repository {
  /** Devolve o estado gravado, ou null quando o ID não existe. */
  findById(id: string): Promise<Result<__CLASS__DTO | null>>;
  create(__VAR__: __CLASS__DTO): Promise<Result<void>>;
__CRUD_METHODS__}
