import type { Query } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";

/** Leitura por ID para exibição. Devolve null quando o ID não existe. */
export interface Buscar__CLASS__PorIdQuery extends Query<{ id: string }, __CLASS__DTO | null> {}
