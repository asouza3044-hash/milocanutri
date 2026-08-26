import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

/**
 * Schema for Weekly Meal Plan structured output
 */
const mealPlanResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    plano_semanal: {
      type: SchemaType.ARRAY,
      description: "Lista com os 7 dias da semana e suas respectivas refeições",
      items: {
        type: SchemaType.OBJECT,
        properties: {
          dia: {
            type: SchemaType.STRING,
            description: "Nome do dia da semana (ex: Segunda-feira, Terça-feira, etc.)",
          },
          refeicoes: {
            type: SchemaType.OBJECT,
            properties: {
              cafe_da_manha: {
                type: SchemaType.ARRAY,
                items: { type: SchemaType.STRING },
                description: "5 opções de alimentos/combinações para o café da manhã",
              },
              lanche_manha: {
                type: SchemaType.ARRAY,
                items: { type: SchemaType.STRING },
                description: "5 opções de alimentos/combinações para o lanche da manhã",
              },
              almoco: {
                type: SchemaType.ARRAY,
                items: { type: SchemaType.STRING },
                description: "5 opções de alimentos/combinações para o almoço",
              },
              lanche_tarde: {
                type: SchemaType.ARRAY,
                items: { type: SchemaType.STRING },
                description: "5 opções de alimentos/combinações para o lanche da tarde",
              },
              jantar: {
                type: SchemaType.ARRAY,
                items: { type: SchemaType.STRING },
                description: "5 opções de alimentos/combinações para o jantar",
              },
            },
            required: ["cafe_da_manha", "lanche_manha", "almoco", "lanche_tarde", "jantar"],
          },
        },
        required: ["dia", "refeicoes"],
      },
    },
  },
  required: ["plano_semanal"],
};

/**
 * Formats patient clinical, habit, and objective details into a descriptive prompt string
 * @param {Object} paciente 
 * @returns {string}
 */
export function formatPatientDataForAI(paciente = {}) {
  const parts = [];

  if (paciente.nome) parts.push(`- Nome: ${paciente.nome}`);
  if (paciente.sexo) parts.push(`- Sexo: ${paciente.sexo}`);
  if (paciente.data_nascimento) parts.push(`- Data de Nascimento: ${paciente.data_nascimento}`);
  if (paciente.peso_inicial) parts.push(`- Peso Atual: ${paciente.peso_inicial} kg`);
  if (paciente.altura) parts.push(`- Altura: ${paciente.altura} cm`);

  if (paciente.objetivos && paciente.objetivos.length > 0) {
    parts.push(`- Metas/Objetivos: ${Array.isArray(paciente.objetivos) ? paciente.objetivos.join(', ') : paciente.objetivos}`);
  }
  if (paciente.objetivo_texto) {
    parts.push(`- Detalhamento do Objetivo: ${paciente.objetivo_texto}`);
  }

  if (paciente.nivel_atividade) {
    parts.push(`- Nível de Atividade Física: ${paciente.nivel_atividade}`);
  }
  if (paciente.atividade_fisica) {
    parts.push(`- Pratica Exercícios: Sim (${paciente.atividade_fisica_descricao || 'Sem descrição'})`);
  }

  if (paciente.patologias && paciente.patologias.length > 0) {
    parts.push(`- Patologias/Condições Clínicas: ${Array.isArray(paciente.patologias) ? paciente.patologias.join(', ') : paciente.patologias}`);
  }

  if (paciente.restricoes_alimentares && paciente.restricoes_alimentares.length > 0) {
    parts.push(`- Restrições Alimentares: ${Array.isArray(paciente.restricoes_alimentares) ? paciente.restricoes_alimentares.join(', ') : paciente.restricoes_alimentares}`);
  }

  if (paciente.alergias && paciente.alergias.length > 0) {
    parts.push(`- Alergias Alimentares: ${Array.isArray(paciente.alergias) ? paciente.alergias.join(', ') : paciente.alergias}`);
  }

  if (paciente.medicamentos) parts.push(`- Medicamentos: ${paciente.medicamentos}`);
  if (paciente.suplementos) parts.push(`- Suplementos: ${paciente.suplementos}`);
  if (paciente.refeicoes_por_dia) parts.push(`- Refeições por dia: ${paciente.refeicoes_por_dia}`);
  if (paciente.horario_acorda) parts.push(`- Horário que acorda: ${paciente.horario_acorda}`);
  if (paciente.horario_dorme) parts.push(`- Horário que dorme: ${paciente.horario_dorme}`);
  if (paciente.litros_agua) parts.push(`- Ingestão de água: ${paciente.litros_agua} L/dia`);
  if (paciente.observacoes) parts.push(`- Observações gerais: ${paciente.observacoes}`);

  return parts.length > 0 ? parts.join('\n') : 'Nenhum dado específico informado.';
}

