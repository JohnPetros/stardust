---
alwaysApply: false
---
# Regras da Camada Database (db)

## Visao Geral

A camada **Database (db)** implementa persistencia no server atraves de `repositories` (gateways) que isolam o dominio dos detalhes do banco.

| Item | Definicao |
| --- | --- |
| **Objetivo** | Persistir/consultar dados sem vazar detalhes de Supabase/PostgreSQL para o core. |
| **Responsabilidades** | Implementar `repositories` do core; manter `mappers` DB <-> dominio; encapsular erros do banco. |
| **Nao faz** | Regra de negocio; retornar tipos gerados do banco para fora da camada. |

## Estrutura de Diretorios

| Caminho | Finalidade |
| --- | --- |
| `apps/server/src/database/` | Raiz da camada. |
| `apps/server/src/database/supabase/` | Integracao Supabase/PostgreSQL. |
| `apps/server/src/database/supabase/repositories/` | Implementacoes concretas (ex: `apps/server/src/database/supabase/repositories/SupabaseRepository.ts`). |
| `apps/server/src/database/supabase/types/Database.ts` | Tipos gerados do banco (nao devem vazar). |
| `apps/server/supabase/migrations` | Migracoes. |
| `apps/server/supabase/schemas/schema.sql` | Schema SQL. |

## Regras

- **Contracts first**: `repository` implementa interfaces definidas no core.
- **Mappers explicitos**
  - Ao ler: DB shape -> entidade/estrutura do dominio.
  - Ao escrever: entidade/estrutura -> DB shape.
- **Erros**: encapsular/converter erros do Postgres/Supabase quando necessario.

> ⚠️ Proibido: retornar tipos gerados (ex: `Database.ts`) fora de `apps/server/src/database/**`.

### Anti-padrão: funções soltas em mappers Drizzle

**O que foi feito:**
Mappers em `apps/server/src/database/drizzle/mappers/` declaravam funções auxiliares no escopo do módulo, fora da classe do mapper.

```ts
export class DrizzleSolutionMapper {
  static toEntity(row: DrizzleSolution): Solution {
    return Solution.create({ ...publication(row) /* ... */ })
  }
}

function publication(row: DrizzleSolution) {
  return { slug: row.slug, challengeId: row.challengeId }
}
```

**Por que está errado:**
A conversão fica dividida entre a classe e o módulo: a classe deixa de concentrar o mapeamento e os auxiliares não declaram a qual mapper pertencem.

**O que deve ser feito:**
Declare cada auxiliar como método `private static` do próprio mapper e chame-o pelo nome da classe, não por `this`, pois repositories passam métodos do mapper como referência (ex: `rows.map(DrizzleSolutionMapper.toEntity)`).

```ts
export class DrizzleSolutionMapper {
  static toEntity(row: DrizzleSolution): Solution {
    return Solution.create({ ...DrizzleSolutionMapper.publication(row) /* ... */ })
  }

  private static publication(row: DrizzleSolution) {
    return { slug: row.slug, challengeId: row.challengeId }
  }
}
```

### Anti-padrão: condição verificada em leitura separada da escrita

**O que foi feito:**
O rascunho de blocos só podia ser gravado enquanto a tentativa estivesse na posição da questão. A posição era conferida na leitura da tentativa, mas o `UPDATE` filtrava apenas a tentativa e seu dono.

```ts
const attempt = await repository.findByUserAndStar(userId, starId) // posição conferida aqui
await database
  .update(storyAttemptModel)
  .set({ blockDrafts })
  .where(this.ownedAttempt(attempt)) // sem a condição
```

**Por que está errado:**
Outra requisição pode aprovar a resposta e avançar a tentativa entre a leitura e a escrita. O `UPDATE` continua encontrando a linha e grava um rascunho que já não deveria ser aceito. A validação feita antes da escrita não protege o dado contra concorrência.

**O que deve ser feito:**
Repita no `where` da própria escrita a condição que a autoriza, use `returning` e converta o resultado vazio no erro de conflito do Core.

```ts
const rows = await database
  .update(storyAttemptModel)
  .set({ blockDrafts })
  .where(
    and(
      this.ownedAttempt(attempt),
      eq(storyAttemptModel.continuationPosition, questionPosition.value),
    ),
  )
  .returning({ id: storyAttemptModel.id })

if (!rows.length) throw new StoryAttemptPositionConflictError()
```

Cubra o caso em um teste de rota em que o estado muda depois da leitura e antes da escrita.

