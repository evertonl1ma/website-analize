# Website Analyzer - Sistema de Análise de Sites com IA

## Visão Geral

O Website Analyzer é uma solução completa de análise de sites desenvolvida em Node.js que utiliza inteligência artificial para avaliar automaticamente o conteúdo de qualquer website. O sistema emprega múltiplos agentes especializados para detectar diferentes tipos de conteúdo e características, fornecendo uma análise abrangente e pontuação de risco.

## Características Principais

### 🤖 Agentes de IA Especializados

O sistema utiliza cinco agentes de inteligência artificial especializados, cada um focado em uma área específica de análise:

1. **BettingAgent** - Detecta sites de apostas e jogos de azar
2. **IllicitContentAgent** - Identifica conteúdo ilícito e atividades criminosas
3. **PornographyAgent** - Detecta conteúdo pornográfico ou adulto
4. **ContactFormAgent** - Localiza formulários de contato e informações de contato
5. **PriceComparisonAgent** - Extrai e compara preços de produtos

### 🔍 Análise Multicamada

Cada agente utiliza múltiplas técnicas de análise:
- **Análise de palavras-chave** com densidade e relevância
- **Análise de estrutura HTML** para elementos específicos
- **Análise de URL** para padrões suspeitos
- **Análise semântica com IA** usando modelos de linguagem avançados
- **Análise de imagens** (URLs, metadados e moderação visual via Sightengine.com)


### 📸 Análise Visual de Imagens

