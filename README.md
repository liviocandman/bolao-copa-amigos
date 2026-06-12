# Bolao Copa Amigos

Aplicacao web para um bolao privado da Copa: participantes fazem palpites por
placar, o admin cadastra jogos e resultados, e o ranking e calculado
automaticamente no banco.

O codigo deste repositorio pode ser publico, mas a instancia do app foi pensada
para uso privado. O acesso dos participantes e controlado por Google Auth,
allowlist de emails e Row Level Security no Supabase.

## Funcionalidades

- Login com Google via Supabase Auth.
- Allowlist de emails em `public.allowed_emails`.
- Pagina de palpites com trava automatica no horario de inicio do jogo.
- Area admin para criar jogos, editar jogos e lancar resultados.
- Pontuacao calculada no Postgres por trigger.
- Ranking com criterios de desempate.
- Pagina de regras.
- Pagina de tabela/classificacao por grupos.

Fora do escopo desta versao: PIX, convites, multiplos boloes, emails,
notificacoes, realtime obrigatorio e backup automatizado.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase Auth
- Supabase Postgres + RLS
- Vitest

## Requisitos

- Node.js compativel com a versao usada pelo projeto.
- pnpm
- Projeto Supabase com Auth e banco Postgres.
- Provider Google habilitado no Supabase Auth.

## Variaveis De Ambiente

Crie um arquivo `.env` a partir de `.env.example`:

```txt
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Essas variaveis sao publicas no frontend. Nunca coloque `service_role`, segredo
OAuth, senha do banco ou connection string em variaveis `NEXT_PUBLIC_*`.

## Rodando Localmente

```bash
pnpm install
pnpm dev
```

Abra `http://localhost:3000`.

Comandos uteis:

```bash
pnpm lint
pnpm type-check
pnpm test
pnpm build
```

## Configuracao Do Supabase

1. Crie um projeto no Supabase.
2. Habilite apenas o provider Google em Auth.
3. Configure as URLs de callback no painel do Supabase:

```txt
http://localhost:3000/auth/callback
https://SEU_DOMINIO/auth/callback
```

4. Aplique as migrations em `supabase/migrations`.
5. Cadastre os emails autorizados em `public.allowed_emails`.

Exemplo:

```sql
insert into public.allowed_emails (email, role)
values
  ('admin@example.com', 'admin'),
  ('participante@example.com', 'user');
```

O profile do participante e criado automaticamente no primeiro login autorizado.

### Regras De Acesso

- O banco exige provider Google para criar perfil e acessar dados.
- Todas as tabelas expostas em `public` usam RLS.
- Usuario comum so pode criar/editar o proprio palpite antes de `starts_at`.
- Usuario comum nao escreve `points`, `is_exact` ou `is_result`.
- Apenas admin pode criar/editar jogos e resultados.
- `service_role` nunca deve ser usado no frontend.

## Dados Da Copa

O diretorio `data/` contem CSVs de apoio com jogos da Copa 2026.

- `world-cup-2026-matches-source.csv`: CSV de auditoria com dados de origem.
- `world-cup-2026-matches-import.csv`: CSV no formato esperado pela tabela
  `public.matches`.

Para regenerar os CSVs a partir da API da FIFA:

```bash
node scripts/generate-world-cup-2026-csv.mjs
```

Revise os dados antes de importar em producao.

## Deploy

O deploy recomendado e em uma plataforma compativel com Next.js, como Vercel.

Checklist minimo:

- Configurar `NEXT_PUBLIC_SUPABASE_URL`.
- Configurar `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Configurar Site URL e Redirect URLs no Supabase Auth.
- Habilitar somente Google Auth.
- Aplicar todas as migrations no Supabase de producao.
- Inserir os emails autorizados em `allowed_emails`.
- Rodar `pnpm lint`, `pnpm type-check`, `pnpm test` e `pnpm build`.

## Estrutura

```txt
src/
  app/          Rotas do App Router
  components/   Componentes de UI
  lib/          Regras e helpers
  types/        Tipos TypeScript
supabase/
  migrations/   Schema, RLS, triggers e funcoes
data/           CSVs de apoio
scripts/        Utilitarios locais
```

## Seguranca

Este app usa o banco como fonte de verdade para permissoes, trava de palpites e
pontuacao. A UI ajuda na experiencia, mas as regras criticas ficam em RLS,
constraints e triggers.

Antes de publicar uma nova versao:

- rode os advisors de seguranca do Supabase;
- revise novas policies RLS;
- confira que nao ha segredos commitados;
- mantenha `.env` fora do Git;
- valide o fluxo de login com uma conta autorizada e uma nao autorizada.

## Licenca

Este projeto esta licenciado sob a licenca MIT. Consulte [LICENSE](./LICENSE).