## Organizacao e Nomeacao

- Repositories: `Supabase<Entidade>Repository` quando a implementacao for especifica.
- Mappers: metodos como `toEntity` e `toSupabase` (ou `toDrizzle`).

## Exemplo

```ts
// Exemplo ilustrativo (nomes concretos variam por dominio)
export class SupabaseUsersRepository /* extends SupabaseRepository */ {
  async findById(userId) {
    // query no supabase
    // mapper: toEntity
    return null
  }
}
```

## Integracao com Outras Camadas

- **Permitido**: depender do client do Supabase e tipos gerados; depender de entidades/estruturas e interfaces do core.
- **Proibido**: o core importar `apps/server/src/database/**`.
- **Contrato**: interfaces de repository no core.
- **Direcao**: controllers/jobs/tools instanciam repositories e injetam em use-cases.

## Checklist (antes do PR)

- Interface de repository no core existe.
- Repository retorna dominio (nao tipos do banco).
- Mapper cobre leitura e escrita.
- Erros de banco sao tratados/convertidos.

## Notas

- O server usa Supabase como integracao principal.
- Tooling: `documentation/tooling.md`.

## Transição aprovada: Drizzle e SSE (Issue #602)

As convenções Supabase acima descrevem o adapter legado. Para a entrega da Issue #602, prevalecem as seguintes convenções aprovadas; elas não autorizam alterar contratos de domínio:

- Implementações em `apps/server/src/database/drizzle/`, chamadas `Drizzle<Entidade>Repository`; schemas e tipos SQL ficam nessa camada. Os novos paths constam como Create no mapa da Spec.
- Organização adaptada de Scoops para StarDust: models/<domínio> declara constantes pgTable/pgEnum em arquivos kebab-case; types/entities/<domínio> deriva rows/inserts desses models; mappers/<domínio> e repositories/<domínio> preservam classes/ports. schema.ts apenas agrega os models; DrizzleRepository fica na raiz do adapter. Classes/tipos seguem PascalCase. SQL identifiers e fronteiras Core permanecem intactos.
- Constructor recebe conexão Drizzle e contexto de acesso explícito, composto pelo Server. Não derive identidade do payload, de JWT apenas decodificado ou da conexão privilegiada; não use contexto system como fallback.
- Interfaces de repository existentes no Core permanecem intactas, com os mesmos métodos, entradas e retornos. Mappers explícitos traduzem rows/projeções para domínio e usam `toEntity`/`toDrizzle`; nenhum row, query builder ou transaction client atravessa para o Core.
- Ownership é aplicado nas consultas privadas usando a identidade verificada. God Account é verificado antes da composição administrativa. Jobs recebem system explicitamente. Filtros de autorização não substituem regras de negócio dos use cases.
- Bootstrap de API key preserva AuthenticateApiKeyUseCase: contexto public admite apenas findByHash com hash produzido pelo provider, internamente à borda de autenticação; não concede listagem/escrita de chaves ou acesso a repositories privados. Chave inválida/revogada falha antes da composição de negócio, e não há fallback system.
- A sessão do Backoffice segue a mesma regra: `findByHash` em `BackofficeSessionsRepository` é a única operação com acesso public, com o hash produzido pelo provider; `add`, `revoke` e os repositories de planos aplicados e de troca de nome exigem acesso `god`. Não há outras consultas públicas por hash.
- Replacements de relações e persistência de um agregado usam transação local; SQL é parametrizado. Efeitos externos não entram na transação. Erros SQL são convertidos para os erros públicos existentes sem revelar SQL ou credenciais.
- Migrations versionadas em `apps/server/src/database/drizzle/migrations/` representam o schema final legado, incluindo constraints, índices, FKs, defaults, views, funções e triggers necessários. Drizzle Kit gera artefatos de schema; SQL de objetos não representáveis e segurança é versionado em migrations customizadas. Não edite manualmente snapshots/SQL classificados como Generate.
- Dev/produção adotam a baseline apenas após preflight de catálogo e histórico; não há reset remoto nem backfill implícito. Remoção de RLS exige revogar acesso direto, inclusive funções SECURITY DEFINER e grants de PUBLIC/default privileges; Auth, storage de infraestrutura e cron não são redesenhados.
- Um pool por processo, fechamento no shutdown e migrations no pipeline. Validação por testes reais de rota e scripts; não criar testes dedicados de repositories, mappers, tipos ou fixtures.
