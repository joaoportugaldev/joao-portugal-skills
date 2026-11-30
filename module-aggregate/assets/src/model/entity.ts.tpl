import { Entity, Id, Result, type EntityProps } from "__SHARED_PACKAGE__";
import type { __CLASS__DTO } from "../dto/__NAME__.dto";

export interface __CLASS__Props extends EntityProps {}

export class __CLASS__ extends Entity<__CLASS__, __CLASS__Props> {
  private constructor(props: __CLASS__Props) {
    super(props);
  }

  static tryCreate(props: __CLASS__Props): Result<__CLASS__> {
    const id = Id.tryCreate(props.id);
    if (id.isFailure) return Result.fail("__NAME__.id-invalido");
    return Result.ok(new __CLASS__({ ...props, id: id.instance.value }));
  }

  static toDTO(__VAR__: __CLASS__): __CLASS__DTO {
    return {
      ...__VAR__.props,
      id: __VAR__.id,
      createdAt: __VAR__.createdAt,
      updatedAt: __VAR__.updatedAt,
      deletedAt: __VAR__.deletedAt,
    };
  }
}
