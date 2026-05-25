import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

// Helper to safely instantiate GoogleGenAI lazily when requests arrive
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined. Please add your Gemini API Key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const app = express();
app.use(express.json({ limit: '20mb' }));

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    time: new Date().toISOString(),
  });
});

// 1. CHAT ENDPOINT - conversation with system instructions
app.post('/api/gemini/chat', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { history, message, systemInstruction, temperature } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Build standard contents array combining history and the new message
    // History should be structured as { role: 'user'|'model', parts: [{ text: '...' }] }
    const contents: any[] = [];
    if (Array.isArray(history)) {
      history.forEach((h: any) => {
        contents.push({
          role: h.role,
          parts: [{ text: h.text }]
        });
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: {
        systemInstruction: systemInstruction || 'You are an intelligent, friendly workspace assistant.',
        temperature: typeof temperature === 'number' ? temperature : 0.7,
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: error?.message || 'Chat generation failed' });
  }
});

// 2. SEARCH GROUNDING ENDPOINT - searches live web for current answers
app.post('/api/gemini/grounding', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    // Extract citations & query metadata
    const candidates = response.candidates?.[0];
    const groundingMetadata = candidates?.groundingMetadata;
    const groundingChunks = groundingMetadata?.groundingChunks || [];
    const webSearchQueries = groundingMetadata?.webSearchQueries || [];

    // Parse the sources to be clean and simple
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({
        title: chunk.web.title || 'Source',
        uri: chunk.web.uri,
      }));

    res.json({
      text: response.text,
      sources,
      queries: webSearchQueries,
    });
  } catch (error: any) {
    console.error('Grounding endpoint error:', error);
    res.status(500).json({ error: error?.message || 'Search grounding failed' });
  }
});

// 3. MULTIMODAL ENDPOINT - extracts information or analyzes images
app.post('/api/gemini/multimodal', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt, base64Image, mimeType } = req.body;

    if (!base64Image) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    // Strip the data URL prefix if it exists to get the pure base64 string
    const match = base64Image.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
    const pureBase64 = match ? match[2] : base64Image;
    const detectedMime = match ? match[1] : (mimeType || 'image/png');

    const imagePart = {
      inlineData: {
        data: pureBase64,
        mimeType: detectedMime,
      },
    };

    const textPart = {
      text: prompt || 'Analyze this image and explain what is in it in detail.',
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [imagePart, textPart] },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Multimodal endpoint error:', error);
    res.status(500).json({ error: error?.message || 'Multimodal analysis failed' });
  }
});

// 4. STRUCTURED SCHEMA ENDPOINT - forces model output to match specific typed JSON schemas
app.post('/api/gemini/schema', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { inputText, schemaType } = req.body;

    if (!inputText) {
      return res.status(400).json({ error: 'Input text is required' });
    }

    let responseSchema: any;

    if (schemaType === 'recipe') {
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          recipeName: { type: Type.STRING, description: 'The title of the meal or recipe.' },
          difficulty: { type: Type.STRING, description: 'Difficulty level (e.g., Easy, Medium, Expert).' },
          prepTimeMinutes: { type: Type.INTEGER, description: 'Preparation time requested in minutes.' },
          cookTimeMinutes: { type: Type.INTEGER, description: 'Actual cooking time in minutes.' },
          ingredients: {
            type: Type.ARRAY,
            description: 'Itemized ingredients lists with measurement portions.',
            items: { type: Type.STRING }
          },
          instructions: {
            type: Type.ARRAY,
            description: 'Ordered list of step-by-step instructions to create the recipe.',
            items: { type: Type.STRING }
          }
        },
        required: ['recipeName', 'ingredients', 'instructions']
      };
    } else if (schemaType === 'feedback_analysis') {
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          overallSentiment: { type: Type.STRING, description: 'Sentiment summary: POSITIVE, NEUTRAL, or NEGATIVE.' },
          sentimentScore: { type: Type.NUMBER, description: 'A score between -1.0 (extremely negative) and +1.0 (extremely positive).' },
          identifiedKeyThemes: {
            type: Type.ARRAY,
            description: 'Key pillars, topics, or features mentioned in the review.',
            items: { type: Type.STRING }
          },
          customerActionItems: {
            type: Type.ARRAY,
            description: 'Action items for the business based on this customer feedback.',
            items: { type: Type.STRING }
          },
          isSpam: { type: Type.BOOLEAN, description: 'Flag indicating if message seems to be spam/bot generated.' }
        },
        required: ['overallSentiment', 'sentimentScore', 'identifiedKeyThemes', 'customerActionItems']
      };
    } else {
      // Default to "entity_extractor" for code profiles / standard structured records
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          developerName: { type: Type.STRING, description: 'Full name extracted from text.' },
          primaryLanguages: {
            type: Type.ARRAY,
            description: 'Programming languages listed or implied.',
            items: { type: Type.STRING }
          },
          currentYearsOfExperience: { type: Type.NUMBER, description: 'Estimated years of coding experience Mentioned, default to null if not present.' },
          projects: {
            type: Type.ARRAY,
            description: 'Extracted sample highlights of software applications or projects.',
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Project name.' },
                role: { type: Type.STRING, description: 'Their exact role on this project.' },
                summary: { type: Type.STRING, description: 'One-sentence summary of what this project accomplished.' }
              },
              required: ['title', 'summary']
            }
          }
        },
        required: ['developerName', 'primaryLanguages', 'projects']
      };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: inputText,
      config: {
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.1, // low temperature coordinates high compliance with the structured JSON schema
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Schema endpoint error:', error);
    res.status(500).json({ error: error?.message || 'Structured schema extraction failed' });
  }
});

