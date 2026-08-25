import { neon } from '@neondatabase/serverless';

// Neon database connection string from environment variables
const DATABASE_URL = 
  import.meta.env.VITE_NEON_DATABASE_URL || 
  import.meta.env.VITE_NEON_URL ||
  "postgresql://neondb_owner:npg_o9BkpRcdNr3W@ep-square-credit-acnnqnvr-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require";

if (!DATABASE_URL) {
  console.error("⚠️ Atenção: VITE_NEON_DATABASE_URL não foi definida no arquivo .env ou no ambiente de deploy!");
}

export const sql = neon(DATABASE_URL);

/**
 * Inserts or updates a nutritionist in the public.nutricionistas table
 * @param {string} nome 
 * @param {string} email 
 */
export async function saveNutricionista(nome, email) {
  try {
    const result = await sql`
      INSERT INTO public.nutricionistas (nome, email)
      VALUES (${nome}, ${email})
      ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome
      RETURNING id, nome, email, created_at;
    `;
    return result[0];
  } catch (error) {
    console.error("Error saving nutritionist to database:", error);
    throw error;
  }
}

/**
 * Gets a nutritionist by email
 * @param {string} email 
 */
export async function getNutricionistaByEmail(email) {
  try {
    const result = await sql`
      SELECT id, nome, email, created_at
      FROM public.nutricionistas
      WHERE LOWER(email) = LOWER(${email})
      LIMIT 1;
    `;
    return result[0] || null;
  } catch (error) {
    console.error("Error fetching nutritionist:", error);
    return null;
  }
}

/**
 * Gets real-time dashboard statistics for the logged-in nutritionist
 * @param {string} email 
 */
export async function getDashboardStats(email) {
  if (!email) return { totalPacientes: 0, consultasSemana: 0, pacientesSemRetorno: [] };

  try {
    const [totalRes, consultasRes, semRetornoRes] = await Promise.all([
      // 1. Total de pacientes ativos
      sql`
        SELECT COUNT(p.id)::int AS total
        FROM public.pacientes p
        JOIN public.nutricionistas n ON p.nutricionista_id = n.id
        WHERE LOWER(n.email) = LOWER(${email});
      `,
      // 2. Consultas da semana atual
      sql`
        SELECT COUNT(c.id)::int AS total
        FROM public.consultas c
        JOIN public.pacientes p ON c.paciente_id = p.id
        JOIN public.nutricionistas n ON p.nutricionista_id = n.id
        WHERE LOWER(n.email) = LOWER(${email})
          AND c.data_consulta >= date_trunc('week', CURRENT_DATE)
          AND c.data_consulta <= (date_trunc('week', CURRENT_DATE) + INTERVAL '6 days');
      `,
      // 3. Pacientes sem retorno (> 30 dias desde a última consulta sem retorno futuro agendado)
      sql`
        SELECT 
          p.id, 
          p.nome, 
          p.email,
          p.whatsapp,
          MAX(c.data_consulta) AS ultima_consulta, 
          MAX(c.proximo_retorno) AS proximo_retorno
        FROM public.pacientes p
        JOIN public.nutricionistas n ON p.nutricionista_id = n.id
        LEFT JOIN public.consultas c ON c.paciente_id = p.id
        WHERE LOWER(n.email) = LOWER(${email})
        GROUP BY p.id, p.nome, p.email, p.whatsapp
        HAVING 
          (MAX(c.data_consulta) IS NOT NULL AND MAX(c.data_consulta) < CURRENT_DATE - INTERVAL '30 days' AND (MAX(c.proximo_retorno) IS NULL OR MAX(c.proximo_retorno) < CURRENT_DATE))
          OR
          (MAX(c.data_consulta) IS NULL AND p.created_at < CURRENT_DATE - INTERVAL '30 days')
        ORDER BY ultima_consulta ASC NULLS FIRST;
      `
    ]);

    return {
      totalPacientes: totalRes[0]?.total || 0,
      consultasSemana: consultasRes[0]?.total || 0,
      pacientesSemRetorno: semRetornoRes || [],
    };
  } catch (error) {
    console.error("Error loading dashboard stats from Neon:", error);
    throw error;
  }
}

/**
 * Gets all patients for the logged-in nutritionist with their latest consultation date
 * @param {string} email
 */
