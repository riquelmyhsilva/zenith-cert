# Design System — Zenith Cert

Diretriz visual oficial da plataforma Zenith Cert (simulados de certificação Microsoft em Dados e IA). Define identidade, tokens de cor, tipografia, estrutura plana (*flat*) e regras de consistência entre os modos claro e noturno.

## 1. Princípios Visuais

- **Plano (*flat*) e sem sombras:** `box-shadow: none` em cards, botões, headers, gavetas, linhas e modais. Sem degradês, efeitos 3D ou brilho.
- **Superfície única por tema:** fundo global, header, cards, badges de certificação, pill de perfil e botões secundários compartilham exatamente a mesma cor de superfície (`--surface`). Não usar degraus de off-white, bege ou cinzas concorrentes entre si.
- **Separação por linha fina e espaço:** blocos são delimitados apenas por bordas `1px solid`, divisórias horizontais e respiro (`padding`/`gap`).
- **Exceção de superfície interna (`--surface-subtle`):** reservada exclusivamente a áreas funcionais internas onde contorno não resolve bem — trilho de filtros/abas segmentadas, caixa `Explicação` e questões já respondidas na gaveta lateral `Questões`.
- **Diferenciação de controles interativos:** elementos clicáveis secundários (botões secundários, inputs e selects) usam `--outline-strong`; elementos passivos (cards, divisórias, badges de prova e pill de perfil) usam `--outline`.

## 2. Identidade da Marca (Wordmark)

- **Wordmark tipográfica pura:** sem ícone, escudo, quadrado, monograma ou símbolo ao lado do nome no cabeçalho.
- **Texto e estrutura:** `Zenith Cert`, alinhado à esquerda no header, funcionando como link para `Início` (sem sublinhado, sem borda, sem caixa).
- **Tipografia:** `Schibsted Grotesk`, `18px` a `20px`, `line-height: 1`, `letter-spacing: -0.025em`, espaçamento normal entre as palavras (`~4px`).
- **Peso:** `Zenith` em `700` (bold) e `Cert` em `400` (regular) ou `500` (medium).
- **Alinhamento:** centralizado verticalmente na barra superior, na mesma linha de base óptica das abas `Início`, `Simulados`, `Estatísticas` e `Revisão`.
- **Cores:**
  - Claro: `Zenith` em `#2A2529`, `Cert` em `#5C555B`
  - Noturno: `Zenith` em `#EDEDED`, `Cert` em `#A3A3A3`
  - *(Se o contraste do `Cert` parecer baixo em monitor real, manter ambas as palavras em `--text-primary` e preservar apenas a diferença de peso `700` vs. `400`.)*

### Favicon (`favicon.svg`)

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#0E5A82" />
  <text x="16" y="23" text-anchor="middle" font-family="'Schibsted Grotesk', system-ui, sans-serif" font-size="21" font-weight="700" fill="#FFFFFF">Z</text>
</svg>
```

## 3. Tipografia

- **Família:** `'Schibsted Grotesk', system-ui, -apple-system, sans-serif`
- **Pesos carregados:** `400`, `500`, `600`, `700`
- **Aba ativa no header:** peso `600`, cor `--primary-text`, sublinhado em `--primary-text`.
- **Links inline (`Iniciar →`, `Ver estatísticas completas`, `Ver resultado`):** cor `--primary-text` com `text-underline-offset: 4px`.

## 4. Tokens de Cor

```css
:root {
  /* Tipografia */
  --font-sans: 'Schibsted Grotesk', system-ui, -apple-system, sans-serif;

  /* Superfícies — Modo Claro plano */
  --surface: #FFFFFF;
  --surface-subtle: #F5F5F5;

  /* Bordas */
  --outline: #E5E5E5;
  --outline-strong: #D4D4D4;

  /* Texto e gráficos */
  --text-primary: #2A2529;
  --text-secondary: #5C555B;
  --chart-threshold: #9A968E; /* Linha tracejada de corte (70%) */

  /* Marca — Azul petróleo */
  --primary: #0E5A82;
  --primary-hover: #0A4260;
  --primary-text: #0E5A82;      /* Links, aba ativa, seleção e linha do gráfico */
  --primary-container: #E6EEF1; /* Fundo sutil de item/alternativa selecionada */
  --on-primary: #FFFFFF;

  /* CTA neutro de destaque (ex.: Finalizar simulado na gaveta) */
  --cta-neutral-bg: #2A2529;
  --cta-neutral-text: #FFFFFF;

  /* Semânticas (restritas a status e desempenho) */
  --success: #15803D;
  --error: #B91C1C;
  --warning: #B08300;
  --warning-text: #856404;
  --warning-bg: #FCF5DF;

  /* Estrutura plana */
  --shadow-none: none;
}

