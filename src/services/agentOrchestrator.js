const BettingAgent = require('../agents/bettingAgent');
const IllicitContentAgent = require('../agents/illicitContentAgent');
const PornographyAgent = require('../agents/pornographyAgent');
const ContactFormAgent = require('../agents/contactFormAgent');
const PriceComparisonAgent = require('../agents/priceComparisonAgent');

/**
 * Orquestrador responsável por coordenar a execução de todos os agentes de IA
 */
class AgentOrchestrator {
  
  constructor() {
    // Inicializar todos os agentes
    this.agents = {
      betting: new BettingAgent(),
      illicitContent: new IllicitContentAgent(),
      pornography: new PornographyAgent(),
      contactForm: new ContactFormAgent(),
      priceComparison: new PriceComparisonAgent()
    };
    
    console.log('[AgentOrchestrator] Agentes inicializados:', Object.keys(this.agents));
  }
  
  /**
   * Executa todos os agentes em paralelo
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultados de todos os agentes
   */
  async runAllAgents(content, html, url) {
    console.log('[AgentOrchestrator] Iniciando execução de todos os agentes...');
    
    const startTime = Date.now();
    const results = {};
    
    try {
      // Executar todos os agentes em paralelo para melhor performance
      const agentPromises = Object.entries(this.agents).map(async ([key, agent]) => {
        try {
          console.log(`[AgentOrchestrator] Executando ${agent.name}...`);
          const agentStartTime = Date.now();
          
          const result = await agent.analyze(content, html, url);
          
          const agentDuration = Date.now() - agentStartTime;
          console.log(`[AgentOrchestrator] ${agent.name} concluído em ${agentDuration}ms`);
          
          return { key, result };
        } catch (error) {
          console.error(`[AgentOrchestrator] Erro no ${agent.name}:`, error);
          return {
            key,
            result: {
              agent: agent.name,
              error: error.message,
              timestamp: new Date().toISOString()
            }
          };
        }
      });
      
      // Aguardar todos os agentes terminarem
      const agentResults = await Promise.all(agentPromises);
      
      // Organizar resultados
      agentResults.forEach(({ key, result }) => {
        results[key] = result;
      });
      
      const totalDuration = Date.now() - startTime;
      console.log(`[AgentOrchestrator] Todos os agentes concluídos em ${totalDuration}ms`);
      
      // Adicionar metadados
      results._metadata = {
        totalAgents: Object.keys(this.agents).length,
        executionTimeMs: totalDuration,
        timestamp: new Date().toISOString(),
        success: true
      };
      
      return results;
      
    } catch (error) {
      console.error('[AgentOrchestrator] Erro na execução dos agentes:', error);
      
      const totalDuration = Date.now() - startTime;
      
      return {
        ...results,
        _metadata: {
          totalAgents: Object.keys(this.agents).length,
          executionTimeMs: totalDuration,
          timestamp: new Date().toISOString(),
          success: false,
          error: error.message
        }
      };
    }
  }
  
  /**
   * Executa um agente específico
   * @param {string} agentName - Nome do agente (betting, illicitContent, etc.)
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado do agente específico
   */
  async runSingleAgent(agentName, content, html, url) {
    if (!this.agents[agentName]) {
      throw new Error(`Agente '${agentName}' não encontrado. Agentes disponíveis: ${Object.keys(this.agents).join(', ')}`);
    }
    
    console.log(`[AgentOrchestrator] Executando agente específico: ${agentName}`);
    
    const agent = this.agents[agentName];
    const startTime = Date.now();
    
    try {
      const result = await agent.analyze(content, html, url);
      
      const duration = Date.now() - startTime;
      console.log(`[AgentOrchestrator] ${agent.name} concluído em ${duration}ms`);
      
      return {
        ...result,
        _metadata: {
          executionTimeMs: duration,
          timestamp: new Date().toISOString(),
          success: true
        }
      };
      
    } catch (error) {
      console.error(`[AgentOrchestrator] Erro no agente ${agentName}:`, error);
      
      const duration = Date.now() - startTime;
      
      return {
        agent: agent.name,
        error: error.message,
        _metadata: {
          executionTimeMs: duration,
          timestamp: new Date().toISOString(),
          success: false
        }
      };
    }
  }
  