export async function getPacientes(email) {
  if (!email) return [];
  try {
    const rows = await sql`
      SELECT 
        p.*,
        MAX(c.data_consulta) AS ultima_consulta,
        MAX(c.proximo_retorno) AS proximo_retorno
      FROM public.pacientes p
      JOIN public.nutricionistas n ON p.nutricionista_id = n.id
      LEFT JOIN public.consultas c ON c.paciente_id = p.id
      WHERE LOWER(n.email) = LOWER(${email})
      GROUP BY p.id
      ORDER BY p.nome ASC;
    `;
    return rows || [];
  } catch (error) {
    console.error("Error fetching pacientes:", error);
    throw error;
  }
}

/**
 * Gets a single patient by ID
 * @param {string} id
 */
export async function getPacienteById(id) {
  if (!id) return null;
  try {
    const rows = await sql`
      SELECT 
        p.*,
        MAX(c.data_consulta) AS ultima_consulta,
        MAX(c.proximo_retorno) AS proximo_retorno
      FROM public.pacientes p
      LEFT JOIN public.consultas c ON c.paciente_id = p.id
      WHERE p.id = ${id}
      GROUP BY p.id
      LIMIT 1;
    `;
    return rows[0] || null;
  } catch (error) {
    console.error("Error fetching paciente by ID:", error);
    throw error;
  }
}

/**
 * Creates a new patient linked to the nutritionist
 * @param {string} nutritionistEmail
 * @param {object} data
 */
export async function createPaciente(nutritionistEmail, data) {
  try {
    let nutri = await getNutricionistaByEmail(nutritionistEmail);
    if (!nutri) {
      nutri = await saveNutricionista(data.nutritionistName || 'Nutricionista', nutritionistEmail);
    }

    const rows = await sql`
      INSERT INTO public.pacientes (
        nutricionista_id,
        nome,
        data_nascimento,
        sexo,
        whatsapp,
        email,
        peso_inicial,
        altura,
        objetivos,
        objetivo_texto,
        nivel_atividade,
        patologias,
        restricoes_alimentares,
        alergias,
        medicamentos,
        suplementos,
        refeicoes_por_dia,
        horario_acorda,
        horario_dorme,
        litros_agua,
        atividade_fisica,
        atividade_fisica_descricao,
        observacoes
      ) VALUES (
        ${nutri.id},
        ${data.nome},
        ${data.data_nascimento || null},
        ${data.sexo || null},
        ${data.whatsapp || null},
        ${data.email || null},
        ${data.peso_inicial ? parseFloat(data.peso_inicial) : null},
        ${data.altura ? parseFloat(data.altura) : null},
        ${data.objetivos && data.objetivos.length > 0 ? data.objetivos : null},
        ${data.objetivo_texto || null},
        ${data.nivel_atividade || null},
        ${data.patologias && data.patologias.length > 0 ? data.patologias : null},
        ${data.restricoes_alimentares && data.restricoes_alimentares.length > 0 ? data.restricoes_alimentares : null},
        ${data.alergias && data.alergias.length > 0 ? data.alergias : null},
        ${data.medicamentos || null},
        ${data.suplementos || null},
        ${data.refeicoes_por_dia ? parseInt(data.refeicoes_por_dia, 10) : null},
        ${data.horario_acorda || null},
        ${data.horario_dorme || null},
        ${data.litros_agua ? parseFloat(data.litros_agua) : null},
        ${data.atividade_fisica === true || data.atividade_fisica === 'true'},
        ${data.atividade_fisica_descricao || null},
        ${data.observacoes || null}
      )
      RETURNING *;
    `;
    return rows[0];
  } catch (error) {
    console.error("Error creating paciente:", error);
    throw error;
  }
}

/**
 * Updates an existing patient
 * @param {string} id
 * @param {object} data
 */
