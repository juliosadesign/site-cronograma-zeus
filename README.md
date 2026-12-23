# Zeus AeroDesign — Plataforma de Gestão de Sprints (UEMA)

Web App responsivo instalável como aplicativo (**PWA**) para substituir planilhas Excel na gestão de sprints, entregas e relatórios da **Equipe Zeus AeroDesign** rumo à **SAE AeroDesign Brasil**.

- **Produção:** https://aerozeus.vercel.app
- **Modo Demo Público (100% anonimizado):** clique em **"Explorar Modo Demo"** na tela de login ou acesse `https://aerozeus.vercel.app/?demo=1` (dados fictícios em `localStorage`, sem necessidade de conta).

## Funcionalidades

- **Hierarquia & Patentes**: `Desenvolvedor` (acesso total + poderes de Capitão), `Capitão`, `Co-Capitão`, `Diretor`, `Efetivado`, `Calouro`, múltiplos papéis por área e fila de aprovação de contas pela liderança.
- **11 Áreas Técnicas e Corporativas**: 8 divisões técnicas + 3 núcleos corporativos (`Marketing`, `Gestão & OKRs` e `Financeiro`) com **Espaço Privado da Área** protegido por RBAC/RLS.
- **Sprints com Dupla Validação**: visualização Kanban e Lista, status visual (`Não pronto`, `Em processo`, `Feito`), classificação de prioridade (`Crítica`, `Alta`, `Média`, `Baixa`), bloqueios entre áreas, links externos sanitizados, validação do Diretor e aprovação oficial em reunião pela liderança.
- **Equipe & Perfis**: acompanhamento de entregas aprovadas por temporada, histórico de sprints e taxa de presença em reuniões (sem pontuação individual de membros).
- **% de Conclusão de Relatórios SAE**: checklist por área técnica com cálculo automático, ajuste manual isolado por temporada (`2026`/`2027`) e previsão S-curve.
- **Design Freeze, Grafo Obsidian, Acervo & Checklist de Voo**: revisões congeladas (`MTOW`, carga paga, CG), mapa de dependências, repositório de links e lições aprendidas.
- **Chamada Quinzenal & Mural de Avisos**: reuniões gerais ou de área com `Presente`, `Justificada` e `Falta`, geração de atas e notificações opcionais via Discord/Telegram.

## Rodar localmente

```bash
npm install
npm run dev
```

Sem `.env.local`, o app roda automaticamente em **Modo Demo Local** com dados 100% anonimizados, persistência no `localStorage` e seletor de perfil no topo para testar todos os níveis de permissão.

## Testes e validações

```bash
node --experimental-strip-types --test src/lib/__tests__/domain.test.ts
npm run lint
npx tsc --noEmit
npm run build
```

## Conectar Supabase (Free Tier) e publicar na Vercel

1. Crie um projeto gratuito no [Supabase](https://supabase.com).
2. No **SQL Editor**, execute `supabase/schema.sql` e as migrations em `supabase/migrations/`.
3. Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) no `.env.local` / Vercel.
4. Em **Authentication → URL Configuration**, configure `Site URL` para `https://aerozeus.vercel.app` e adicione `https://aerozeus.vercel.app/**` em `Redirect URLs`.
5. Faça deploy conectando o repositório na [Vercel](https://vercel.com) (Free Tier).