  /**
   * Executa apenas agentes de segurança (apostas, conteúdo ilícito, pornografia)
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultados dos agentes de segurança
   */
  async runSecurityAgents(content, html, url) {
    console.log('[AgentOrchestrator] Executando apenas agentes de segurança...');
    
    const securityAgents = ['betting', 'illicitContent', 'pornography'];
    const results = {};
    
    const agentPromises = securityAgents.map(async (agentKey) => {
      const agent = this.agents[agentKey];
      try {
        const result = await agent.analyze(content, html, url);
        return { key: agentKey, result };
      } catch (error) {
        console.error(`[AgentOrchestrator] Erro no agente de segurança ${agentKey}:`, error);
        return {
          key: agentKey,
          result: {
            agent: agent.name,
            error: error.message,
            timestamp: new Date().toISOString()
          }
        };
      }
    });
    
    const agentResults = await Promise.all(agentPromises);
    
    agentResults.forEach(({ key, result }) => {
      results[key] = result;
    });
    
    return results;
  }
  
  /**
   * Executa apenas agentes funcionais (formulário de contato, comparação de preços)
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultados dos agentes funcionais
   */
  async runFunctionalAgents(content, html, url) {
    console.log('[AgentOrchestrator] Executando apenas agentes funcionais...');
    
    const functionalAgents = ['contactForm', 'priceComparison'];
    const results = {};
    
    const agentPromises = functionalAgents.map(async (agentKey) => {
      const agent = this.agents[agentKey];
      try {
        const result = await agent.analyze(content, html, url);
        return { key: agentKey, result };
      } catch (error) {
        console.error(`[AgentOrchestrator] Erro no agente funcional ${agentKey}:`, error);
        return {
          key: agentKey,
          result: {
            agent: agent.name,
            error: error.message,
            timestamp: new Date().toISOString()
          }
        };
      }
    });
    
    const agentResults = await Promise.all(agentPromises);
    
    agentResults.forEach(({ key, result }) => {
      results[key] = result;
    });
    
    return results;
  }
  
  /**
   * Retorna informações sobre os agentes disponíveis
   * @returns {Object} Informações dos agentes
   */
  getAgentsInfo() {
    const agentsInfo = {};
    
    Object.entries(this.agents).forEach(([key, agent]) => {
      agentsInfo[key] = {
        name: agent.name,
        description: agent.description
      };
    });
    
    return agentsInfo;
  }
  
  /**
   * Verifica se todos os agentes estão funcionando
   * @returns {Promise<Object>} Status de saúde dos agentes
   */
  async healthCheck() {
    console.log('[AgentOrchestrator] Executando verificação de saúde dos agentes...');
    
    const healthStatus = {};
    
    for (const [key, agent] of Object.entries(this.agents)) {
      try {
        // Teste simples com conteúdo mínimo
        const testContent = 'Teste de funcionamento do agente';
        const testHtml = '<html><body>Teste</body></html>';
        const testUrl = 'https://example.com';
        
        const startTime = Date.now();
        await agent.analyze(testContent, testHtml, testUrl);
        const duration = Date.now() - startTime;
        
        healthStatus[key] = {
          status: 'healthy',
          responseTimeMs: duration,
          lastCheck: new Date().toISOString()
        };
        
      } catch (error) {
        healthStatus[key] = {
          status: 'unhealthy',
          error: error.message,
          lastCheck: new Date().toISOString()
        };
      }
    }
    
    const healthyCount = Object.values(healthStatus).filter(s => s.status === 'healthy').length;
    const totalCount = Object.keys(healthStatus).length;
    
    return {
      overall: healthyCount === totalCount ? 'healthy' : 'degraded',
      agents: healthStatus,
      summary: {
        healthy: healthyCount,
        total: totalCount,
        percentage: Math.round((healthyCount / totalCount) * 100)
      }
    };
  }
}

// Exportar instância singleton
module.exports = new AgentOrchestrator();