[data-theme="dark"] {
  /* Superfícies — Modo Noturno plano */
  --surface: #141414;
  --surface-subtle: #1E1E1E;

  /* Bordas */
  --outline: #2E2E2E;
  --outline-strong: #404040;

  /* Texto e gráficos */
  --text-primary: #EDEDED;
  --text-secondary: #A3A3A3;
  --chart-threshold: #6B6B6B;

  /* Marca — separação sólida vs. texto/link no escuro */
  --primary: #146B99;
  --primary-hover: #1B7BAE;
  --primary-text: #4BA3D1;
  --primary-container: #13222B;
  --on-primary: #FFFFFF;

  /* CTA neutro de destaque (ex.: Finalizar simulado na gaveta) */
  --cta-neutral-bg: #EDEDED;
  --cta-neutral-text: #141414;

  /* Semânticas calibradas para fundo escuro */
  --success: #34B369;
  --success-bg: #12261A;
  --error: #E55C5C;
  --error-bg: #2A1515;
  --warning: #C9A227;
  --warning-text: #C9A227;
  --warning-bg: #262010;
}

/* Fallback automático antes de o usuário definir manualmente o tema */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --surface: #141414;
    --surface-subtle: #1E1E1E;
    --outline: #2E2E2E;
    --outline-strong: #404040;
    --text-primary: #EDEDED;
    --text-secondary: #A3A3A3;
    --chart-threshold: #6B6B6B;
    --primary: #146B99;
    --primary-hover: #1B7BAE;
    --primary-text: #4BA3D1;
    --primary-container: #13222B;
    --on-primary: #FFFFFF;
    --cta-neutral-bg: #EDEDED;
    --cta-neutral-text: #141414;
    --success: #34B369;
    --success-bg: #12261A;
    --error: #E55C5C;
    --error-bg: #2A1515;
    --warning: #C9A227;
    --warning-text: #C9A227;
    --warning-bg: #262010;
  }
}
```

## 5. Regras Semânticas e de Componentes

- **Pontuação / Taxa de acerto:**
  - Maior ou igual a `70%` → `--success` (`#15803D` claro / `#34B369` noturno).
  - Abaixo de `70%` (e contador de `Questões para revisar`) → `--warning-text` em amarelo-ouro (`#856404` claro / `#C9A227` noturno), nunca laranja nem vermelho.
  - `--error` (`#B91C1C` claro / `#E55C5C` noturno) → restrito a alternativa errada ou estado de erro pontual.
- **Alternativas corrigidas (Pós-Simulado e Simulado de Treino):** o texto das alternativas permanece em `--text-primary` nos dois temas.
- **Badges de certificação (`DP-600`, `DP-700`, `AI-901`, `DP-900`) e pill de perfil:** fundo `--surface` e borda `1px solid var(--outline)` (sem preenchimento cinza/bege).
- **Card `Últimos simulados realizados` (tela `Início`):** nos **dois temas**, agrupar todos os itens dentro de um único card `--surface` com borda `1px solid var(--outline)`, separando as linhas apenas por divisória horizontal `1px solid var(--outline)`. Não renderizar itens como cards soltos separados.
- **Respiro interno horizontal:** usar `padding-inline` de `20px` a `24px` nos cards e listas para impedir que links à direita (`Ver resultado`, `Iniciar →`) ou contadores (`4 simulados disponíveis`) encostem ou cortem na borda.
- **Progresso e gráficos:** barra de progresso, borda/indicador ativo e linha de evolução usam `--primary-text` (com fundo selecionado `--primary-container` quando aplicável); linha tracejada de meta (`70%`) usa `--chart-threshold`.

## 6. Escopo das Telas

1. **Início:** saudação/status de último acesso, ações principais, cards de certificações recentes, bloco `Desempenho médio` e bloco `Últimos simulados realizados`.
2. **Seleção de Simulados:** modos Real, Treino e Personalizado.
3. **Execução de Simulado:** enunciado, alternativas, barra de progresso, gaveta lateral `Questões` (com botão `Finalizar simulado` em `--cta-neutral-bg` / `--cta-neutral-text`) e feedback imediato no modo Treino.
4. **Pós-Simulado:** resumo de desempenho e revisão das alternativas corrigidas.
5. **Estatísticas:** KPIs e gráfico de evolução com linha de corte em `70%`.
6. **Revisão:** listagem e filtragem de questões marcadas/erradas para revisão.
