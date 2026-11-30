import { Id } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";
import { __CLASS__, type __CLASS__Props } from "../model/__NAME__.entity";

export class __CLASS__Builder {
  private constructor(private props: __CLASS__Props) {}

  /** Começa de um registro válido. Cada teste altera só o que importa para o cenário. */
  static criar(): __CLASS__Builder {
    return new __CLASS__Builder({ id: Id.createUUID() });
  }

  comId(id: string): __CLASS__Builder {
    this.props.id = id;
    return this;
  }

  semId(): __CLASS__Builder {
    this.props.id = undefined;
    return this;
  }

  /** Devolve a entidade. Lança se as props forem inválidas, o que denuncia um teste mal montado. */
  agora(): __CLASS__ {
    const __VAR__ = __CLASS__.tryCreate({ ...this.props });
    __VAR__.validator.throwsIfFailed();
    return __VAR__.instance;
  }

  /** Devolve o DTO principal, pronto para gravar no repositório em memória. */
  dto(): __CLASS__DTO {
    return __CLASS__.toDTO(this.agora());
  }
}
