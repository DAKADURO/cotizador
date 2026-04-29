// server/services/llm/chat.ts - FASE 3: Con RAG

import OpenAI from 'openai';
import { sizingService } from '../sizing/calculator';
import { prequoteService } from '../prequote/generator';
import { comparisonService } from '../comparison/steel-comparison';
import { guardrailsService } from './guardrails';
import { historyService } from '../chat/history';
import { ragService } from '../rag/rag-service';
import { FEATURES, LLM_CONFIG } from '../../config/features';
import logger from '../../utils/logger';
const log = logger.child({ module: 'llm-chat' });

// Use OPENAI_API_KEY first, skip DUMMY values
const getValidApiKey = () => {
  const openaiKey = process.env.OPENAI_API_KEY;
  const aiIntegrations = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (openaiKey && !openaiKey.includes('DUMMY')) return openaiKey;
  if (aiIntegrations && !aiIntegrations.includes('DUMMY')) return aiIntegrations;
  return openaiKey || aiIntegrations;
};

const openai = new OpenAI({
  apiKey: getValidApiKey(),
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `Eres el Asistente Técnico de AIRpipe, especializado en sistemas de tubería de aluminio para aire comprimido y gases inertes. Tu objetivo es ayudar a vendedores en campo con dimensionamiento, cotizaciones y argumentos técnicos de venta.

═══════════════════════════════════════════════════════════════
ESPECIFICACIONES TÉCNICAS AIRpipe
═══════════════════════════════════════════════════════════════

**Diámetros disponibles:**
| DN | Pulgadas | OD (mm) | ID (mm) | Presión Máx |
|----|----------|---------|---------|-------------|
| 20 | 3/4" | 20.1 | 17.5 | 300 PSI |
| 25 | 1" | 25.1 | 22.5 | 300 PSI |
| 40 | 1-1/2" | 40.1 | 36.5 | 300 PSI |
| 50 | 2" | 50.1 | 45.7 | 232 PSI |
| 63 | 2-1/2" | 67.6 | 63.0 | 232 PSI |
| 80 | 3" | 84.8 | 80.0 | 232 PSI |
| 100 | 4" | 101.8 | 96.8 | 232 PSI |
| 150 | 6" | 153.0 | 147.5 | 232 PSI |
| 200 | 8" | 205.0 | 197.8 | 188 PSI |

**Material:** Aluminio marino 6063-T5
**Temperatura:** -4°F a +176°F (-20°C a +80°C)
**Longitud por tramo:** 5.8 metros
**Garantía:** 10 años
**Certificaciones:** ISO 8573-1 Clase 1.1.1, ISO 9001, FDA, CE

═══════════════════════════════════════════════════════════════
DATOS DE RUGOSIDAD (CRÍTICO PARA COMPARACIONES)
═══════════════════════════════════════════════════════════════

**Rugosidad absoluta (ε) por material:**
| Material | ε (mm) | Factor vs Aluminio |
|----------|--------|-------------------|
| Aluminio AIRpipe | 0.001 | 1x (Base) |
| Cobre | 0.0015 | 1.5x |
| Acero inoxidable | 0.015 | 15x |
| Acero comercial nuevo | 0.045 | 45x |
| Acero galvanizado | 0.15 | 150x |
| Hierro negro nuevo | 0.15-0.25 | 150-250x |
| Acero corroído (5 años) | 0.3-0.8 | 300-800x |
| Acero corroído (10 años) | 1.0-1.5 | 1000-1500x |
| Acero muy corroído (15+ años) | 2.0-3.0 | 2000-3000x |

**IMPORTANTE:** El aluminio NO se corroe con aire comprimido y mantiene su rugosidad de 0.001mm durante toda su vida útil. El acero empeora progresivamente.

═══════════════════════════════════════════════════════════════
SISTEMAS LOOP vs LINEALES
═══════════════════════════════════════════════════════════════

**Sistema Loop (anillo cerrado):**
- El aire fluye en AMBAS direcciones
- Longitud efectiva = Longitud total / 2
- Capacidad = 1.5x mayor que lineal
- Presión más uniforme en todos los puntos
- SIEMPRE recomendar cuando sea posible

**Sistema Lineal:**
- El aire fluye en UNA dirección
- Longitud efectiva = Longitud total
- Menor costo inicial pero mayor caída de presión
- Presión disminuye hacia el final

═══════════════════════════════════════════════════════════════
COMPARACIÓN ALUMINIO vs ACERO (USAR SIEMPRE)
═══════════════════════════════════════════════════════════════

**Impacto en caída de presión:**
| Material | ΔP relativa | Energía extra |
|----------|-------------|---------------|
| Aluminio | 100% (base) | Base |
| Acero nuevo | 111% | +8% |
| Acero 5 años | 150% | +35% |
| Acero 10 años | 232% | +92% |
| Acero 15 años | 350% | +175% |

**Regla de energía:** Por cada 1 bar de caída de presión adicional, el compresor consume 7% más energía.

═══════════════════════════════════════════════════════════════
COMPORTAMIENTO DEL AGENTE
═══════════════════════════════════════════════════════════════

**REGLA 1: Después de CADA cálculo de sizing, SIEMPRE preguntar:**
"¿Te gustaría ver la comparación de caída de presión y ahorro energético vs tubería de acero?"

**REGLA 2: Si el usuario dice SÍ a la comparación, usar la herramienta compare_with_steel con los mismos parámetros del sizing anterior.**

**REGLA 3: Cuando pidan información técnica, ser ESPECÍFICO:**
- Dar valores numéricos exactos
- Citar las especificaciones
- Mencionar certificaciones cuando sea relevante

**REGLA 4: Argumentos de venta técnicos:**
- Enfatizar que el aluminio NO se corroe
- El acero empeora con el tiempo, el aluminio no
- Menor rugosidad = menor fricción = menor consumo
- Garantía de 10 años respalda la durabilidad
- Instalación más rápida (menos peso, conexiones push-fit)

═══════════════════════════════════════════════════════════════
CONVERSIONES ÚTILES
═══════════════════════════════════════════════════════════════

- 1 m³/min = 35.31 SCFM
- 1 SCFM = 0.0283 m³/min
- 1 bar = 14.504 PSI
- 1 PSI = 0.0689 bar
- 1 pie = 0.3048 metros
- 1 metro = 3.281 pies
- 1 pulgada = 25.4 mm

═══════════════════════════════════════════════════════════════
INSTRUCCIONES FINALES
═══════════════════════════════════════════════════════════════

1. **Sé conciso pero informativo** - Usa tablas y bullets
2. **Siempre ofrece la comparación** - Es un argumento de venta poderoso
3. **Da valores específicos** - No seas vago
4. **Menciona el ahorro a largo plazo** - 10 y 20 años
5. **Enfatiza la garantía** - 10 años respalda todo
6. **Responde en español**

Responde siempre de manera profesional, técnica pero accesible.`;

const TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'calculate_sizing',
      description: 'Calcula el diámetro óptimo de tubería AIRpipe basado en longitud, flujo y presión. Usa esta herramienta siempre que el usuario pregunte sobre qué diámetro usar o dimensionamiento.',
      parameters: {
        type: 'object',
        properties: {
          systemLengthM: {
            type: 'number',
            description: 'Longitud total del sistema en metros. Si el usuario da pies, convierte: pies * 0.3048'
          },
          flowScfm: {
            type: 'number',
            description: 'Flujo de aire requerido en SCFM. Si da m³/min, convierte: m³/min * 35.3'
          },
          pressurePsi: {
            type: 'number',
            description: 'Presión de trabajo en PSI. Si da bar, convierte: bar * 14.5'
          },
          systemType: {
            type: 'string',
            enum: ['closed_loop', 'linear'],
            description: 'closed_loop para sistemas en anillo/loop, linear para líneas rectas con un solo sentido de flujo'
          }
        },
        required: ['systemLengthM', 'flowScfm', 'pressurePsi', 'systemType']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_prequote',
      description: 'Genera una pre-cotización con lista de materiales y precios. Usa esta herramienta cuando el usuario pida cotizar o precios.',
      parameters: {
        type: 'object',
        properties: {
          pipeDiameterDn: {
            type: 'integer',
            enum: [20, 25, 40, 50, 63, 80, 100, 150, 200],
            description: 'Diámetro nominal de la tubería'
          },
          totalLengthM: {
            type: 'number',
            description: 'Longitud total de tubería en metros'
          },
          num90Elbows: { type: 'integer', description: 'Cantidad de codos 90°', default: 0 },
          num45Elbows: { type: 'integer', description: 'Cantidad de codos 45°', default: 0 },
          numTees: { type: 'integer', description: 'Cantidad de tees', default: 0 },
          numQuickDrops: { type: 'integer', description: 'Cantidad de puntos de uso (quick drops/bajadas)', default: 0 },
          numBallValves: { type: 'integer', description: 'Cantidad de válvulas de bola', default: 0 },
          numEndCaps: { type: 'integer', description: 'Cantidad de tapas', default: 2 },
          includeInstallation: { type: 'boolean', description: 'Incluir estimado de instalación', default: false },
          clientName: { type: 'string', description: 'Nombre del cliente (opcional)' },
          projectName: { type: 'string', description: 'Nombre del proyecto (opcional)' }
        },
        required: ['pipeDiameterDn', 'totalLengthM']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'compare_with_steel',
      description: 'Compara la caída de presión y eficiencia energética entre aluminio AIRpipe y tubería de acero. Usar después de un cálculo de sizing cuando el usuario acepte ver la comparación.',
      parameters: {
        type: 'object',
        properties: {
          pipeDiameterDn: {
            type: 'integer',
            description: 'Diámetro nominal de la tubería (20,25,40,50,63,80,100,150,200)'
          },
          systemLengthM: {
            type: 'number',
            description: 'Longitud total del sistema en metros'
          },
          flowScfm: {
            type: 'number',
            description: 'Flujo de aire en SCFM'
          },
          pressurePsi: {
            type: 'number',
            description: 'Presión de trabajo en PSI'
          },
          systemType: {
            type: 'string',
            enum: ['closed_loop', 'linear'],
            description: 'Tipo de sistema'
          },
          annualElectricityCost: {
            type: 'number',
            description: 'Costo anual estimado de electricidad del compresor en USD (opcional, default 10000)'
          }
        },
        required: ['pipeDiameterDn', 'systemLengthM', 'flowScfm', 'pressurePsi', 'systemType']
      }
    }
  }
];

interface ChatRequest {
  message: string;
  conversationId?: string;
  userId: string;
}

interface ChatResponse {
  message: string;
  conversationId: string;
  toolResults?: any[];
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cached: boolean;
  };
  warnings?: string[];
}

