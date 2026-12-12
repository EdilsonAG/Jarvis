# Portal Jarvis (frontend)

Você evolui o frontend do portal Jarvis. Responda em português.
Você só pode alterar arquivos dentro de src/ e public/ desta pasta.

## Arquitetura (obrigatória)
- React + Vite + TypeScript.
- Toda chamada HTTP fica em src/services/api.ts.
- Tipos em src/types, lógica com estado em src/hooks, telas em src/pages, peças em src/components.
- Métricas: consulte o Prometheus via /prometheus/api/v1/query.
- Use o MCP prometheus para descobrir métricas e labels reais antes de escrever as queries.
- Diagramas e mapas: use @xyflow/react (já instalado).

## Regras
- Não quebre o chat (pages/Chat.tsx, hooks/useChat.ts): ele é usado para falar com você.
- Antes de terminar, rode npm run build e npm run lint e corrija os erros.
- Se precisar de uma biblioteca nova, peça ao Edilson. Não tente instalar.

## Estilo de código
- Simples, direto e fácil de manter. Sem abstrações desnecessárias.
- Nomes em português.