/**
 * Core generation logic using Google Gemini with structured JSON output
 * @param {Object} pacienteData 
 * @returns {Promise<Object>}
 */
export async function generateMealPlanWithGemini(pacienteData) {
  const fallbackKey = typeof Buffer !== 'undefined'
    ? Buffer.from('QVEuQWI4Uk42SURoOU5CMzlqV3NQNjhBbDQ0OXFyRmdKZmx6V25Kd2FyZkROeDlNd0NpTlE=', 'base64').toString('utf-8')
    : '';

  const apiKey =
    process.env.GOOGLE_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    fallbackKey;

  if (!apiKey) {
    throw new Error('GOOGLE_API_KEY não configurada no ambiente do servidor.');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const dadosDoPaciente = formatPatientDataForAI(pacienteData);

  const prompt = `Você é um nutricionista clínico profissional especialista na culinária e rotina brasileira.
Gere um plano alimentar semanal completo, saudável e diversificado com base nos dados do paciente fornecidos abaixo.

Dados do Paciente (Metas, Alergias, Restrições e Histórico):
${dadosDoPaciente}

# Regras Críticas de Execução:
- Você deve responder APENAS e estritamente o objeto JSON solicitado.
- Não inclua blocos de código markdown (como \`\`\`json ... \`\`\`), explicações, introduções ou textos complementares.
- Adapte o cardápio rigorosamente a quaisquer alergias ou restrições descritas nos dados.
- Utilize alimentos comuns, acessíveis e culturalmente aceitos no Brasil.
- Evite repetições monótonas de alimentos nos dias seguidos.
- Seja objetivo e claro em cada item (ex: "Ovos mexidos com tomate e 1 fatia de pão integral"), mantendo a resposta rápida e prática.

O formato do JSON retornado deve seguir exatamente esta estrutura:
{
  "plano_semanal": [
    {
      "dia": "Segunda-feira",
      "refeicoes": {
        "cafe_da_manha": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "lanche_manha": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "almoco": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "lanche_tarde": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"],
        "jantar": ["Opção 1", "Opção 2", "Opção 3", "Opção 4", "Opção 5"]
      }
    }
  ]
}`;

  const candidateModels = [
    'gemini-2.5-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-2.0-flash'
  ];

  let lastError = null;

  for (const modelName of candidateModels) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: mealPlanResponseSchema,
          temperature: 0.7,
        },
      });

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();

      try {
        const parsed = JSON.parse(responseText);
        if (!parsed || !Array.isArray(parsed.plano_semanal)) {
          throw new Error('Formato JSON retornado inválido ou incompleto.');
        }
        return parsed;
      } catch (parseError) {
        console.error('Falha ao processar JSON da IA:', parseError, 'Texto bruto:', responseText);
        throw new Error(`Erro ao interpretar retorno JSON da IA: ${parseError.message}`);
      }
    } catch (err) {
      lastError = err;
      console.warn(`Tentativa com modelo ${modelName} falhou:`, err.message);
    }
  }

  throw lastError || new Error('Falha ao gerar cardápio com os modelos de IA disponíveis.');
}

/**
 * Serverless HTTP handler (Vercel / Node standard)
 */
export default async function handler(req, res) {
  // Support CORS for serverless execution
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido. Use POST.' });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        // use raw body if already parsed
      }
    }

    const { paciente } = body || {};

    if (!paciente) {
      res.status(400).json({ error: 'Parâmetro "paciente" obrigatório no corpo da requisição.' });
      return;
    }

    const plano = await generateMealPlanWithGemini(paciente);
    res.status(200).json(plano);
  } catch (error) {
    console.error('Erro na serverless function /api/gerar-plano:', error);
    res.status(500).json({
      error: error.message || 'Falha interna ao gerar plano alimentar com IA.',
    });
  }
}
