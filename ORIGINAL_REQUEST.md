# Original User Request

## 2026-09-11T23:39:45Z

Refatorar a apresentação e fluxo de seleção dos simulados no Zenith Cert, transformando a página principal ("Simulados") em uma grade visual limpa com os exames disponíveis, onde o clique em um exame (ex: DP-700) navega para uma tela/página dedicada daquela certificação com detalhes do exame e configuração dos modos de execução.

Working directory: /home/rx/Documents/zenith-cert
Integrity mode: demo

## Requirements

### R1. Grade Visual de Exames no Hub
A tela de Simulados deve apresentar uma grade limpa e moderna dos exames (ativos e em preparação) sem botões de início imediato ou modais diretos nos cards. Cada card de exame deve destacar a identificação da certificação (badge, provedor, título, descrição concisa e status), funcionando como ponto de entrada clicável para a página dedicada do respectivo exame.

### R2. Navegação e Roteamento para Tela Dedicada do Exame
Ao selecionar um exame na grade (ex: DP-700), o sistema deve navegar para uma tela/página dedicada (ex: `/simulados/dp-700`), mantendo compatibilidade com histórico de navegação do navegador (botão voltar / URL direta) e com o roteamento SPA existente no Firebase Hosting. A tela dedicada deve fornecer botão e navegação intuitiva para retornar à grade geral de simulados.

### R3. Tela Dedicada de Configuração do Simulado
A tela dedicada da certificação deve exibir a visão estruturada do exame selecionado (título, provedor, descrição detalhada, tópicos/domínios oficiais com quantitativo de questões disponíveis e tempo estimado) e disponibilizar a seleção clara do modo de execução desejado:
1. **Modo Simulado Oficial**: tempo cronometrado e quantidade oficial de questões do exame, sem gabarito imediato.
2. **Modo Prática / Estudo**: sem limite rígido de tempo, com feedback e explicações imediatas por questão.
3. **Modo Personalizado**: personalização de quantidade de questões e filtro por tópicos/domínios específicos do exame.

### R4. Suporte a Sessão Ativa e Compatibilidade com Execução do Exame
Caso haja uma sessão ativa/pausada para o exame selecionado, a interface deve alertar o usuário e disponibilizar as opções de retomar a sessão em andamento ou descartá-la para iniciar uma nova tentativa. O acionamento de qualquer modo deve inicializar a sessão de exame com a configuração correspondente (`ExamConfig`) e transicionar adequadamente para o fluxo de execução (`ExamScreen`).

### R5. Integridade do Sistema e Testes Automatizados
Todas as suítes de testes automatizados do monorepo devem ser atualizadas para cobrir o novo fluxo de navegação e componentes, garantindo que testes de regressão, testes unitários de componentes e o build de produção executem com 100% de sucesso.

## Verification Resources
- Testes existentes de componentes de exame e navegação: `apps/web/src/test/exam-card.test.tsx` e `apps/web/src/test/`
- Definições e registros oficiais dos exames: `packages/shared/src/exam-definitions.ts`
- Comandos de verificação:
  - `npm run test --workspace=@zenith-cert/web` (execução da suíte Vitest)
  - `npm run build` (compilação TypeScript e Vite de todos os workspaces)

## Acceptance Criteria

### Navegação e Interface
- [ ] A página principal de Simulados exibe uma grade limpa de cards de certificação, sem botões de ação imediata em cada card.
- [ ] O clique em um card de exame direciona o usuário para a rota/tela específica daquela certificação (ex: `/simulados/dp-700` ou similar compatível com SPA).
- [ ] A tela dedicada da certificação inclui botão de navegação para retornar ao Hub de Simulados.
- [ ] O histórico do navegador (botão Voltar / Avançar) funciona adequadamente entre o Hub e a página do exame.

### Configuração e Modos de Exame
- [ ] A página dedicada exibe os metadados do exame, incluindo lista de tópicos/domínios oficiais e contagem de questões.
- [ ] A página dedicada permite ao usuário escolher entre Modo Oficial, Modo Estudo e Modo Personalizado (com seleção de tópicos e quantidade).
- [ ] Iniciar qualquer um dos modos dispara a sessão com os parâmetros corretos (`mode`, `timeLimitMinutes`, `certification`, `topic`, `count`).
- [ ] Caso exista sessão ativa pausada, as opções de retomada ou descarte são apresentadas e operam corretamente.

### Qualidade e Confiabilidade de Código
- [ ] `npm run build` compila com sucesso em todos os workspaces (`@zenith-cert/shared`, `@zenith-cert/web`, `functions`) sem erros de tipagem TypeScript.
- [ ] `npm run test --workspace=@zenith-cert/web` executa sem falhas em todos os testes unitários e de integração.
