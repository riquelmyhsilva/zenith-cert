# Badges de Certificação

Coloque aqui os emblemas oficiais das certificações (em `.svg` ou `.png`, nomeados em minúsculas pelo código do exame):

- `dp-900.svg` / `dp-900.png` (Azure Data Fundamentals)
- `dp-700.svg` / `dp-700.png` (Fabric Data Engineer Associate)
- `dp-600.svg` / `dp-600.png` (Fabric Analytics Engineer Associate)
- `ai-901.svg` / `ai-901.png` (Azure AI Fundamentals)
- `az-900.svg` / `az-900.png` (Azure Fundamentals)

O componente `CertificationBadge.tsx` tenta carregar primeiro `.svg`, depois `.png` e, se nenhum arquivo existir, exibe um escudo vetorial plano compatível com os modos claro e noturno.