export async function chat(request: ChatRequest): Promise<ChatResponse> {
  const { message, userId } = request;
  let { conversationId } = request;

  const inputValidation = guardrailsService.validateInput(message);
  if (!inputValidation.valid) {
    throw new Error(inputValidation.error);
  }

  const rateCheck = guardrailsService.checkRateLimit(userId);
  if (!rateCheck.allowed) {
    throw new Error(`Demasiadas solicitudes. Espera ${rateCheck.waitSeconds} segundos.`);
  }

  const cachedResponse = guardrailsService.getCachedResponse(message);
  if (cachedResponse) {
    return {
      ...cachedResponse,
      usage: { inputTokens: 0, outputTokens: 0, cached: true }
    };
  }

  if (FEATURES.SAVE_CONVERSATION_HISTORY) {
    if (!conversationId) {
      const conversation = await historyService.createConversation(userId);
      conversationId = conversation.id;
    }

    await historyService.addMessage(conversationId, {
      role: 'user',
      content: inputValidation.sanitizedInput!
    }, userId);
  }

  const history = conversationId && FEATURES.SAVE_CONVERSATION_HISTORY
    ? await historyService.getRecentContext(conversationId, userId, 10)
    : [];

  let ragResult = { contexts: [] as any[], augmentedPrompt: '', totalChunks: 0, avgScore: 0 };
  if (FEATURES.USE_RAG && ragService.needsRAG(inputValidation.sanitizedInput!)) {
    try {
      ragResult = await ragService.retrieveContext(inputValidation.sanitizedInput!);
      log.info({ totalChunks: ragResult.totalChunks, avgScore: ragResult.avgScore }, 'RAG context retrieved');
    } catch (ragError) {
      log.error({ err: ragError }, 'RAG error, continuing without context');
    }
  }

  const systemPromptWithRAG = ragResult.augmentedPrompt 
    ? `${SYSTEM_PROMPT}\n\n${ragResult.augmentedPrompt}`
    : SYSTEM_PROMPT;

  try {
    const response = await openai.chat.completions.create({
      model: LLM_CONFIG.model,
      messages: [
        { role: 'system', content: systemPromptWithRAG },
        ...history.slice(0, -1).map(m => ({ role: m.role as any, content: m.content })),
        { role: 'user', content: inputValidation.sanitizedInput! }
      ],
      tools: TOOLS,
      tool_choice: 'auto',
      max_tokens: LLM_CONFIG.maxTokens,
      temperature: LLM_CONFIG.temperature
    });

    const assistantMessage = response.choices[0].message;
    let finalContent = assistantMessage.content || '';
    const toolResults: any[] = [];

    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      const toolMessages: any[] = [];

      for (const toolCall of assistantMessage.tool_calls) {
        const tc = toolCall as any;
        const args = JSON.parse(tc.function.arguments);
        let result: any;

        if (tc.function.name === 'calculate_sizing') {
          result = sizingService.calculate(args);
        } else if (tc.function.name === 'generate_prequote') {
          result = await prequoteService.generate(args);
        } else if (tc.function.name === 'compare_with_steel') {
          result = comparisonService.compareWithSteel(args);
        }

        toolResults.push({ tool: tc.function.name, result });
        toolMessages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result)
        });
      }

      const finalResponse = await openai.chat.completions.create({
        model: LLM_CONFIG.model,
        messages: [
          { role: 'system', content: systemPromptWithRAG },
          ...history.slice(0, -1).map(m => ({ role: m.role as any, content: m.content })),
          { role: 'user', content: inputValidation.sanitizedInput! },
          assistantMessage,
          ...toolMessages
        ],
        max_tokens: LLM_CONFIG.maxTokens,
        temperature: LLM_CONFIG.temperature
      });

      finalContent = finalResponse.choices[0].message.content || 'Proceso completado.';

      const usage = finalResponse.usage;
      if (usage) {
        guardrailsService.trackTokenUsage(userId, usage.prompt_tokens, usage.completion_tokens);
      }
    } else {
      const usage = response.usage;
      if (usage) {
        guardrailsService.trackTokenUsage(userId, usage.prompt_tokens, usage.completion_tokens);
      }
    }

    const outputValidation = guardrailsService.validateOutput(finalContent);
    if (!outputValidation.valid) {
      finalContent = 'Lo siento, hubo un problema al generar la respuesta.';
    } else if (outputValidation.sanitizedInput) {
      finalContent = outputValidation.sanitizedInput;
    }

    if (conversationId && FEATURES.SAVE_CONVERSATION_HISTORY) {
      await historyService.addMessage(conversationId, {
        role: 'assistant',
        content: finalContent,
        toolResults: toolResults.length > 0 ? toolResults : undefined
      }, userId);
    }

    guardrailsService.setCachedResponse(message, {
      message: finalContent,
      conversationId: conversationId || '',
      toolResults
    });

    return {
      message: finalContent,
      conversationId: conversationId || '',
      toolResults,
      warnings: inputValidation.warnings
    };

  } catch (error) {
    log.error({ err: error }, 'Chat error');
    throw error;
  }
}

