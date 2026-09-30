# Zenith Cert — Monorepo

Plataforma técnica e editorial de preparação para certificações Microsoft Cloud (DP-900, AZ-900, AI-900).

---

## 1. Arquitetura da Stack

| Camada | Tecnologia |
|---|---|
| **Monorepo** | NPM Workspaces |
| **Frontend SPA** | React 18 + Vite + TypeScript |
| **Estilização** | Tailwind CSS (Tokens do Contrato de Design) |
| **Primitivos Acessíveis** | Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`) |
| **Drag and Drop** | `dnd-kit` (com acessibilidade total por teclado) |
| **Gerenciamento de Estado/Cache** | TanStack Query v5 |
| **Validação de Schemas** | Zod (compartilhado entre cliente, scripts e servidor) |
| **Backend & Autenticação** | Firebase Auth + Cloud Firestore + Cloud Functions (Node 20 + TS) |
| **Hosting** | Firebase Hosting (SPA rewrite para `/index.html`) |
| **Testes Automatizados** | Vitest + React Testing Library |

---

## 2. Estrutura do Monorepo

```
zenith-cert/
├── apps/
│   └── web/                 # SPA React 18 + Vite + TS (Design Contract)
│       ├── src/
│       │   ├── components/  # 5 tipos de questão (Single, Multi, Dropdown, Yes/No, DND) + Radix UI
│       │   ├── screens/     # Auth, Hub de Certificações, Shell de Exame, Resultados
│       │   ├── hooks/       # useExamSession, useQuestions, useAuth
│       │   ├── lib/         # Firebase Client SDK v9 modular
│       │   ├── styles/      # Tokens Tailwind e CSS do contrato de design
│       │   └── test/        # Testes unitários com Vitest
│       ├── tailwind.config.ts
│       └── vite.config.ts
├── functions/                # Firebase Cloud Functions (Node 20 + TS)
│   └── src/
│       ├── grading/          # Correção oficial e cálculo por domínio
│       └── index.ts          # Endpoint HTTPS/Callable gradeExam
├── packages/
│   └── shared/               # Schemas Zod e Tipos TS Compartilhados
│       └── src/
│           └── question-schemas.ts
├── scripts/                  # Scripts de automação e carga de questões
│   └── upload-questions.js
├── firebase.json             # Configuração SPA Hosting + Functions
├── firestore.rules           # Regras de segurança Firestore
└── package.json              # Monorepo Workspaces Root
```

---

## 3. Comandos de Desenvolvimento

### Instalação de Dependências
```bash
npm install
```

### Iniciar o Aplicativo Web (Dev Server)
```bash
npm run dev
# ou individualmente:
npm run dev --workspace=@zenith-cert/web
```

### Executar a Suíte de Testes Automatizados (Vitest)
```bash
npm run test
# ou individualmente:
npm run test --workspace=@zenith-cert/web
```

### Compilar Todos os Workspaces para Produção
```bash
npm run build
```

### Pré-visualizar Build de Produção
```bash
npm run preview
```

### Validar / Fazer Upload de Questões para o Firestore
```bash
npx tsx scripts/upload-questions.js caminho/para/arquivo.json [service-account.json]
```

---

## 4. Variáveis de Ambiente

Crie o arquivo `apps/web/.env` baseado no `.env.example`:

```env
VITE_FIREBASE_API_KEY="SUA_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="zenith-cert.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="zenith-cert"
VITE_FIREBASE_STORAGE_BUCKET="zenith-cert.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="SEU_SENDER_ID"
VITE_FIREBASE_APP_ID="SEU_APP_ID"
```

---

## 5. Diretrizes de Design e Desenvolvimento

O Zenith Cert segue uma filosofia de design profissional, técnica e minimalista inspirada em ferramentas de engenharia de software de alta precisão. Todos os desenvolvedores e contribuintes devem seguir as seguintes diretrizes:

1. **Proibição Estrita do Uso de Emojis:**
   - **Não utilize emojis** na interface do usuário (UI), títulos, botões, badges, callouts pedagógicos ou mensagens de feedback do sistema.
   - Utilize ícones SVG limpos e padronizados ou símbolos textuais estruturais (ex: `✔`, `✖`, chevrons geométricos) quando necessário.

2. **Identidade Visual Monocromática e Cores Funcionais:**
   - A base visual é estritamente neutra (`--bg`, `--surface`, `--surface-secondary`, `--border`).
   - Cores são restritas exclusivamente a estados semânticos funcionais:
     - **Acerto / Sucesso:** `--correct-text` / `--correct-tint`
     - **Erro / Falha:** `--incorrect-text` / `--incorrect-tint`
     - **Atenção / Revisão:** `--review-text` / `--review-tint`
   - Todo estado funcional deve combinar cor, símbolo e texto explícito, garantindo conformidade com **WCAG 2.1 AA**.

3. **Arquitetura de Informação e Progressive Disclosure:**
   - Evite sobrecarga cognitiva (*wall of text* / *scroll fatigue*). Em telas densas (como relatórios de desempenho), adote padrões colapsados/expandidos sob demanda.

4. **Hierarquia Tipográfica:**
   - **Inter:** Conteúdo textual denso de leitura humana (enunciados, alternativas, justificativas e explicações).
   - **JetBrains Mono:** Metadados estruturais, códigos de questão, números de certificação, badges, tags e contadores (`tabular-nums`).