// 5. IMAGE GENERATION ENDPOINT - creates beautiful imagery using Imagen 3
app.post('/api/gemini/generate-image', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt, aspectRatio } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: '请输入生成图像的提示词' });
    }

    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: aspectRatio || '1:1',
      }
    });

    const generatedImage = response.generatedImages?.[0];
    const imageBytes = generatedImage?.image?.imageBytes;

    if (!imageBytes) {
      return res.status(500).json({ error: '模型生成图像失败，未返回图像数据' });
    }

    res.json({ imageBytes });
  } catch (error: any) {
    console.error('Image generation endpoint error:', error);
    res.status(500).json({ error: error?.message || '图像生成失败，请确认您的密钥对 Imagen 拥有访问权限' });
  }
});

// 6. PROMPT OPTIMIZATION ENDPOINT - systematically analyzes and enhances prompts in multiple domains
app.post('/api/gemini/optimize-prompt', async (req: express.Request, res: express.Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt, promptType } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: '请输入原始提示词以进行智能优化' });
    }

    const typeLabels: Record<string, string> = {
      tech: '技术开发（包含代码编写、架构设计、工程实践及技术指令）',
      debug: '问题解决（包含异常排查、性能瓶颈排查、网络调试与故障恢复）',
      content: '内容创作（包含博客、社交媒体文案、艺术创意、企划及小说等）',
      general: '通用领域综合高能任务（包含生活日常、学习规划及逻辑综合等）'
    };

    const typeLabel = typeLabels[promptType] || '通用领域综合高能任务';

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        intent: { type: Type.STRING, description: '精准识别并提炼的用户核心业务与思想意图。' },
        context: { type: Type.STRING, description: '科学补充该领域核心的前置假定、目标受众、扮演系统角色以及底层限制条件。' },
        logicalStructure: { type: Type.STRING, description: '逻辑结构的重塑过程和框架说明（说明增加了哪些层次例如角色、步骤、交互、约束）。' },
        professionalTerms: { type: Type.STRING, description: '对提示词中涉及的不精确语言进行的规范化或补充的专业化、国际化领域术语。' },
        optimizedPrompt: { type: Type.STRING, description: '最终重塑生成的黄金版提示词。应结构极其严谨（可用 Markdown 列序号划分，指明 Role / Context / Goals / Steps / Output Format ），具有强烈的目标导向、严整的限制范围和清晰的操作步骤，并且完美原汁原味地保留了用户的核心目标（切忌为了堆砌字眼而过度解读）。' },
        executionGuide: { type: Type.STRING, description: '为该优化后提示词开篇点评与提供的实测执行说明（包括：可能需要的外部环境，模型的预期高质量输出度量标准）。' }
      },
      required: ['intent', 'context', 'logicalStructure', 'professionalTerms', 'optimizedPrompt', 'executionGuide']
    };

    const systemInstruction = `你是一位世界级的提示词工程大师（Prompt Engineer）、大语言模型认知架构师与 AI 指令优化专家。
请对用户提供的不完善、片面或极简的提示词，进行极具学术与实践价值的系统化分析与深度高能增强。

该任务所属的场景类型为：【${typeLabel}】。

请始终秉承以下黄金法则进行处理：
1. 【忠实原意】：永远不能偏离用户最初始、最本真的目标意图（绝对不能进行脱离实际的过度解读，确保优化后的提示词是完成用户原定任务的更专业版、更好用版）。
2. 【上下文与角色强化】：根据不同的任务类型，引入强大的角色设定（System Persona）和前置环境上下文，使回答质量倍增。
3. 【清晰执行步骤】：在优化后的提示词中，规划出逻辑严整、可逐步推进的行动方案（Step-by-step Steps），并为大模型提供具体的输入输出规范。
4. 【技术名词规范化】：将模糊短语、大白话、错误术语智能校准为业内标准、国际化的专业命名。
5. 【结果可度量】：设立具体的输出质量门槛或可测量的效果标准。

输出时，严格按照 JSON schema 填充。返回合法的、可被解析的 JSON 字符串，不要有多余的 Markdown 包裹字符。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `这是待优化的原始提示词内容:\n"""\n${prompt}\n"""\n请立即为我完成黄金重塑。`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.3,
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Prompt optimizer endpoint error:', error);
    res.status(500).json({ error: error?.message || '提示词智能优化解析发生异常' });
  }
});

// Serves built frontend statically in production, or binds Vite dev server in development
if (isProd) {
  const distPath = path.resolve(__dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'));
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const viteServer = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(viteServer.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Interactive AI Sandbox Server] Live at http://localhost:${PORT}`);
});