Integração com a API da [Sightengine.com](https://sightengine.com/) para:
- Detecção de nudez (sexual activity, sexual display, raw nudity)
- Classificação de conteúdo racy (sugestivo)
- Análise de armas, drogas e gore (opcional, configurável)

Isso adiciona uma camada robusta de verificação visual, complementando a análise textual e de metadados.

### 🌐 Web Scraping Inteligente

Sistema de extração de conteúdo com fallback automático:
- **Axios + Cheerio** para sites estáticos (rápido)
- **Puppeteer** para sites com JavaScript (robusto)
- Tratamento automático de redirects e timeouts
- Extração de metadados (título, descrição, imagens)

### 📊 Pontuação de Risco

Sistema de pontuação que combina resultados de todos os agentes:
- Escala de 0-100 com níveis de risco (Baixo, Médio, Alto, Muito Alto)
- Pesos diferenciados por tipo de conteúdo
- Fatores positivos que reduzem o risco (formulários de contato, produtos legítimos)

## Instalação e Configuração

### Pré-requisitos

- Node.js 18+ 
- NPM ou Yarn
- Chave da API OpenAI
- Conexão com internet

### Instalação

```bash
# Clonar o repositório
git clone <repository-url>
cd website-analyzer

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com sua chave da OpenAI
```

### Configuração do .env

```env
OPENAI_API_KEY=sua_chave_openai_aqui
PORT=3000
NODE_ENV=development
```

### Executar

```bash
# Modo desenvolvimento
npm run dev

# Modo produção
npm start
```

## Uso da API

### Endpoint Principal

**POST** `/api/analyze`

Analisa um site fornecido pela URL.

#### Requisição

```json
{
  "url": "https://example.com"
}
```

#### Resposta

```json
{
  "success": true,
  "data": {
    "url": "https://example.com",
    "timestamp": "2025-09-07T19:00:52.128Z",
    "processingTimeMs": 1137,
    "siteInfo": {
      "title": "Título do Site",
      "description": "Descrição do site",
      "contentLength": 3594,
      "hasImages": false,
      "imageCount": 0
    },
    "analysis": {
      "summary": "Resumo executivo da análise",
      "bettingAnalysis": { /* Resultado do agente de apostas */ },
      "illicitContentAnalysis": { /* Resultado do agente de conteúdo ilícito */ },
      "pornographyAnalysis": { /* Resultado do agente de pornografia */ },
      "contactFormAnalysis": { /* Resultado do agente de formulários */ },
      "priceComparisonAnalysis": { /* Resultado do agente de preços */ },
      "riskScore": {
        "score": 0,
        "level": "Baixo",
        "description": "Descrição do nível de risco"
      }
    }
  }
}
```

### Endpoint de Status

**GET** `/api/status`

Verifica o status da API e dos agentes.

#### Resposta

```json
{
  "success": true,
  "status": "online",
  "version": "1.0.0",
  "timestamp": "2025-09-07T19:00:52.128Z",
  "agents": [
    "BettingAgent",
    "IllicitContentAgent", 
    "PornographyAgent",
    "ContactFormAgent",
    "PriceComparisonAgent"
  ]
}
```

## Arquitetura do Sistema

### Estrutura de Pastas

```
website-analyzer/
├── src/
│   ├── agents/           # Agentes de IA especializados
│   │   ├── bettingAgent.js
│   │   ├── illicitContentAgent.js
│   │   ├── pornographyAgent.js
│   │   ├── contactFormAgent.js
│   │   └── priceComparisonAgent.js
│   ├── config/           # Configurações
│   │   └── openai.js
│   ├── controllers/      # Controladores da API
│   │   └── analysisController.js
│   ├── services/         # Serviços auxiliares
│   │   ├── webScraper.js
│   │   └── agentOrchestrator.js
│   └── app.js           # Aplicação principal
├── .env                 # Variáveis de ambiente
├── .env.example        # Exemplo de configuração
├── package.json        # Dependências e scripts
└── README.md          # Este arquivo
```

### Fluxo de Dados

1. **Requisição** → API Gateway recebe URL
2. **Web Scraping** → Extração de conteúdo (Axios/Puppeteer)
3. **Orquestração** → Distribuição para agentes especializados
4. **Análise Paralela** → Execução simultânea de todos os agentes
5. **Consolidação** → Combinação de resultados e cálculo de risco
6. **Resposta** → Retorno estruturado ao cliente

## Detalhes dos Agentes

### BettingAgent (Agente de Apostas)

**Objetivo**: Detectar sites de apostas, cassinos e jogos de azar.

**Técnicas**:
- Análise de 30+ palavras-chave relacionadas a apostas
- Detecção de elementos HTML típicos (formulários de apostas, odds)
- Verificação de domínios e TLDs suspeitos
- Análise semântica com IA para contexto de apostas

**Threshold**: 60% de confiança para classificação positiva

### IllicitContentAgent (Agente de Conteúdo Ilícito)

**Objetivo**: Identificar conteúdo relacionado a atividades ilegais.

**Técnicas**:
- Análise de palavras-chave relacionadas a drogas, armas, crimes
- Detecção de padrões suspeitos (preços, códigos, linguagem de urgência)
- Verificação de métodos de pagamento suspeitos
- Análise rigorosa com IA para atividades criminosas

**Threshold**: 70% de confiança (mais rigoroso devido à gravidade)

### PornographyAgent (Agente de Conteúdo Adulto)

**Objetivo**: Detectar conteúdo pornográfico ou sexualmente explícito.

**Técnicas**:
- Análise de palavras-chave adultas (com escape de caracteres especiais)
- Detecção de elementos HTML típicos (avisos de idade, players adultos)
- Análise de URLs e metadados de imagens
- Verificação de scripts de sites adultos conhecidos

**Threshold**: 60% de confiança para classificação positiva

### ContactFormAgent (Agente de Formulários)

**Objetivo**: Localizar formulários de contato e informações de contato.

**Técnicas**:
- Análise de estrutura HTML para formulários
- Detecção de campos típicos (nome, email, mensagem)
- Busca por links de contato (mailto, páginas de contato)
- Extração de informações de contato (emails, telefones)

**Impacto**: Presença de formulários reduz pontuação de risco

### PriceComparisonAgent (Agente de Preços)

**Objetivo**: Extrair produtos e preços para comparação de mercado.

**Técnicas**:
- Extração de preços usando regex avançado
- Normalização de nomes de produtos com IA
- Simulação de comparação com preços de mercado
- Análise de padrões suspeitos de preços

**Funcionalidade**: Identifica e-commerce legítimo, reduzindo risco

## Tratamento de Erros

O sistema possui tratamento robusto de erros em múltiplas camadas:

### Web Scraping
- Timeout configurável (30s)
- Fallback automático entre métodos
- Tratamento de redirects e códigos de status
- Validação de URLs

### Agentes de IA
- Tratamento de erros da API OpenAI
- Fallback para análise local em caso de falha
- Validação de respostas JSON
- Logs detalhados para debugging

### API
- Validação de entrada
- Códigos de status HTTP apropriados
- Mensagens de erro descritivas
- Middleware de tratamento global

## Performance e Escalabilidade

### Otimizações Implementadas

- **Execução Paralela**: Todos os agentes executam simultaneamente
- **Cache de Puppeteer**: Reutilização de instâncias quando possível
- **Timeout Inteligente**: Diferentes timeouts por tipo de operação
- **Limitação de Conteúdo**: Máximo de 100KB de texto por análise

### Métricas Típicas

- **Análise Completa**: 1-5 segundos
- **Web Scraping**: 500ms - 2s (Axios) / 2-4s (Puppeteer)
- **Análise por Agente**: 100-500ms
- **Uso de Memória**: ~50-100MB por análise

## Segurança e Privacidade

### Medidas de Segurança

- **Validação de URLs**: Verificação de formato e protocolo
- **Sanitização de Entrada**: Limpeza de dados de entrada
- **Rate Limiting**: Controle de frequência de requisições (recomendado)
- **CORS Configurado**: Controle de origem das requisições

### Privacidade

- **Não Armazenamento**: Conteúdo não é persistido
- **Logs Mínimos**: Apenas informações essenciais
- **Timeout Automático**: Limpeza automática de recursos

## Monitoramento e Logs

### Logs Estruturados

O sistema gera logs detalhados para cada operação:

```
[AgentOrchestrator] Iniciando execução de todos os agentes...
[BettingAgent] Iniciando análise para: https://example.com
[WebScraper] Tentando extração com Axios...
[BettingAgent] Análise concluída. Resultado: false (0.0%)
```

### Métricas Disponíveis

- Tempo de processamento por agente
- Taxa de sucesso de web scraping
- Distribuição de pontuações de risco
- Erros por tipo e frequência

## Desenvolvimento e Contribuição

### Scripts Disponíveis

```bash
npm start          # Iniciar em produção
npm run dev        # Iniciar com nodemon
npm test           # Executar testes (a implementar)
```

### Estrutura de Desenvolvimento

- **ESLint**: Linting de código (recomendado)
- **Prettier**: Formatação automática (recomendado)
- **Jest**: Framework de testes (a implementar)
- **Docker**: Containerização (a implementar)

### Adicionando Novos Agentes

1. Criar arquivo em `src/agents/`
2. Implementar método `analyze(content, html, url)`
3. Registrar no `agentOrchestrator.js`
4. Atualizar controlador para incluir resultado
5. Documentar funcionalidade

## Limitações Conhecidas

### Técnicas

- **JavaScript Pesado**: Sites com muito JS podem ser lentos
- **Conteúdo Dinâmico**: Carregamento assíncrono pode ser perdido
- **Rate Limiting**: APIs externas podem limitar requisições
- **Idiomas**: Otimizado para português e inglês

### Funcionais

- **Comparação de Preços**: Atualmente simulada (necessita APIs reais)
- **Detecção de Imagens**: Baseada apenas em URLs e metadados
- **Contexto Limitado**: Análise de até 100KB de texto

## Roadmap Futuro

### Melhorias Planejadas

1. **Análise de Imagens**: Integração com APIs de moderação visual
2. **Cache Inteligente**: Sistema de cache para URLs frequentes
3. **APIs de Preços**: Integração com Google Shopping, Amazon, etc.
4. **Machine Learning**: Modelos próprios para classificação
5. **Dashboard Web**: Interface gráfica para visualização
6. **Relatórios**: Geração de relatórios em PDF/Excel
7. **Webhooks**: Notificações automáticas para resultados
8. **Multi-idioma**: Suporte para mais idiomas

### Integrações Futuras

- **Slack/Discord**: Bots para análise rápida
- **Browser Extension**: Análise direta no navegador
- **API Gateway**: Integração com sistemas existentes
- **Databases**: Persistência de histórico e estatísticas

## Suporte e Contato

Para dúvidas, sugestões ou reportar problemas:

- **Issues**: Use o sistema de issues do repositório
- **Documentação**: Consulte a pasta `docs/` para detalhes técnicos
- **Logs**: Verifique os logs da aplicação para debugging

## Licença

Este projeto está licenciado sob a licença MIT. Veja o arquivo `LICENSE` para detalhes.

---

**Desenvolvido por**: Manus AI  
**Versão**: 1.0.0  
**Última Atualização**: Setembro 2025

