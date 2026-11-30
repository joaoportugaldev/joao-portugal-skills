import type { __CLASS__Props } from "../model/__NAME__.entity";

/**
 * DTO principal do agregado: o estado completo da entidade. Identidade e datas de auditoria
 * são sempre preenchidas, porque o DTO sai da entidade ou de uma linha já gravada.
 */
export interface __CLASS__DTO extends Omit<__CLASS__Props, "id" | "createdAt" | "updatedAt" | "deletedAt"> {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}