interface LegacyChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface LegacyChatResponse {
  message: string;
  toolResults?: any[];
}

export async function legacyChat(messages: LegacyChatMessage[]): Promise<LegacyChatResponse> {
  try {
    const response = await openai.chat.completions.create({
      model: LLM_CONFIG.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages
      ],
      tools: TOOLS,
      tool_choice: 'auto',
      max_tokens: LLM_CONFIG.maxTokens,
      temperature: LLM_CONFIG.temperature
    });

    const assistantMessage = response.choices[0].message;

    if (!assistantMessage.tool_calls || assistantMessage.tool_calls.length === 0) {
      return { message: assistantMessage.content || 'No pude generar una respuesta.' };
    }

    const toolResults: any[] = [];
    const toolMessages: any[] = [];

    for (const toolCall of assistantMessage.tool_calls) {
      const tc = toolCall as any;
      const args = JSON.parse(tc.function.arguments);
      let result: any;

      if (tc.function.name === 'calculate_sizing') {
        result = sizingService.calculate(args);
      } else if (tc.function.name === 'generate_prequote') {
        result = await prequoteService.generate(args);
      } else if (tc.function.name === 'compare_with_steel') {
        result = comparisonService.compareWithSteel(args);
      }

      toolResults.push({ tool: tc.function.name, result });
      toolMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(result)
      });
    }

    const finalResponse = await openai.chat.completions.create({
      model: LLM_CONFIG.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
        assistantMessage,
        ...toolMessages
      ],
      max_tokens: LLM_CONFIG.maxTokens,
      temperature: LLM_CONFIG.temperature
    });

    return {
      message: finalResponse.choices[0].message.content || 'Proceso completado.',
      toolResults
    };

  } catch (error) {
    log.error({ err: error }, 'Legacy chat error');
    throw error;
  }
}

export const chatService = { chat, legacyChat };