export async function updatePaciente(id, data) {
  try {
    const rows = await sql`
      UPDATE public.pacientes SET
        nome = ${data.nome},
        data_nascimento = ${data.data_nascimento || null},
        sexo = ${data.sexo || null},
        whatsapp = ${data.whatsapp || null},
        email = ${data.email || null},
        peso_inicial = ${data.peso_inicial ? parseFloat(data.peso_inicial) : null},
        altura = ${data.altura ? parseFloat(data.altura) : null},
        objetivos = ${data.objetivos && data.objetivos.length > 0 ? data.objetivos : null},
        objetivo_texto = ${data.objetivo_texto || null},
        nivel_atividade = ${data.nivel_atividade || null},
        patologias = ${data.patologias && data.patologias.length > 0 ? data.patologias : null},
        restricoes_alimentares = ${data.restricoes_alimentares && data.restricoes_alimentares.length > 0 ? data.restricoes_alimentares : null},
        alergias = ${data.alergias && data.alergias.length > 0 ? data.alergias : null},
        medicamentos = ${data.medicamentos || null},
        suplementos = ${data.suplementos || null},
        refeicoes_por_dia = ${data.refeicoes_por_dia ? parseInt(data.refeicoes_por_dia, 10) : null},
        horario_acorda = ${data.horario_acorda || null},
        horario_dorme = ${data.horario_dorme || null},
        litros_agua = ${data.litros_agua ? parseFloat(data.litros_agua) : null},
        atividade_fisica = ${data.atividade_fisica === true || data.atividade_fisica === 'true'},
        atividade_fisica_descricao = ${data.atividade_fisica_descricao || null},
        observacoes = ${data.observacoes || null}
      WHERE id = ${id}
      RETURNING *;
    `;
    return rows[0];
  } catch (error) {
    console.error("Error updating paciente:", error);
    throw error;
  }
}

/**
 * Gets all consultations for a patient
 * @param {string} pacienteId
 */
export async function getConsultasByPaciente(pacienteId) {
  if (!pacienteId) return [];
  try {
    const rows = await sql`
      SELECT *
      FROM public.consultas
      WHERE paciente_id = ${pacienteId}
      ORDER BY data_consulta DESC, created_at DESC;
    `;
    return rows || [];
  } catch (error) {
    console.error("Error fetching consultas:", error);
    throw error;
  }
}

/**
 * Creates a consultation for a patient
 * @param {object} data
 */
export async function createConsulta(data) {
  try {
    const rows = await sql`
      INSERT INTO public.consultas (
        paciente_id,
        data_consulta,
        peso,
        cintura,
        quadril,
        percentual_gordura,
        observacoes,
        proximo_retorno
      ) VALUES (
        ${data.paciente_id},
        ${data.data_consulta},
        ${data.peso ? parseFloat(data.peso) : null},
        ${data.cintura ? parseFloat(data.cintura) : null},
        ${data.quadril ? parseFloat(data.quadril) : null},
        ${data.percentual_gordura ? parseFloat(data.percentual_gordura) : null},
        ${data.observacoes || null},
        ${data.proximo_retorno || null}
      )
      RETURNING *;
    `;
    return rows[0];
  } catch (error) {
    console.error("Error creating consulta:", error);
    throw error;
  }
}

/**
 * Gets all meal plans for a patient
 * @param {string} pacienteId
 */
export async function getPlanosByPaciente(pacienteId) {
  if (!pacienteId) return [];
  try {
    const rows = await sql`
      SELECT id, paciente_id, conteudo, created_at
      FROM public.planos_alimentares
      WHERE paciente_id = ${pacienteId}
      ORDER BY created_at DESC;
    `;
    return rows || [];
  } catch (error) {
    console.error("Error fetching planos alimentares:", error);
    throw error;
  }
}

/**
 * Saves a new meal plan in the database
 * @param {string} pacienteId 
 * @param {object|string} conteudo 
 */
export async function savePlanoAlimentar(pacienteId, conteudo) {
  if (!pacienteId || !conteudo) {
    throw new Error("pacienteId e conteudo são obrigatórios para salvar o plano alimentar.");
  }
  try {
    const conteudoJson = typeof conteudo === 'object' ? JSON.stringify(conteudo) : conteudo;
    const rows = await sql`
      INSERT INTO public.planos_alimentares (paciente_id, conteudo)
      VALUES (${pacienteId}, ${conteudoJson})
      RETURNING *;
    `;
    return rows[0];
  } catch (error) {
    console.error("Error saving plano alimentar:", error);
    throw error;
  }
}

/**
 * Deletes a meal plan from the database
 * @param {string} planoId 
 */
export async function deletePlanoAlimentar(planoId) {
  if (!planoId) return false;
  try {
    await sql`
      DELETE FROM public.planos_alimentares
      WHERE id = ${planoId};
    `;
    return true;
  } catch (error) {
    console.error("Error deleting plano alimentar:", error);
    throw error;
  }
}



