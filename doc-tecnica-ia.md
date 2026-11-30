# Documentação Técnica — Configuração da IA e Prompt do Sistema

> Projeto: **gestão automática e inteligente de portfólio**
> Arquivo principal: `src/lib/gemini.server.ts`

---

## 1. Visão Geral

O sistema suporta **dois provedores de IA** intercambiáveis. Você escolhe qual usar editando apenas o arquivo `.env` — sem alterar nenhum código-fonte.

```
┌─────────────┐          ┌────────────────────────┐
│   .env      │──────────▶  gemini.server.ts       │
│ AI_PROVIDER │          │  decide qual IA chamar  │
└─────────────┘          └───────────┬────────────┘
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
            Google Gemini                  Microsoft Copilot Studio
         (GEMINI_API_KEY)         (COPILOT_STUDIO_DIRECT_LINE_SECRET)
```

---

## 2. Arquivo de Configuração — `.env`

**Localização:** `smart-portfolio-guardian/.env`

Este é o **único arquivo que você precisa editar** para trocar de IA. Ele nunca deve ser commitado no Git (já está no `.gitignore`).

### 2.1 Usando o Google Gemini (padrão)

```env
AI_PROVIDER=gemini

GEMINI_API_KEY=cole-sua-chave-aqui
GEMINI_MODEL=gemini-3.8-flash

# Opcional: modelo de fallback automático em caso de erro 503/429
GEMINI_FALLBACK_MODEL=
```

**Onde obter a chave:** https://aistudio.google.com/apikey

---

### 2.2 Usando o Microsoft Copilot Studio

Escolha **uma** das duas opções abaixo:

#### Opção A — Direct Line API (recomendado)

```env
AI_PROVIDER=copilot_studio

COPILOT_STUDIO_DIRECT_LINE_SECRET=cole-sua-chave-aqui

# URL padrão — não precisa alterar na maioria dos casos
COPILOT_STUDIO_DIRECT_LINE_URL=https://directline.botframework.com/v3/directline
```

> **Onde obter a Direct Line Secret:**
> 1. Acesse [make.powerplatform.com](https://make.powerplatform.com)
> 2. Abra seu agente → clique em **Canais**
> 3. Selecione **Direct Line**
> 4. Copie a **Secret Key**

#### Opção B — Webhook HTTP (Power Automate / HTTP Trigger)

```env
AI_PROVIDER=copilot_studio

COPILOT_STUDIO_WEBHOOK_URL=https://prod-xx.eastus.logic.azure.com/...
COPILOT_STUDIO_API_KEY=chave-opcional-de-autenticacao
```

---

### 2.3 Regra de prioridade

| `AI_PROVIDER` | Resultado |
|---|---|
| `gemini` (ou vazio) | Usa o Google Gemini |
| `copilot_studio` | Usa o Copilot Studio |
| Qualquer outro valor | Cai para Gemini |

> [!IMPORTANT]
> As variáveis do provedor **inativo** são ignoradas pelo código — você pode deixá-las comentadas ou vazias. Mas se `AI_PROVIDER=copilot_studio` e nenhuma chave Copilot estiver preenchida, o sistema lança um erro na hora de executar a análise.

---

## 3. Onde Está o Prompt do Sistema

O prompt que instrui a IA como se comportar está em:

**[`src/lib/gemini.server.ts` — linhas 26 a 568](file:///c:/Users/Vinicius/Documents/Desenvolvimento/GPP/smart-portfolio-guardian/src/lib/gemini.server.ts#L26-L568)**

```ts
// linha 26
export const GEMINI_FIXED_PROMPT = `
  # AGENTE INTELIGENTE DE ANÁLISE DE PROJETOS DE PD&I E PORTFÓLIO DE INOVAÇÃO
  ...
  (542 linhas de instruções)
  ...
`;
```

### 3.1 Estrutura do Prompt

O prompt está dividido em 12 seções:

| Seção | Conteúdo |
|---|---|
| **1. Identidade e Papel** | Define que a IA é um Consultor Sênior de PD&I com 20+ anos de experiência |
| **2. Missão Principal** | O que a IA deve identificar: enquadramento Lei do Bem, ESG, riscos, financiamentos, etc. |
| **3. Contexto e Dados** | Quais dados a IA recebe: projetos, atividades, ESG, financiamentos |
| **4. Metodologia** | Passo a passo: qualidade de dados → PD&I → ESG → financeiro → scoring |
| **5–11. Regras específicas** | Regras para Lei do Bem, ESG, análise financeira, scoring, clusters, fomentos |
| **12. Formato de Saída** | Estrutura JSON obrigatória que a IA deve retornar (alimenta os cards/gráficos da UI) |

### 3.2 Como o Prompt é Usado

O prompt é injetado de formas diferentes dependendo do provedor:

```
Gemini:
  system_instruction = GEMINI_FIXED_PROMPT   ← instrução de sistema
  user message       = dados do portfólio    ← dados enviados pelo usuário

Copilot Studio (Direct Line):
  1ª mensagem = GEMINI_FIXED_PROMPT + dados  ← tudo concatenado em uma mensagem
```

> [!NOTE]
> O nome da variável é `GEMINI_FIXED_PROMPT` por razões históricas, mas o conteúdo é **independente de provedor** — funciona igual para Gemini e Copilot Studio.

---

## 4. Como Editar o Prompt

Abra o arquivo [`src/lib/gemini.server.ts`](file:///c:/Users/Vinicius/Documents/Desenvolvimento/GPP/smart-portfolio-guardian/src/lib/gemini.server.ts#L26):

```ts
// LINHA 26 — início do prompt
export const GEMINI_FIXED_PROMPT = `
  # Altere o texto aqui...
`;
// LINHA ~568 — fim do prompt
```

> [!WARNING]
> Após editar o prompt, rode `npm run build` para garantir que não há erros de sintaxe (aspas, templates literals, etc.). O prompt usa template literal (crase), então não pode conter crases soltas dentro do texto.

---

## 5. Resumo dos Arquivos Relevantes

| Arquivo | Função |
|---|---|
| [`.env`](file:///c:/Users/Vinicius/Documents/Desenvolvimento/GPP/smart-portfolio-guardian/.env) | **Edite aqui** — chaves e provedor ativo |
| [`.env.example`](file:///c:/Users/Vinicius/Documents/Desenvolvimento/GPP/smart-portfolio-guardian/.env.example) | Modelo de referência com todas as variáveis disponíveis |
| [`src/lib/gemini.server.ts`](file:///c:/Users/Vinicius/Documents/Desenvolvimento/GPP/smart-portfolio-guardian/src/lib/gemini.server.ts) | Lógica de integração com a IA + prompt do sistema (linha 26) |

---

## 6. Fluxo Completo — Do `.env` à Chamada de IA

```
App inicia análise
      │
      ▼
loadEnvFiles()           ← lê .env e .env.local
      │
      ▼
getAiProvider()          ← lê AI_PROVIDER → "gemini" ou "copilot_studio"
      │
      ├─── "gemini" ──────▶ getGeminiConfig()   → checa GEMINI_API_KEY
      │                     callGeminiWithRetry() → até 3 tentativas + fallback model
      │
      └─── "copilot_studio" ▶ getCopilotStudioConfig() → checa DIRECT_LINE_SECRET ou WEBHOOK_URL
                              generateWithCopilotStudio() → chama a API correspondente
```
