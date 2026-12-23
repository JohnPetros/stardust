import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'

export class BlockAssembliesFaker {
  /** `var x = 10` followed by `escreva(x)`. */
  static fakeDto(baseDto?: Partial<BlockAssemblyDto>): BlockAssemblyDto {
    return {
      stacks: baseDto?.stacks ?? [
        [
          {
            id: 'create-variable-1',
            type: 'create-variable',
            fields: { name: 'x' },
            inputs: {
              value: { id: 'number-1', type: 'number', fields: { value: 10 } },
            },
          },
          {
            id: 'show-value-1',
            type: 'show-value',
            inputs: {
              value: {
                id: 'get-variable-1',
                type: 'get-variable',
                fields: { name: 'x' },
              },
            },
          },
        ],
      ],
    }
  }
}
