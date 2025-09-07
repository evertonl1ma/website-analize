# Guia de Uso - Website Analyzer

## Introdução

O Website Analyzer é uma ferramenta poderosa que permite analisar qualquer site da internet usando inteligência artificial. Com apenas uma URL, você obtém uma análise completa sobre o conteúdo do site, incluindo detecção de apostas, conteúdo ilícito, material adulto, formulários de contato e comparação de preços.

## Primeiros Passos

### 1. Configuração Inicial

Antes de usar o sistema, você precisa:

1. **Obter uma chave da API OpenAI**:
   - Acesse [platform.openai.com](https://platform.openai.com)
   - Crie uma conta ou faça login
   - Vá em "API Keys" e gere uma nova chave
   - Copie a chave (começa com "sk-")

2. **Configurar o arquivo .env**:
   ```bash
   cp .env.example .env
   # Edite o arquivo .env e cole sua chave da OpenAI
   ```

3. **Instalar dependências**:
   ```bash
   npm install
   ```

4. **Iniciar o servidor**:
   ```bash
   npm start
   ```

### 2. Verificar se está Funcionando

Abra seu navegador e acesse:
- `http://localhost:3000` - Página inicial da API
- `http://localhost:3000/api/status` - Status dos agentes

Se tudo estiver funcionando, você verá uma resposta JSON com informações da API.

## Como Usar a API

### Análise Básica de um Site

**Requisição**:
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

**Usando JavaScript**:
```javascript
const response = await fetch('http://localhost:3000/api/analyze', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    url: 'https://example.com'
  })
});

const result = await response.json();
console.log(result);
```

**Usando Python**:
```python
import requests

response = requests.post('http://localhost:3000/api/analyze', 
  json={'url': 'https://example.com'}
)

result = response.json()
print(result)
```

### Interpretando os Resultados

A resposta da API contém várias seções importantes:

#### 1. Informações Gerais do Site
```json
{
  "siteInfo": {
    "title": "Título do Site",
    "description": "Descrição do site",
    "contentLength": 3594,
    "hasImages": false,
    "imageCount": 0
  }
}
```

#### 2. Resumo Executivo
```json
{
  "analysis": {
    "summary": "Nenhum conteúdo problemático detectado. ✅ Características positivas: Formulário de contato encontrado (85.2% confiança)."
  }
}
```

#### 3. Pontuação de Risco
```json
{
  "riskScore": {
    "score": 15,
    "level": "Baixo",
    "description": "Site apresenta baixo risco sem indicadores problemáticos significativos"
  }
}
```

**Níveis de Risco**:
- **0-30**: Baixo - Site seguro
- **31-50**: Médio - Alguns indicadores de atenção
- **51-70**: Alto - Múltiplos indicadores problemáticos
- **71-100**: Muito Alto - Site altamente suspeito

#### 4. Análises Detalhadas por Agente

**Agente de Apostas**:
```json
{
  "bettingAnalysis": {
    "isBettingSite": false,
    "confidence": 0.47,
    "details": {
      "keywordAnalysis": {
        "matchCount": 3,
        "foundKeywords": [
          {"keyword": "over", "count": 2},
          {"keyword": "under", "count": 1}
        ]
      },
      "explanation": "Análise combinada: Palavras-chave (49.6%), HTML (0.0%), URL (0.0%), IA (100.0%)"
    }
  }
}
```

**Agente de Conteúdo Ilícito**:
```json
{
  "illicitContentAnalysis": {
    "hasIllicitContent": false,
    "confidence": 0.4,
    "details": {
      "explanation": "O conteúdo é um trecho literário e não contém atividades ilegais"
    }
  }
}
```

**Agente de Formulários de Contato**:
```json
{
  "contactFormAnalysis": {
    "hasContactForm": true,
    "confidence": 0.85,
    "details": {
      "formAnalysis": {
        "formsFound": 1,
        "forms": [
          {
            "foundFields": ["email", "nome", "mensagem"],
            "indicators": ["Botão de envio detectado"]
          }
        ]
      }
    }
  }
}
```

## Casos de Uso Práticos

### 1. Moderação de Conteúdo

**Cenário**: Você administra uma plataforma onde usuários podem compartilhar links e precisa verificar se são seguros.

```javascript
async function moderarLink(url) {
  const response = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  
  const result = await response.json();
  
  if (result.data.analysis.riskScore.score > 50) {
    return {
      aprovado: false,
      motivo: result.data.analysis.summary
    };
  }
  
  return { aprovado: true };
}

// Uso
const resultado = await moderarLink('https://site-suspeito.com');
if (!resultado.aprovado) {
  console.log('Link bloqueado:', resultado.motivo);
}
```

### 2. Análise de Concorrentes

**Cenário**: Você quer analisar sites concorrentes para ver se têm formulários de contato ou vendem produtos similares.

```javascript
async function analisarConcorrente(url) {
  const response = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  
  const result = await response.json();
  const analysis = result.data.analysis;
  
  return {
    temFormularioContato: analysis.contactFormAnalysis.hasContactForm,
    temProdutos: analysis.priceComparisonAnalysis.hasProducts,
    quantidadeProdutos: analysis.priceComparisonAnalysis.productsFound,
    nivelRisco: analysis.riskScore.level
  };
}

// Uso
const concorrentes = [
  'https://concorrente1.com',
  'https://concorrente2.com'
];

for (const url of concorrentes) {
  const analise = await analisarConcorrente(url);
  console.log(`${url}:`, analise);
}
```

### 3. Verificação de Segurança em Lote

**Cenário**: Você tem uma lista de URLs e quer verificar quais são seguras.

```javascript
async function verificarListaUrls(urls) {
  const resultados = [];
  
  for (const url of urls) {
    try {
      const response = await fetch('http://localhost:3000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      
      const result = await response.json();
      
      resultados.push({
        url,
        seguro: result.data.analysis.riskScore.score < 30,
        pontuacao: result.data.analysis.riskScore.score,
        problemas: result.data.analysis.summary
      });
      
      // Aguardar 1 segundo entre requisições para não sobrecarregar
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      resultados.push({
        url,
        erro: error.message
      });
    }
  }
  
  return resultados;
}

// Uso
const urls = [
  'https://site1.com',
  'https://site2.com',
  'https://site3.com'
];

const resultados = await verificarListaUrls(urls);
console.table(resultados);
```

### 4. Integração com Webhook

**Cenário**: Você quer receber notificações quando um site suspeito for detectado.

```javascript
const express = require('express');
const app = express();

app.use(express.json());

app.post('/webhook/analise', async (req, res) => {
  const { url } = req.body;
  
  // Analisar o site
  const response = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  
  const result = await response.json();
  const riskScore = result.data.analysis.riskScore.score;
  
  // Se for de alto risco, enviar notificação
  if (riskScore > 70) {
    await enviarNotificacao({
      url,
      risco: riskScore,
      problemas: result.data.analysis.summary
    });
  }
  
  res.json({ processado: true, risco: riskScore });
});

async function enviarNotificacao(dados) {
  // Enviar para Slack, Discord, email, etc.
  console.log('🚨 SITE DE ALTO RISCO DETECTADO:', dados);
}
```

## Tratamento de Erros

### Erros Comuns e Soluções

#### 1. URL Inválida
```json
{
  "success": false,
  "error": "URL inválida",
  "message": "Por favor, forneça uma URL válida (ex: https://example.com)"
}
```

**Solução**: Certifique-se de que a URL inclui o protocolo (http:// ou https://).

#### 2. Site Inacessível
```json
{
  "success": false,
  "error": "Erro ao acessar o site",
  "message": "ENOTFOUND: Site não encontrado"
}
```

**Solução**: Verifique se a URL está correta e se o site está online.

#### 3. Timeout
```json
{
  "success": false,
  "error": "Timeout",
  "message": "Site demorou muito para responder"
}
```

**Solução**: O site pode estar lento. Tente novamente ou aumente o timeout na configuração.

#### 4. Erro da API OpenAI
```json
{
  "success": true,
  "data": {
    "analysis": {
      "bettingAnalysis": {
        "error": "Erro na API da OpenAI: Rate limit exceeded"
      }
    }
  }
}
```

**Solução**: Você atingiu o limite de requisições da OpenAI. Aguarde alguns minutos ou upgrade seu plano.

### Implementando Retry Logic

```javascript
async function analisarComRetry(url, maxTentativas = 3) {
  for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
    try {
      const response = await fetch('http://localhost:3000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      
      if (response.ok) {
        return await response.json();
      }
      
      if (response.status === 429) { // Rate limit
        const aguardar = Math.pow(2, tentativa) * 1000; // Backoff exponencial
        console.log(`Rate limit atingido. Aguardando ${aguardar}ms...`);
        await new Promise(resolve => setTimeout(resolve, aguardar));
        continue;
      }
      
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      
    } catch (error) {
      console.log(`Tentativa ${tentativa} falhou:`, error.message);
      
      if (tentativa === maxTentativas) {
        throw error;
      }
      
      // Aguardar antes da próxima tentativa
      await new Promise(resolve => setTimeout(resolve, 1000 * tentativa));
    }
  }
}
```

## Configurações Avançadas

### Variáveis de Ambiente

Você pode personalizar o comportamento do sistema através de variáveis de ambiente:

```env
# API OpenAI
OPENAI_API_KEY=sua_chave_aqui
OPENAI_API_BASE=https://api.openai.com/v1

# Servidor
PORT=3000
NODE_ENV=production

# Timeouts (em milissegundos)
WEB_SCRAPER_TIMEOUT=30000
PUPPETEER_TIMEOUT=45000
OPENAI_TIMEOUT=30000

# Limites
MAX_CONTENT_LENGTH=100000
MAX_IMAGES_PER_SITE=20
MAX_KEYWORDS_PER_AGENT=10
```

### Executando em Modo de Desenvolvimento

```bash
# Com logs detalhados
npm run dev

# Com logs específicos
DEBUG=website-analyzer:* npm start

# Apenas agentes de segurança (mais rápido)
AGENTS_MODE=security npm start
```

### Configuração de Proxy

Se você estiver atrás de um proxy corporativo:

```javascript
// Adicionar ao início do app.js
const { HttpsProxyAgent } = require('https-proxy-agent');

if (process.env.HTTPS_PROXY) {
  const agent = new HttpsProxyAgent(process.env.HTTPS_PROXY);
  
  // Configurar para Axios
  axios.defaults.httpsAgent = agent;
  
  // Configurar para OpenAI
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    httpAgent: agent
  });
}
```

## Monitoramento e Métricas

### Verificação de Saúde

```bash
# Verificar se a API está respondendo
curl http://localhost:3000/api/status

# Verificar saúde detalhada dos agentes
curl http://localhost:3000/api/health
```

### Logs Úteis

O sistema gera logs estruturados que ajudam no monitoramento:

```
[AgentOrchestrator] Agentes inicializados: [betting, illicitContent, ...]
[WebScraper] Tentando extração com Axios...
[BettingAgent] Análise concluída. Resultado: false (0.0%)
[AnalysisController] Análise concluída em 1137ms
```

### Métricas de Performance

Para coletar métricas, você pode adicionar um middleware:

```javascript
const metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  averageResponseTime: 0,
  errorsByType: {}
};

app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    metrics.totalRequests++;
    if (res.statusCode < 400) {
      metrics.successfulRequests++;
    }
    
    // Calcular média móvel do tempo de resposta
    metrics.averageResponseTime = 
      (metrics.averageResponseTime * (metrics.totalRequests - 1) + duration) / 
      metrics.totalRequests;
  });
  
  next();
});

// Endpoint para visualizar métricas
app.get('/metrics', (req, res) => {
  res.json({
    ...metrics,
    successRate: (metrics.successfulRequests / metrics.totalRequests * 100).toFixed(2) + '%',
    uptime: process.uptime()
  });
});
```

## Solução de Problemas

### Problema: Puppeteer não funciona

**Sintomas**: Erros relacionados ao Chromium ou browser não encontrado.

**Soluções**:

1. **Linux/Ubuntu**:
   ```bash
   sudo apt-get update
   sudo apt-get install -y chromium-browser
   export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
   ```

2. **Docker**:
   ```dockerfile
   RUN apt-get update && apt-get install -y \
     chromium \
     --no-install-recommends \
     && rm -rf /var/lib/apt/lists/*
   ```

3. **Heroku**:
   Adicionar buildpack: `https://github.com/jontewks/puppeteer-heroku-buildpack`

### Problema: Análise muito lenta

**Possíveis causas e soluções**:

1. **Sites com muito JavaScript**:
   - O Puppeteer pode demorar mais
   - Considere aumentar o timeout
   - Use cache para sites já analisados

2. **Rate limit da OpenAI**:
   - Implemente retry com backoff
   - Considere upgrade do plano OpenAI
   - Use cache para análises similares

3. **Muitas requisições simultâneas**:
   - Implemente fila de processamento
   - Limite requisições concorrentes

### Problema: Resultados inconsistentes

**Possíveis causas**:

1. **Conteúdo dinâmico**: Sites que mudam conteúdo frequentemente
2. **A/B Testing**: Sites que mostram versões diferentes
3. **Geolocalização**: Conteúdo varia por região

**Soluções**:
- Execute múltiplas análises e compare
- Use User-Agent específico
- Configure proxy para região específica

## Próximos Passos

### Integrações Recomendadas

1. **Dashboard Web**: Crie uma interface gráfica para visualizar resultados
2. **Base de Dados**: Armazene histórico de análises
3. **Cache Redis**: Acelere análises de sites já processados
4. **Fila de Processamento**: Use Bull/Agenda para processar em background
5. **Notificações**: Integre com Slack, Discord ou email

### Melhorias Futuras

1. **Análise de Imagens**: Integre com APIs de moderação visual
2. **Machine Learning**: Treine modelos próprios para classificação
3. **Multi-idioma**: Expanda suporte para mais idiomas
4. **API de Preços**: Integre com APIs reais de comparação

## Suporte

Se você encontrar problemas ou tiver dúvidas:

1. **Verifique os logs** da aplicação para erros específicos
2. **Consulte a documentação técnica** para detalhes de implementação
3. **Teste com URLs simples** primeiro (como example.com)
4. **Verifique sua chave da OpenAI** e limites de uso

---

**Desenvolvido por**: Manus AI  
**Versão**: 1.0.0  
**Última Atualização**: Setembro 2025

