const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Carregar variáveis de ambiente
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Importar controladores
const AnalysisController = require('./controllers/analysisController');

// Rotas
app.get('/', (req, res) => {
  res.json({
    message: 'Website Analyzer API',
    version: '1.0.0',
    endpoints: {
      analyze: 'POST /api/analyze',
      status: 'GET /api/status'
    }
  });
});

// Rota para verificar status da API
app.get('/api/status', AnalysisController.getStatus);

// Rota principal para análise de sites
app.post('/api/analyze', AnalysisController.analyzeWebsite);

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Erro interno do servidor',
    message: err.message
  });
});

// Middleware para rotas não encontradas
app.use((req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada'
  });
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Acesse: http://localhost:${PORT}`);
});

module.exports = app;

