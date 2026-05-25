import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  MessageSquare,
  Search,
  Image as ImageIcon,
  FileJson,
  Send,
  Sparkles,
  Check,
  Copy,
  Upload,
  ExternalLink,
  Sliders,
  Globe,
  HelpCircle,
  FileText,
  AlertTriangle,
  RotateCcw,
  Palette,
  Brush,
  Download,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  Trash2,
  Maximize2,
  Type as TextIcon
} from 'lucide-react';

// Define TS Interfaces
interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface GroundingSource {
  title: string;
  uri: string;
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'chat' | 'grounding' | 'multimodal' | 'schema' | 'imagelab' | 'prompt'>('chat');

  // Server Health State
  const [apiStatus, setApiStatus] = useState<{ checked: boolean; ok: boolean; hasApiKey: boolean }>({
    checked: false,
    ok: false,
    hasApiKey: false,
  });

  // State: Chat Workspace
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('你是一个智能、友好的软件工程导师。');
  const [temperature, setTemperature] = useState(0.7);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatPreset, setChatPreset] = useState('mentor');

  // State: Grounding Workspace
  const [groundingQuery, setGroundingQuery] = useState('');
  const [groundingResult, setGroundingResult] = useState('');
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [groundingQueries, setGroundingQueries] = useState<string[]>([]);
  const [groundingLoading, setGroundingLoading] = useState(false);

  // State: Multimodal Workspace
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState('');
  const [multimodalPrompt, setMultimodalPrompt] = useState('请精确地详细描述此图像，并提取其中的任何文本、图表或视觉结构。');
  const [multimodalResult, setMultimodalResult] = useState('');
  const [multimodalLoading, setMultimodalLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State: Schema Workspace
  const [schemaType, setSchemaType] = useState<'recipe' | 'feedback_analysis' | 'developer_profile'>('feedback_analysis');
  const [schemaInput, setSchemaInput] = useState(
    '评论：老实说，这个包管理器绝对是救星。安装极其迅速，本周为我们节省了12小时的构建时间。然而，在线文档索引非常不尽人意，使用简单的关键词搜索会返回太多过时的结果。他们肯定需要对搜索界面进行升级，配备AI或语义过滤器！由 John Miller 留在 Chrome 浏览器中。'
  );
  const [schemaResult, setSchemaResult] = useState<any>(null);
  const [schemaLoading, setSchemaLoading] = useState(false);

  // State: Image Lab (Imagen 3 Text-to-Image)
  const [imagePrompt, setImagePrompt] = useState('一幅典雅的水墨画，表现云雾缭绕的高山松石，留白意境，新中式美学，极简风格，高清艺术作品');
  const [imageAspectRatio, setImageAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '3:4'>('1:1');
  const [imageStyle, setImageStyle] = useState<string>('watercolor');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageGenLoading, setImageGenLoading] = useState(false);
  const [imageGenError, setImageGenError] = useState<string | null>(null);

  // State: Client Canvas Editor
  const [editorImage, setEditorImage] = useState<string | null>(null);
  const [editorFilter, setEditorFilter] = useState<string>('none');
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  
  // Drawing states
  const [drawingMode, setDrawingMode] = useState<boolean>(false);
  const [brushColor, setBrushColor] = useState<string>('#ef4444');
  const [brushSize, setBrushSize] = useState<number>(6);
  
  // Text Overlay states
  const [editorText, setEditorText] = useState<string>('');
  const [editorTextX, setEditorTextX] = useState<number>(50);
  const [editorTextY, setEditorTextY] = useState<number>(85);
  const [editorTextColor, setEditorTextColor] = useState<string>('#ffffff');
  const [editorTextSize, setEditorTextSize] = useState<number>(24);

  // AI Edit Advisor states
  const [aiEditPrompt, setAiEditPrompt] = useState('将此图微调色调，增加一丝王家卫电影胶片的厚重感、故事质感和温暖绿调');
  const [aiEditResult, setAiEditResult] = useState<string>('');
  const [aiEditLoading, setAiEditLoading] = useState<boolean>(false);

  // Canvas Drawing Utilities
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef<boolean>(false);
  const drawingPathsRef = useRef<{ x: number; y: number; color: string; size: number; isStart: boolean }[]>([]);

  // Clipboard Alerts State
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  // State: Prompt Optimization
  const [optRawPrompt, setOptRawPrompt] = useState('我想写个快排算法，用typescript，希望性能好一点。');
  const [optPromptType, setOptPromptType] = useState<'tech' | 'debug' | 'content' | 'general'>('tech');
  const [optResult, setOptResult] = useState<{
    intent: string;
    context: string;
    logicalStructure: string;
    professionalTerms: string;
    optimizedPrompt: string;
    executionGuide: string;
  } | null>(null);
  const [optLoading, setOptLoading] = useState(false);
  const [optError, setOptError] = useState<string | null>(null);

  // Perform server health check on load
  useEffect(() => {
    checkServerHealth();
  }, []);

  const checkServerHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setApiStatus({ checked: true, ok: true, hasApiKey: data.hasApiKey });
      } else {
        setApiStatus({ checked: true, ok: false, hasApiKey: false });
      }
    } catch {
      setApiStatus({ checked: true, ok: false, hasApiKey: false });
    }
  };

  const triggerCopyNotification = (key: string) => {
    setCopiedStates((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setCopiedStates((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  };

  const handleCopyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    triggerCopyNotification(key);
  };

  // Preset Handlers for Chat Persona
  const handlePresetChange = (persona: string) => {
    setChatPreset(persona);
    if (persona === 'mentor') {
      setSystemInstruction('你是一个智能、友好的软件工程导师。');
    } else if (persona === 'copywriter') {
      setSystemInstruction('你的职业是一位专业的转化文案撰写人。你擅长撰写简明扼要、有说服力且专注于产品价值主张的文案。');
    } else if (persona === 'concise') {
      setSystemInstruction('你是一个极简主义的现代AI聊天助手。你的回答必须极其简短（最多1-2个要点），只提供核心事实，没有任何客套冗余的修饰词。');
    } else if (persona === 'creative') {
      setSystemInstruction('你是一个富有创意的头脑风暴伙伴。能够提供独特、跳出常规且具备可操作性的构思与比喻建议。');
    }
  };

  // Server Call: Chat
  const handleSendChatMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: 'user',
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      // Format history correctly for the server payload
      const historyPayload = chatHistory.map((msg) => ({
        role: msg.role,
        text: msg.text,
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: historyPayload,
          message: userMsg.text,
          systemInstruction,
          temperature,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const modelMsg: ChatMessage = {
          id: Math.random().toString(),
          role: 'model',
          text: data.text || '未返回任何有效响应。',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatHistory((prev) => [...prev, modelMsg]);
      } else {
        const errorMsg: ChatMessage = {
          id: Math.random().toString(),
          role: 'model',
          text: `⚠️ 来自服务器的响应错误: ${data.error || '处理聊天消息失败。'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatHistory((prev) => [...prev, errorMsg]);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: `⚠️ 网络连接错误：无法成功连接至后端数据终点。请确认服务端容器正常。`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistory((prev) => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  // Server Call: Grounding Search
  const handleSearchGrounding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groundingQuery.trim() || groundingLoading) return;

    setGroundingLoading(true);
    setGroundingResult('');
    setGroundingSources([]);
    setGroundingQueries([]);

    try {
      const res = await fetch('/api/gemini/grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: groundingQuery }),
      });

      const data = await res.json();
      if (res.ok) {
        setGroundingResult(data.text);
        setGroundingSources(data.sources || []);
        setGroundingQueries(data.queries || []);
      } else {
        setGroundingResult(`⚠️ 谷歌检索接地错误: ${data.error || '搜索失败。'}`);
      }
    } catch {
      setGroundingResult('⚠️ 网络连接错误: 无法与搜索接地端取得连接。');
    } finally {
      setGroundingLoading(false);
    }
  };

  // Handle Drag & Drop For Files
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('请上传标准的图片文件（PNG, JPG, WEBP 等）。');
      return;
    }
    setImageFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Server Call: Multimodal Analysis
  const handleAnalyzeImage = async () => {
    if (!selectedImage || multimodalLoading) return;

    setMultimodalLoading(true);
    setMultimodalResult('');

    try {
      const res = await fetch('/api/gemini/multimodal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: multimodalPrompt,
          base64Image: selectedImage,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMultimodalResult(data.text);
      } else {
        setMultimodalResult(`⚠️ 多模态识图错误: ${data.error || '解析图像失败。'}`);
      }
    } catch {
      setMultimodalResult('⚠️ 网络错误: 无法成功访问多模态解析服务端。');
    } finally {
      setMultimodalLoading(false);
    }
  };

  const setMultimodalPreset = (presetText: string) => {
    setMultimodalPrompt(presetText);
  };

  // Server Call: Schema structured JSON output
  const handleGenerateSchemaOutput = async () => {
    if (!schemaInput.trim() || schemaLoading) return;

    setSchemaLoading(true);
    setSchemaResult(null);

    try {
      const res = await fetch('/api/gemini/schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputText: schemaInput,
          schemaType,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSchemaResult(data);
      } else {
        setSchemaResult({ error: data.error || '结构化提取失败' });
      }
    } catch {
      setSchemaResult({ error: '网络连接错误: 无法访问类型Schema转换模块。' });
    } finally {
      setSchemaLoading(false);
    }
  };

  const loadSchemaPresetText = (type: 'recipe' | 'feedback_analysis' | 'developer_profile') => {
    setSchemaType(type);
    if (type === 'recipe') {
      setSchemaInput(
        '生成一份健康的备餐计划。我想做一份简单的泰式打抛辣鸡，因为我很喜欢大蒜和辣椒碎。准备工作大约需要15分钟，烹饪大约需要10分钟。提到茉莉香米和可选的煎蛋！难度设为中等。'
      );
    } else if (type === 'feedback_analysis') {
      setSchemaInput(
        '评论：老实说，这个包管理器绝对是救星。安装极其迅速，本周为我们节省了12小时的构建时间。然而，在线文档索引非常不尽人意，使用简单的关键词搜索会返回太多过时的结果。他们肯定需要对搜索界面进行升级，配备AI或语义过滤器！由 John Miller 留在 Chrome 浏览器中。'
      );
    } else if (type === 'developer_profile') {
      setSchemaInput(
        '开发者档案：Sarah Jenkins。作为 React 前端工程师工作超过6年。精通 TypeScript、React、Tailwind 和 GraphQL。Sarah 曾主导年收入4000万美元的结账页面迁移至 NextJS 框架的工作。Sarah 还使用 Storybook 开发了内部组件蓝图库，使原型设计速度加快了30精度。'
      );
    }
  };

  // ==========================================
  // PROMPT OPTIMIZER WORKFLOW METHODS
  // ==========================================
  const handleOptimizePrompt = async () => {
    if (!optRawPrompt.trim() || optLoading) return;
    setOptLoading(true);
    setOptError(null);
    setOptResult(null);

    try {
      const res = await fetch('/api/gemini/optimize-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: optRawPrompt,
          promptType: optPromptType,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setOptResult(data);
      } else {
        setOptError(data.error || '提示词优化服务返回异常，请稍后重试');
      }
    } catch {
      setOptError('网络通信异常: 无法与提示词优化服务取得连接。');
    } finally {
      setOptLoading(false);
    }
  };

  const loadPromptPreset = (type: 'tech' | 'debug' | 'content' | 'general') => {
    setOptPromptType(type);
    if (type === 'tech') {
      setOptRawPrompt('我想实现一个快速排序（Quick Sort）函数，用 typescript 写。希望能有较好的性能。');
    } else if (type === 'debug') {
      setOptRawPrompt('我的 Node.js 网页加载超级慢，CPU 偶尔飙高，怎么找出哪里慢，该怎么解决？');
    } else if (type === 'content') {
      setOptRawPrompt('帮我写一个推销人机工学机械键盘的微信朋友圈广告文案，要幽默逗趣、突出肩颈护航，最好加点 Emoji。');
    } else if (type === 'general') {
      setOptRawPrompt('我想要一份大学三年级学期内提高基础英语日常口语能力的行动计划指南，简单实用就好。');
    }
  };

  const runOptimizedInChat = () => {
    if (!optResult?.optimizedPrompt) return;
    setChatInput(optResult.optimizedPrompt);
    setActiveTab('chat');
  };

  const runOptimizedInImageLab = () => {
    if (!optResult?.optimizedPrompt) return;
    // Extract just text without layout codes if they want, or use full
    setImagePrompt(optResult.optimizedPrompt);
    setActiveTab('imagelab');
  };

  // ==========================================
  // IMAGE LAB & CANVAS EDITOR WORKFLOW METHODS
  // ==========================================

  // Trigger re-render whenever Canvas Editor inputs change
  useEffect(() => {
    if (activeTab === 'imagelab') {
      renderCanvas();
    }
  }, [
    activeTab,
    editorImage,
    editorFilter,
    rotation,
    flipH,
    flipV,
    editorText,
    editorTextX,
    editorTextY,
    editorTextColor,
    editorTextSize,
    drawingMode,
    brushColor,
    brushSize
  ]);

  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !editorImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous'; // prevent canvas tainting
    img.onload = () => {
      // Rotation triggers inverted dimensions if 90 or 270 degrees
      const isRotated90or270 = rotation === 90 || rotation === 270;
      const baseWidth = img.naturalWidth || img.width || 512;
      const baseHeight = img.naturalHeight || img.height || 512;

      // Restrict maximum display bounds to maintain performance
      const maxDim = 800;
      let scale = 1;
      if (Math.max(baseWidth, baseHeight) > maxDim) {
        scale = maxDim / Math.max(baseWidth, baseHeight);
      }

      const drawWidth = baseWidth * scale;
      const drawHeight = baseHeight * scale;

      canvas.width = isRotated90or270 ? drawHeight : drawWidth;
      canvas.height = isRotated90or270 ? drawWidth : drawHeight;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();

      // Position context at center for accurate transforms
      ctx.translate(canvas.width / 2, canvas.height / 2);

      // Rotate
      ctx.rotate((rotation * Math.PI) / 180);

      // Flips
      const scaleX = flipH ? -1 : 1;
      const scaleY = flipV ? -1 : 1;
      ctx.scale(scaleX, scaleY);

      // Draw original image centered
      ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
      ctx.restore();

      // Pixel Filters application
      ctx.save();
      let filterString = '';
      if (editorFilter === 'grayscale') filterString = 'grayscale(100%)';
      else if (editorFilter === 'sepia') filterString = 'sepia(80%)';
      else if (editorFilter === 'invert') filterString = 'invert(100%)';
      else if (editorFilter === 'darknoir') filterString = 'brightness(60%) contrast(150%) grayscale(100%)';
      else if (editorFilter === 'neonvibrant') filterString = 'saturate(200%) contrast(110%)';
      else if (editorFilter === 'blur') filterString = 'blur(6px)';
      else if (editorFilter === 'vintage') filterString = 'brightness(95%) sepia(35%) contrast(85%) hue-rotate(-15deg)';

      if (filterString) {
        ctx.filter = filterString;
        ctx.drawImage(canvas, 0, 0); // Self-apply filtered pixels
        ctx.filter = 'none';
      }
      ctx.restore();

      // Scribble lines drawing
      if (drawingPathsRef.current.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        drawingPathsRef.current.forEach((pt) => {
          if (pt.isStart) {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = pt.size;
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
          }
        });
        ctx.restore();
      }

      // Typography overlay with custom position, size, and Microsoft YaHei values
      if (editorText.trim()) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `bold ${editorTextSize}px "Microsoft YaHei", "微软雅黑", sans-serif`;
        ctx.fillStyle = editorTextColor;
        
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        const tx = (editorTextX / 100) * canvas.width;
        const ty = (editorTextY / 100) * canvas.height;
        ctx.fillText(editorText, tx, ty);
        ctx.restore();
      }
    };
    img.src = editorImage;
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  };

  const handleStartDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawingMode) return;
    isDrawingRef.current = true;
    const { x, y } = getCanvasCoords(e);
    drawingPathsRef.current.push({ x, y, color: brushColor, size: brushSize, isStart: true });
  };

  const handleDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawingMode || !isDrawingRef.current) return;
    const { x, y } = getCanvasCoords(e);
    drawingPathsRef.current.push({ x, y, color: brushColor, size: brushSize, isStart: false });
    
    // Smooth responsive drawing lines
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;
      const prevPt = drawingPathsRef.current[drawingPathsRef.current.length - 2];
      if (prevPt && !prevPt.isStart) {
        ctx.beginPath();
        ctx.moveTo(prevPt.x, prevPt.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handleStopDrawing = () => {
    isDrawingRef.current = false;
  };

  const handleClearDrawing = () => {
    drawingPathsRef.current = [];
    renderCanvas();
  };

  const handleDownloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/jpeg', 0.95);
      const a = document.createElement('a');
      a.href = url;
      a.download = `observer_art_editorial_${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      alert('下载图片失败，可能受到域安全影响。请尝试直接右键图片以复制或存储副本！');
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim() || imageGenLoading) return;
    setImageGenLoading(true);
    setImageGenError(null);

    let styledPrompt = imagePrompt;
    if (imageStyle === 'watercolor') {
      styledPrompt += '，艺术水墨水彩风格，大师之作，绝美色调，意境深远，Microsoft YaHei';
    } else if (imageStyle === 'photorealistic') {
      styledPrompt += '，8k分辨率，照片级真实，极致细节，专业摄影，自然采光';
    } else if (imageStyle === 'lineart') {
      styledPrompt += '，极简线条艺术，白描细节，干净背景，日系画本插画';
    } else if (imageStyle === 'isometric') {
      styledPrompt += '，3D等距透视风格，现代简约明朗立体感，唯美光影渲染';
    } else if (imageStyle === 'pixel') {
      styledPrompt += '，精美像素艺术风格，16bit复古电玩原画，生动颗粒色彩';
    } else if (imageStyle === 'cyberpunk') {
      styledPrompt += '，赛博朋克霓虹美学，暗影幽深，温差反差，极强科幻厚重感';
    }

    try {
      const res = await fetch('/api/gemini/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: styledPrompt,
          aspectRatio: imageAspectRatio,
        }),
      });

      const data = await res.json();
      if (res.ok && data.imageBytes) {
        const fullBase64 = `data:image/jpeg;base64,${data.imageBytes}`;
        setGeneratedImage(fullBase64);
        setEditorImage(fullBase64);
        // Reset canvas transforms
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        setEditorText('');
        setEditorFilter('none');
        drawingPathsRef.current = [];
      } else {
        setImageGenError(data.error || '图像生成请求失败，请确认密钥有 Imagen 3 运行权限。');
      }
    } catch {
      setImageGenError('网络通信异常: 无法与 Imagen 生成服务器取得连接。');
    } finally {
      setImageGenLoading(false);
    }
  };

  const handleAiEditAdvice = async () => {
    if (!editorImage || aiEditLoading) return;
    setAiEditLoading(true);
    setAiEditResult('');

    try {
      const res = await fetch('/api/gemini/multimodal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `作为一位顶级的美学设计指导与智能图像修图大师，请结合给出的图像以及用户的修图建议意图（用户的具体修饰想法：“${aiEditPrompt}”），给出：\n1. 对当前图像特征与色调的专业美学点评。\n2. 详尽、可操作的色调、构图或文案修饰指导，并推荐在以下滤镜或操作中哪个最合适：Vintage (复古胶片), Dark Noir (深邃墨白), Neon Vibrant (鲜艳科技), Blur (蒙太奇模糊) 等。\n3. 为 Imagen 3 引擎重新提炼生成的最优全新图像创做英汉双语提示词 (Prompt)，供用户直接拷贝一键重新生成全新的优美艺术画卷。`,
          base64Image: editorImage,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAiEditResult(data.text);
      } else {
        setAiEditResult(`⚠️ 智能修改评鉴失败: ${data.error || '服务模型返回解析异常。'}`);
      }
    } catch {
      setAiEditResult('⚠️ 通信错误: 无法提交多模态大师平台进行分析。');
    } finally {
      setAiEditLoading(false);
    }
  };

  const handleLoadFileToEditor = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setEditorImage(reader.result as string);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setEditorText('');
      setEditorFilter('none');
      drawingPathsRef.current = [];
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[#fdfcf8] text-[#121212] font-sans antialiased relative selection:bg-[#121212] selection:text-white" id="main-container">
      {/* Background radial-dots pattern representing observation/print paper texture */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none editorial-dots z-0"></div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Top warning banner styled elegant, dark editorial layout */}
        {apiStatus.checked && !apiStatus.hasApiKey && (
          <div className="bg-red-950 text-red-150 border-b border-black py-3 px-4 flex justify-between items-center z-30 font-mono text-[11px] tracking-wide" id="api-warning-banner">
            <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-red-400 shrink-0" size={14} />
                <span><span className="font-bold underline uppercase">系统警报:</span> GEMINI_API_KEY 环境变量目前缺失。请在您的 Applet 密钥设置 (Secrets) 中填写 API Key。</span>
              </div>
              <button onClick={checkServerHealth} className="underline hover:text-white text-[10px] uppercase font-bold shrink-0">重试</button>
            </div>
          </div>
        )}

        {/* Primary Header styled directly from "The Observer" print masthead template */}
        <header className="border-b border-black bg-[#fdfcf8]/95 backdrop-blur-sm sticky top-0 z-20" id="main-header">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <h1 className="text-4xl text-[44px] md:text-[52px] font-normal font-serif italic tracking-tighter leading-none mb-1 text-neutral-950 font-serif">
                交互式 AI 沙盒
              </h1>
              <p className="text-[10px] uppercase tracking-[0.4em] font-bold opacity-60">
                第 44 号公告 &bull; 综合测试工作区 &bull; 基于 GEMINI-3.5 旗舰模型驱动
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 text-xs font-mono">
              {/* Server Status Indicator */}
              <div className="flex items-center gap-2 bg-neutral-900 text-white py-1.5 px-3 uppercase text-[10px] tracking-widest font-bold">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${apiStatus.hasApiKey ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`}></span>
                <span>{apiStatus.hasApiKey ? 'API 连接正常' : '服务器密钥缺失'}</span>
              </div>
              
              <button
                onClick={checkServerHealth}
                className="p-2 border border-black/10 hover:border-black text-[#121212] bg-white transition-all hover:bg-neutral-50 cursor-pointer flex items-center gap-1 text-[11px] font-bold tracking-tight"
                title="验证并重新加载连接状态"
                id="btn-refresh-health"
              >
                <RotateCcw size={13} />
                <span>检查连接</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content View Grid */}
        <main className="max-w-6xl mx-auto px-6 py-8 flex-grow w-full" id="dashboard-main">
          
          {/* Workspace Tabs Navigation styled like luxury print news editorial sections */}
          <div className="flex border-b-2 border-black mb-8 overflow-x-auto whitespace-nowrap scrollbar-none gap-8 text-[11px] uppercase tracking-widest font-bold pb-2.5" id="workspace-tabs">
            <button
              onClick={() => setActiveTab('chat')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'chat'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-chat"
            >
              01 &bull; 智能对话聊天
            </button>

            <button
              onClick={() => setActiveTab('grounding')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'grounding'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-grounding"
            >
              02 &bull; 谷歌搜索接地 (Grounding)
            </button>

            <button
              onClick={() => setActiveTab('multimodal')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'multimodal'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-multimodal"
            >
              03 &bull; 多模态图像分析
            </button>

            <button
              onClick={() => setActiveTab('schema')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'schema'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-schema"
            >
              04 &bull; 结构化 JSON Schema
            </button>

            <button
              onClick={() => setActiveTab('imagelab')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'imagelab'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-imagelab"
            >
              05 &bull; AI 图像创作与编辑 (Image Lab)
            </button>

            <button
              onClick={() => setActiveTab('prompt')}
              className={`pb-2 transition-all relative cursor-pointer ${
                activeTab === 'prompt'
                  ? 'text-neutral-950 border-b-2 border-neutral-950 font-bold'
                  : 'text-neutral-450 hover:text-neutral-950 font-medium opacity-55 hover:opacity-100'
              }`}
              id="tab-prompt"
            >
              06 &bull; AI 提示词智能优化
            </button>
          </div>

          {/* Tab Views */}
          <div className="grid grid-cols-1 gap-8" id="workspace-viewport">
            
            {/* TAB 1: INTELLIGENT CHAT WORKSPACE */}
            {activeTab === 'chat' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="chat-workspace">
                {/* Left Parameter Panel */}
                <div className="lg:col-span-4 bg-[#fcfbf7] border border-black/10 p-6 flex flex-col justify-between" id="chat-sidebar">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 pb-3 border-b border-black/10">
                      <Sliders size={15} className="text-neutral-800" />
                      <h3 className="font-serif italic font-semibold text-lg text-neutral-900 text-serif">沙盒参数设置</h3>
                    </div>

                    <div className="space-y-5">
                      {/* Persona selector preset switches */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-3">预设角色模型</label>
                        <div className="grid grid-cols-2 gap-2" id="persona-grid">
                          <button
                            type="button"
                            onClick={() => handlePresetChange('mentor')}
                            className={`text-left p-2.5 border text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer rounded-none font-semibold ${
                              chatPreset === 'mentor'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="preset-mentor"
                          >
                            🎓 技术导师
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetChange('copywriter')}
                            className={`text-left p-2.5 border text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer rounded-none font-semibold ${
                              chatPreset === 'copywriter'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="preset-copywriter"
                          >
                            ✍️ 文案顾问
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetChange('creative')}
                            className={`text-left p-2.5 border text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer rounded-none font-semibold ${
                              chatPreset === 'creative'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="preset-creative"
                          >
                            💡 创意风暴
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetChange('concise')}
                            className={`text-left p-2.5 border text-[10px] tracking-wider uppercase transition-all duration-250 cursor-pointer rounded-none font-semibold ${
                              chatPreset === 'concise'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="preset-concise"
                          >
                            ⚡ 精炼无废话
                          </button>
                        </div>
                      </div>

                      {/* System Instructions Area */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2.5">系统设定提示词 (System Instructions)</label>
                        <textarea
                          value={systemInstruction}
                          onChange={(e) => {
                            setSystemInstruction(e.target.value);
                            setChatPreset('custom');
                          }}
                          className="w-full h-32 border border-black/15 p-3 text-xs focus:outline-none focus:border-black/55 bg-white text-neutral-900 leading-relaxed font-sans placeholder-neutral-400 resize-none transition-colors"
                          placeholder="在此注入控制生成式智能体的基础行为设定..."
                          id="system-instruction-input"
                        />
                      </div>

                      {/* Temperature Input Parameters */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest">温度发散系数 (Temperature)</label>
                          <span className="text-[10px] font-mono font-bold bg-neutral-900 text-white px-2 py-0.5">{temperature}</span>
                        </div>
                        <input
                          type="range"
                          min="0.0"
                          max="1.0"
                          step="0.1"
                          value={temperature}
                          onChange={(e) => setTemperature(parseFloat(e.target.value))}
                          className="w-full accent-neutral-950 mt-2 cursor-pointer"
                          id="temperature-slider"
                        />
                        <div className="flex justify-between text-[9px] text-neutral-450 uppercase font-mono tracking-wider mt-1">
                          <span>低温 (确定性精准)</span>
                          <span>高温 (发散与灵感)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Info Card block */}
                  <div className="border-t border-black/10 pt-4 mt-6 text-[11px] leading-relaxed text-neutral-500 font-sans italic">
                    所有对话连接与请求均以无状态格式处理，端到端保障您的检索历史安全。
                  </div>
                </div>

                {/* Right Chat Thread Area */}
                <div className="lg:col-span-8 flex flex-col bg-white border border-black/10 min-h-[520px] max-h-[600px] shadow-sm relative" id="chat-frame">
                  {/* Thread Header bar */}
                  <div className="border-b border-black/10 px-5 py-4 bg-[#fcfbf7] flex justify-between items-center z-10">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-neutral-950 animate-ping"></span>
                      <span className="text-[10px] font-bold text-neutral-600 font-mono tracking-widest uppercase">实时对话流模式</span>
                    </div>
                    {chatHistory.length > 0 && (
                      <button
                        onClick={() => setChatHistory([])}
                        className="text-[9px] font-bold bg-white hover:bg-neutral-50 border border-black/25 text-neutral-800 px-3 py-1 transition-colors uppercase tracking-widest cursor-pointer"
                        id="btn-clear-chat"
                      >
                        清空历史记录
                      </button>
                    )}
                  </div>

                  {/* Output thread list */}
                  <div className="flex-grow overflow-y-auto p-6 space-y-6 bg-transparent" id="chat-messages-container">
                    {chatHistory.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center px-4 py-16">
                        <div className="w-10 h-10 border border-black/20 flex items-center justify-center text-neutral-400 mb-4 bg-[#fdfcf8]">
                          <MessageSquare size={16} />
                        </div>
                        <h4 className="font-serif italic font-semibold text-lg text-neutral-800">黑曜石对话总分类账</h4>
                        <p className="text-xs text-neutral-500 max-w-sm mt-2 leading-relaxed">
                          您与 Gemini-3.5 的交互将在此处展示。在下方轻松输入您的问题或想法，随时在左侧调整系统行为词以引导回答风格。
                        </p>
                      </div>
                    ) : (
                      chatHistory.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                        >
                          {msg.role === 'user' ? (
                            <div className="bg-neutral-900 text-white font-medium p-4 border border-neutral-900 rounded-none text-sm leading-relaxed shadow-sm">
                              <div className="whitespace-pre-wrap">{msg.text}</div>
                            </div>
                          ) : (
                            <div className="border-l-2 border-neutral-950 pl-4 py-1 pb-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800 font-sans font-normal">
                              {msg.text}
                            </div>
                          )}
                          <span className="text-[9px] text-neutral-400 font-semibold font-mono tracking-wide mt-1.5 px-1 uppercase">{msg.role === 'user' ? '发送者' : 'Gemini 核心模型'} &bull; {msg.timestamp}</span>
                        </div>
                      ))
                    )}

                    {chatLoading && (
                      <div className="flex items-center gap-2 text-neutral-500 text-xs py-2 leading-relaxed animate-pulse" id="chat-loader">
                        <Sparkles size={13} className="text-neutral-500 animate-spin shrink-0" />
                        <span className="font-mono text-[10px] tracking-wider uppercase font-semibold">正在深思并生成详尽的报告中...</span>
                      </div>
                    )}
                  </div>

                  {/* Input dialog form */}
                  <form onSubmit={handleSendChatMessage} className="p-4 border-t border-black/10 bg-[#fdfcf8]" id="chat-input-form">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="请输入消息内容或给模型的提示词指导..."
                        className="flex-1 border border-black/15 bg-white px-4 py-3 text-sm focus:outline-none focus:border-black text-neutral-900 placeholder-neutral-400 font-sans"
                        disabled={chatLoading}
                        id="chat-input-field"
                      />
                      <button
                        type="submit"
                        className="bg-neutral-950 hover:bg-neutral-800 text-white font-bold px-5 py-3 text-xs uppercase tracking-widest cursor-pointer transition-all duration-150 disabled:opacity-40"
                        disabled={chatLoading || !chatInput.trim()}
                        id="btn-send-chat"
                      >
                        <Send size={15} />
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 2: GOOGLE SEARCH GROUNDING WORKSPACE */}
            {activeTab === 'grounding' && (
              <div className="bg-white border border-black/10 p-6 md:p-8 shadow-sm max-w-4xl mx-auto" id="grounding-workspace">
                <div className="max-w-2xl mx-auto">
                  <div className="flex items-center gap-2 mb-3 pb-3 border-b border-black">
                    <span className="text-[10px] uppercase font-bold bg-neutral-950 text-white px-2 py-0.5 tracking-wider">学术研究台</span>
                    <h3 className="font-serif italic font-semibold text-xl text-neutral-900 leading-tight">Google 实时搜索接地服务 (Search Grounding)</h3>
                  </div>
                  <p className="text-xs text-neutral-500 mb-6 leading-relaxed">
                    通过将生成模型与谷歌搜索引擎连接，Gemini 可以实时查询、提炼互联网最新的网页索引数据。这能显著降低大模型的“幻觉”，从而提供配有真实引用凭证的即时事实。
                  </p>

                  <form onSubmit={handleSearchGrounding} className="mb-8 space-y-4" id="grounding-form">
                    <div>
                      <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2.5">输入您的时效性检索问题</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={groundingQuery}
                          onChange={(e) => setGroundingQuery(e.target.value)}
                          placeholder="例如：NASA 詹姆斯韦伯望远镜在 2026 年的最新科学发现、全球最新电影榜单..."
                          className="flex-1 border border-black/15 px-4 py-3 text-sm focus:outline-none focus:border-black text-neutral-900 placeholder-neutral-400"
                          id="grounding-input-field"
                          required
                        />
                        <button
                          type="submit"
                          disabled={groundingLoading}
                          className="bg-neutral-950 hover:bg-neutral-800 text-white font-bold px-6 py-3 text-xs uppercase tracking-widest cursor-pointer transition-colors disabled:opacity-45"
                          id="btn-search-grounding"
                        >
                          {groundingLoading ? '检索中...' : '开始搜索接地'}
                        </button>
                      </div>
                    </div>

                    {/* Suggestions list styled like premium small reference indices */}
                    <div className="flex flex-wrap items-center gap-2 pt-1" id="grounding-suggested-queries">
                      <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-bold">推荐检索话题:</span>
                      <button
                        type="button"
                        onClick={() => setGroundingQuery('列出 NASA 詹姆斯韦伯望远镜团队在 2026 年发表的主要发现')}
                        className="text-[10px] bg-neutral-50 border border-black/10 hover:bg-neutral-100 hover:border-black/40 text-neutral-700 px-2.5 py-1 font-mono tracking-wide rounded-none cursor-pointer"
                      >
                        🌌 太空发现
                      </button>
                      <button
                        type="button"
                        onClick={() => setGroundingQuery('谁目前是国际货币基金组织 (IMF) 的总裁？其最新的经济报告摘要是什么？')}
                        className="text-[10px] bg-neutral-50 border border-black/10 hover:bg-neutral-100 hover:border-black/40 text-neutral-700 px-2.5 py-1 font-mono tracking-wide rounded-none cursor-pointer"
                      >
                        💼 IMF 实时总裁
                      </button>
                      <button
                        type="button"
                        onClick={() => setGroundingQuery('列出 2026 年迄今为止评分最高的科幻电影作品')}
                        className="text-[10px] bg-neutral-50 border border-black/10 hover:bg-neutral-100 hover:border-black/40 text-neutral-700 px-2.5 py-1 font-mono tracking-wide rounded-none cursor-pointer"
                      >
                        🎬 2026 热门科幻片
                      </button>
                    </div>
                  </form>

                  {/* Search loader spinner */}
                  {groundingLoading ? (
                    <div className="border border-black/10 p-12 text-center bg-[#fcfbf7] flex flex-col items-center justify-center gap-3" id="grounding-spinner-loader">
                      <Globe size={20} className="text-neutral-900 animate-spin" />
                      <h5 className="font-serif italic font-semibold text-base text-neutral-800">正在查询网络实时公共索引</h5>
                      <p className="text-xs text-neutral-400 max-w-sm leading-normal">
                        同步搜索结果并对齐生成知识，为您精准编排文献引用出处与学术信用分。
                      </p>
                    </div>
                  ) : (
                    (groundingResult || groundingSources.length > 0) && (
                      <div className="space-y-6" id="grounding-results-block">
                        {/* Editorial report text block */}
                        <div className="bg-white border border-black/15 p-6 space-y-4">
                          <div className="flex justify-between items-center border-b border-black/10 pb-3">
                            <span className="text-[10px] font-bold text-neutral-600 uppercase tracking-widest font-mono">接地事实核查报告</span>
                            <button
                              onClick={() => handleCopyToClipboard(groundingResult, 'grounding')}
                              className="text-[10px] font-bold bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-black/10 px-3 py-1 uppercase tracking-wider cursor-pointer flex items-center gap-1.5 transition-all"
                              id="btn-copy-grounding font-sans"
                            >
                              {copiedStates['grounding'] ? (
                                <>
                                  <Check size={11} className="text-emerald-700" />
                                  <span className="text-emerald-700 font-bold">已复制</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={11} />
                                  <span>复制文本</span>
                                </>
                              )}
                            </button>
                          </div>
                          
                          <div className="text-neutral-900 text-[14px] leading-relaxed font-sans whitespace-pre-wrap font-normal">
                            {groundingResult}
                          </div>
                        </div>

                        {/* Internal searches executed */}
                        {groundingQueries.length > 0 && (
                          <div className="bg-[#fcfbf7] border border-black/10 p-4">
                            <h4 className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">执行的具体搜索引擎查询词</h4>
                            <div className="flex flex-wrap gap-2">
                              {groundingQueries.map((q, idx) => (
                                <span key={idx} className="bg-white border border-black/10 py-1 px-3 text-xs font-mono text-neutral-700 flex items-center gap-2 select-none">
                                  <Search size={11} className="text-neutral-400 font-bold" />
                                  {q}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Sources list formatted like reference catalogue list */}
                        {groundingSources.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest font-mono">真实引用参考文献出处</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="grounding-sources-grid">
                              {groundingSources.map((src, idx) => (
                                <a
                                  key={idx}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="bg-white border border-black/10 hover:border-black p-4 flex flex-col justify-between transition-all font-sans group hover:bg-[#fcfbf7]"
                                >
                                  <div>
                                    <div className="flex items-center gap-1.5 text-neutral-400 mb-1.5">
                                      <Search size={12} className="shrink-0" />
                                      <span className="text-[9px] font-mono uppercase tracking-wider font-semibold">参考文献［{idx+1}］</span>
                                    </div>
                                    <h5 className="font-serif italic text-sm font-semibold text-neutral-900 leading-snug group-hover:underline">{src.title}</h5>
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] text-neutral-450 font-mono mt-3 pt-2 border-t border-black/5 truncate">
                                    <span className="truncate pr-2">{src.uri}</span>
                                    <ExternalLink size={11} className="shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: MULTIMODAL ANALYZER WORKSPACE */}
            {activeTab === 'multimodal' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="multimodal-workspace">
                {/* Left File Upload control panel */}
                <div className="lg:col-span-5 bg-[#fcfbf7] border border-black/10 p-6 flex flex-col justify-between" id="multimodal-input-panel">
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 pb-3 border-b border-black/10 mb-2">
                      <ImageIcon size={16} className="text-neutral-800" />
                      <h3 className="font-serif italic font-semibold text-lg text-neutral-900">多模态图像控制中心</h3>
                    </div>

                    <div className="space-y-5">
                      {/* Media Dropzone element */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2.5">上传要分析的图像蓝图</label>
                        <div
                          onDragEnter={handleDrag}
                          onDragOver={handleDrag}
                          onDragLeave={handleDrag}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[170px] bg-white rounded-none ${
                            dragActive
                              ? 'border-neutral-900 bg-neutral-55'
                              : selectedImage
                              ? 'border-neutral-300 bg-neutral-50/20'
                              : 'border-black/15 hover:border-black hover:bg-neutral-50/25'
                          }`}
                          id="dropzone"
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                          />

                          {selectedImage ? (
                            <div className="w-full space-y-3">
                              <img
                                src={selectedImage}
                                alt="用户上传的多模态图像"
                                className="max-h-[130px] mx-auto rounded-none border border-black/10 bg-white shadow-sm p-1"
                              />
                              <div className="text-xs font-mono font-medium text-neutral-600 truncate max-w-[200px] mx-auto">
                                {imageFileName || '已导入的图像'}
                              </div>
                              <span className="text-[9px] text-neutral-450 font-bold uppercase tracking-wide block">(点击或拖拽新文件覆盖当前内容)</span>
                            </div>
                          ) : (
                            <>
                              <Upload className="text-neutral-450 mb-2.5" size={24} />
                              <h4 className="font-serif italic font-semibold text-xs text-neutral-800">拖拽文件或点击选择上传分析</h4>
                              <p className="text-[10px] text-neutral-450 font-mono mt-1 select-none">支持常见 PNG, JPEG, WEBP 图像格式</p>
                              <button
                                type="button"
                                className="mt-3.5 bg-neutral-900 hover:bg-neutral-800 text-white text-[10px] font-bold px-3 py-1.5 uppercase tracking-wider cursor-pointer"
                              >
                                选择本地文件
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Text guidance model prompts */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2.5">图像深度交互指令提示词 (Prompt)</label>
                        <textarea
                          value={multimodalPrompt}
                          onChange={(e) => setMultimodalPrompt(e.target.value)}
                          className="w-full h-24 border border-black/15 bg-white p-3 text-xs focus:outline-none focus:border-black text-neutral-900 leading-normal"
                          placeholder="精准地要求模型提取什么属性，或指导图像文字识别、格式转换..."
                          id="multimodal-prompt"
                        />
                      </div>

                      {/* Presets buttons list */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">多模态高频场景快捷预设</label>
                        <div className="flex flex-wrap gap-1.5" id="multimodal-preset-buttons">
                          <button
                            type="button"
                            onClick={() => setMultimodalPreset('转录图像中的所有文本，并保留空格和分行。去除多余格式。')}
                            className="text-[10px] bg-white hover:bg-neutral-50 border border-black/10 text-neutral-700 px-2 py-1 font-mono tracking-wider cursor-pointer"
                          >
                            📝 OCR 图像文字提取
                          </button>
                          <button
                            type="button"
                            onClick={() => setMultimodalPreset('将任何图表、架构图或流程布局解构为清晰的概念性 Markdown 表格并分析之。')}
                            className="text-[10px] bg-white hover:bg-neutral-50 border border-black/10 text-neutral-700 px-2 py-1 font-mono tracking-wider cursor-pointer"
                          >
                            📊 架构/流程分析解构
                          </button>
                          <button
                            type="button"
                            onClick={() => setMultimodalPreset('提供关于这幅图像在排版、配色、设计质感、平衡度和结构层面的精美美学书评。')}
                            className="text-[10px] bg-white hover:bg-neutral-50 border border-black/10 text-neutral-700 px-2 py-1 font-mono tracking-wider cursor-pointer"
                          >
                            💻 排版与画廊风格评鉴
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-6 border-t border-black/10">
                    <button
                      onClick={handleAnalyzeImage}
                      disabled={multimodalLoading || !selectedImage}
                      className="w-full bg-neutral-950 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs py-3 tracking-widest uppercase cursor-pointer"
                      id="btn-analyze-image"
                    >
                      {multimodalLoading ? '正在转录并破解像素中...' : '提交图像分析'}
                    </button>
                  </div>
                </div>

                {/* Right Analysis output area */}
                <div className="lg:col-span-7 bg-white border border-black/10 p-5 shadow-sm flex flex-col h-full min-h-[460px]" id="multimodal-output-panel">
                  <div className="flex justify-between items-center pb-2.5 border-b border-black/10 mb-4">
                    <div className="flex items-center gap-1.5">
                      <FileText size={14} className="text-neutral-500" />
                      <span className="text-[10px] font-bold text-neutral-600 tracking-widest uppercase font-mono">图文透视深度转录副本</span>
                    </div>
                    {multimodalResult && (
                      <button
                        onClick={() => handleCopyToClipboard(multimodalResult, 'multimodal')}
                        className="text-[10px] font-bold bg-[#fdfcf8] hover:bg-neutral-100 text-neutral-700 border border-black/10 px-3 py-1 uppercase tracking-wider cursor-pointer flex items-center gap-1 transition-all"
                        id="btn-copy-multimodal"
                      >
                        {copiedStates['multimodal'] ? (
                          <>
                            <Check size={11} className="text-emerald-700 font-bold" />
                            <span className="text-emerald-700 font-bold">已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>复制报告</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto bg-[#fdfcf8] p-5 border border-black/5" id="multimodal-results-flow">
                    {multimodalLoading ? (
                      <div className="h-full flex flex-col items-center justify-center text-center py-16">
                        <Sparkles size={22} className="text-neutral-900 animate-spin mb-3" />
                        <h4 className="font-serif italic font-semibold text-neutral-800">深度破解多模态微观结构</h4>
                        <p className="text-[11px] text-neutral-450 font-mono max-w-xs mt-1.5">
                          正在解析空间坐标、OCR 比对引擎和色彩对比曲线，请稍后。
                        </p>
                      </div>
                    ) : multimodalResult ? (
                      <div className="text-neutral-800 font-sans leading-relaxed text-sm whitespace-pre-wrap font-normal">
                        {multimodalResult}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400 py-16">
                        <ImageIcon size={24} className="text-neutral-300 mb-3" />
                        <h5 className="font-serif italic text-neutral-700 font-semibold text-sm">等待上传图像素材</h5>
                        <p className="text-[11px] text-neutral-450 font-sans max-w-sm mt-1 leading-normal">
                          在左边面板选择一份图片，指定您的分析需求（如转录、翻译、提取表格、美学解读），由 Gemini 为您进行专业解读。
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: STRUCTURED SCHEMAS STUDIO */}
            {activeTab === 'schema' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="schema-workspace">
                {/* Left schema controls panel */}
                <div className="lg:col-span-5 bg-[#fcfbf7] border border-black/10 p-6 flex flex-col justify-between" id="schema-designer">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-black/10 mb-2">
                      <div className="flex items-center gap-2">
                        <Sliders size={16} className="text-neutral-800" />
                        <h3 className="font-serif italic font-semibold text-lg text-neutral-900">结构化 JSON Schema 转换仪</h3>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Presets profiles selectors list */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-3">选择期待的高纯度 JSON 输出契约结构</label>
                        <div className="space-y-2" id="schema-pill-selectors">
                          <button
                            type="button"
                            onClick={() => loadSchemaPresetText('feedback_analysis')}
                            className={`w-full text-left px-3 py-3 border text-xs flex justify-between items-center transition-all cursor-pointer rounded-none font-semibold uppercase tracking-wide ${
                              schemaType === 'feedback_analysis'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-250 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="pill-feedback"
                          >
                            <span>📝 客户评价情感分析</span>
                            <span className="text-[9px] font-mono opacity-80">SENTIMENT JSON</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => loadSchemaPresetText('recipe')}
                            className={`w-full text-left px-3 py-3 border text-xs flex justify-between items-center transition-all cursor-pointer rounded-none font-semibold uppercase tracking-wide ${
                              schemaType === 'recipe'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-250 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="pill-recipe"
                          >
                            <span>🍳 美食食谱结构化生成</span>
                            <span className="text-[9px] font-mono opacity-80">RECIPE JSON</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => loadSchemaPresetText('developer_profile')}
                            className={`w-full text-left px-3 py-3 border text-xs flex justify-between items-center transition-all cursor-pointer rounded-none font-semibold uppercase tracking-wide ${
                              schemaType === 'developer_profile'
                                ? 'bg-neutral-950 border-neutral-950 text-white'
                                : 'bg-white border-neutral-250 text-neutral-800 hover:bg-neutral-50'
                            }`}
                            id="pill-dev-profile"
                          >
                            <span>💻 乱序文本简历关键提取</span>
                            <span className="text-[9px] font-mono opacity-80">EXTRACT JSON</span>
                          </button>
                        </div>
                      </div>

                      {/* Raw copy block box */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2.5">无结构的混沌源数据 (输入区域)</label>
                        <textarea
                          value={schemaInput}
                          onChange={(e) => setSchemaInput(e.target.value)}
                          className="w-full h-40 border border-black/15 bg-white p-3 text-xs focus:outline-none focus:border-black font-sans leading-relaxed text-neutral-900 placeholder-neutral-400"
                          placeholder="在此处贴入任意杂乱无章的文档或段落。Gemini 将按照上面精确制定的契约，提取出 100% 格式无漏洞的 JSON 对象..."
                          id="schema-input-data"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-6 border-t border-black/10">
                    <button
                      onClick={handleGenerateSchemaOutput}
                      disabled={schemaLoading || !schemaInput.trim()}
                      className="w-full bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs py-3 tracking-widest uppercase cursor-pointer transition-colors disabled:opacity-40"
                      id="btn-run-schema"
                    >
                      {schemaLoading ? '正在分析限制规范并校验约束...' : '一键格式化为严格 JSON 结构'}
                    </button>
                  </div>
                </div>

                {/* Right IDE simulated visualizer */}
                <div className="lg:col-span-7 bg-white border border-black/10 p-5 shadow-sm flex flex-col min-h-[460px]" id="schema-canvas">
                  <div className="flex justify-between items-center pb-2.5 border-b border-black/10 mb-4">
                    <div className="flex items-center gap-2">
                      <FileJson size={13} className="text-neutral-500" />
                      <span className="text-[10px] font-bold text-neutral-600 tracking-widest uppercase font-mono">核准生成的 JSON 数据账单</span>
                    </div>
                    {schemaResult && !schemaResult.error && (
                      <button
                        onClick={() => handleCopyToClipboard(JSON.stringify(schemaResult, null, 2), 'schema')}
                        className="text-[10px] font-bold bg-[#fdfcf8] hover:bg-neutral-100 text-neutral-700 border border-black/10 px-3 py-1 uppercase tracking-wider cursor-pointer flex items-center gap-1 transition-all"
                        id="btn-copy-schema-json"
                      >
                        {copiedStates['schema'] ? (
                          <>
                            <Check size={11} className="text-emerald-700 font-bold" />
                            <span className="text-emerald-700 font-bold">已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>复制原始 JSON 对象</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Dark slate monospaced visual structure layout */}
                  <div className="flex-1 overflow-y-auto bg-[#1a1a19] text-emerald-400 p-5 border border-black font-mono text-xs relative" id="schema-ide-output">
                    {schemaLoading ? (
                      <div className="h-full flex flex-col items-center justify-center text-neutral-400 space-y-3 py-16 font-mono">
                        <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
                        <span className="text-[10px] uppercase tracking-wider text-emerald-300">正在按特定的 Schema 规约对齐底层字段并做极速类型校验...</span>
                        <span className="text-[9px] text-neutral-505">正在拦截模型普通文字回答，并确保产生完美符合 Type properties 的严格结果</span>
                      </div>
                    ) : schemaResult ? (
                      <pre className="whitespace-pre-wrap leading-relaxed select-text">
                        {JSON.stringify(schemaResult, null, 2)}
                      </pre>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-center py-20 font-sans">
                        <FileJson size={28} className="text-neutral-700 mb-3" />
                        <h5 className="font-serif italic font-semibold text-[#1a1a19] text-sm">尚未提取出任何数据对象</h5>
                        <p className="text-[11px] text-neutral-450 font-sans max-w-sm mt-1 leading-normal">
                          在左侧栏自由切换契约模板，点击下方转换键，即可亲眼目睹非结构化数据被乖乖规范提取的时刻。
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: IMAGE LAB (CREATION & CANVAS EDITOR) */}
            {activeTab === 'imagelab' && (
              <div className="space-y-8 animate-fade-in" id="imagelab-workspace">
                
                {/* Section A: Text-to-Image Generation (Imagen 3) */}
                <div className="bg-[#fcfbf7] border border-black/10 p-6 shadow-sm">
                  <div className="flex items-center gap-2 pb-3.5 border-b border-black/10 mb-5">
                    <Sparkles size={18} className="text-neutral-900" />
                    <h3 className="font-serif italic font-semibold text-lg text-neutral-900">05.A • AI 创意图像创生 (Imagen 3 技术)</h3>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Generator Controls */}
                    <div className="lg:col-span-5 space-y-5">
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">1. 输入图像创意提示词 (支持中英文)</label>
                        <textarea
                          value={imagePrompt}
                          onChange={(e) => setImagePrompt(e.target.value)}
                          className="w-full h-24 border border-black/15 bg-white p-3 text-xs focus:outline-none focus:border-neutral-950 text-neutral-950 leading-relaxed font-sans"
                          placeholder="例如：一幅典雅的水墨画，山泉流韵，新中式极简主义..."
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">2. 画面画风预设</label>
                          <select
                            value={imageStyle}
                            onChange={(e) => setImageStyle(e.target.value)}
                            className="w-full border border-black/15 bg-white p-2.5 text-xs focus:outline-none text-neutral-900 cursor-pointer"
                          >
                            <option value="watercolor">新中式水墨水彩 (Watercolor)</option>
                            <option value="photorealistic">照片级写实摄影 (Photorealistic)</option>
                            <option value="lineart">极简日系白描线条 (Line Art)</option>
                            <option value="isometric">立体明快等距3D (Isometric)</option>
                            <option value="pixel">复古怀旧像素像素 (Pixel Art)</option>
                            <option value="cyberpunk">幽暗绚亮赛博朋克 (Cyberpunk)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">3. 画幅比例尺寸</label>
                          <select
                            value={imageAspectRatio}
                            onChange={(e) => setImageAspectRatio(e.target.value as any)}
                            className="w-full border border-black/15 bg-white p-2.5 text-xs focus:outline-none text-neutral-900 cursor-pointer"
                          >
                            <option value="1:1">1:1 正方形 (头像/拼贴)</option>
                            <option value="16:9">16:9 横幅 (Banner/壁纸)</option>
                            <option value="9:16">9:16 竖屏 (海报/手机)</option>
                            <option value="4:3">4:3 卡片 (标准图例)</option>
                            <option value="3:4">3:4 纵向 (经典肖像)</option>
                          </select>
                        </div>
                      </div>

                      <button
                        onClick={handleGenerateImage}
                        disabled={imageGenLoading || !imagePrompt.trim()}
                        className="w-full bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs py-3.5 tracking-widest uppercase cursor-pointer disabled:opacity-45 flex items-center justify-center gap-2 font-bold"
                      >
                        {imageGenLoading ? (
                          <>
                            <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                            <span>AI 正在勾画创作中 (等待 10~15 秒)...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={13} />
                            <span>提生创意并创生新图</span>
                          </>
                        )}
                      </button>

                      {imageGenError && (
                        <div className="bg-rose-50 text-rose-800 border-l-2 border-rose-600 p-3 text-[11px] font-sans">
                          {imageGenError}
                        </div>
                      )}
                    </div>

                    {/* Right Generator Output View */}
                    <div className="lg:col-span-7 bg-white border border-black/10 p-5 flex flex-col justify-between min-h-[300px]">
                      <div className="text-[10px] font-bold text-neutral-600 tracking-widest uppercase font-mono border-b border-black/10 pb-2.5 flex justify-between items-center">
                        <span>创作输出成果展示</span>
                        {generatedImage && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleCopyToClipboard(generatedImage, 'generated_b64')}
                              className="text-[9px] bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-black/5 px-2 py-0.5 tracking-wider font-bold cursor-pointer"
                            >
                              {copiedStates['generated_b64'] ? '已复制' : '复制 Base64 编码'}
                            </button>
                            <button
                              onClick={() => {
                                setEditorImage(generatedImage);
                                drawingPathsRef.current = [];
                                setTimeout(() => renderCanvas(), 60);
                              }}
                              className="text-[9px] bg-neutral-900 hover:bg-neutral-800 text-white px-2 py-0.5 tracking-wider font-bold cursor-pointer"
                            >
                              导入编辑画布 ↓
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex items-center justify-center py-6 bg-neutral-50/50 border border-dashed border-black/10 min-h-[220px]">
                        {imageGenLoading ? (
                          <div className="text-center space-y-2 text-neutral-450 font-mono text-xs">
                            <div className="w-6 h-6 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mx-auto"></div>
                            <p className="animate-pulse">正在精细绘制高维特征点并转译为真彩像素...</p>
                          </div>
                        ) : generatedImage ? (
                          <div className="relative group">
                            <img
                              src={generatedImage}
                              alt="Generated Art"
                              className="max-h-[320px] object-contain shadow-md border border-neutral-200"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute top-2 right-2 bg-neutral-950/80 text-white text-[9px] px-2 py-1 tracking-wider uppercase font-mono backdrop-blur-xs">
                              Imagen 3.0 Raw
                            </div>
                          </div>
                        ) : (
                          <div className="text-center font-sans py-12 text-neutral-450">
                            <ImageIcon size={32} className="mx-auto text-neutral-300 mb-3.5" />
                            <h5 className="font-serif italic font-semibold text-neutral-800 text-sm">暂无生成的艺术原画</h5>
                            <p className="text-[10px] mt-1 text-neutral-450 font-sans max-w-sm leading-relaxed">
                              输入创意并在左侧点击 “创生新图”。原画将立等可取，并能在下方高级编辑工作区进行深度二次创作！
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section B: Dynamic Photo / Vector Canvas Editor */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Column: Multi-faceted Control Panel */}
                  <div className="lg:col-span-5 bg-[#fcfbf7] border border-black/10 p-6 flex flex-col justify-between space-y-6" id="editor-control-panel-column">
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 pb-3 border-b border-black/10">
                        <Sliders size={16} className="text-neutral-800" />
                        <h3 className="font-serif italic font-semibold text-lg text-neutral-900">05.B • 高清图像高级编辑画布</h3>
                      </div>

                      {/* File Upload to bypass generator completely */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-2 font-mono">方式一: 或直接上传外部本地图像载入编辑</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleLoadFileToEditor(e.target.files[0]);
                            }
                          }}
                          className="w-full text-xs text-neutral-500 file:mr-3 file:py-1 file:px-2.5 file:border file:border-black/10 file:font-mono file:bg-white file:text-neutral-700 hover:file:bg-neutral-50 hover:file:border-neutral-950 cursor-pointer"
                        />
                      </div>

                      {/* Transform options */}
                      <div className="border-t border-black/5 pt-4 space-y-4">
                        <h4 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">1. 基础形体与几何变换</h4>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setRotation((prev) => (prev + 90) % 360)}
                            className="bg-white hover:bg-neutral-100 border border-black/10 text-neutral-800 font-mono text-[10px] uppercase font-bold py-1.5 px-3 flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <RotateCw size={11} />
                            旋转 90°
                          </button>
                          <button
                            onClick={() => setFlipH((prev) => !prev)}
                            className={`border font-mono text-[10px] uppercase font-bold py-1.5 px-3 flex items-center gap-1 cursor-pointer transition-all ${
                              flipH ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white hover:bg-neutral-100 border-black/10 text-neutral-800'
                            }`}
                          >
                            <FlipHorizontal size={11} />
                            水平翻转
                          </button>
                          <button
                            onClick={() => setFlipV((prev) => !prev)}
                            className={`border font-mono text-[10px] uppercase font-bold py-1.5 px-3 flex items-center gap-1 cursor-pointer transition-all ${
                              flipV ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white hover:bg-neutral-100 border-black/10 text-neutral-800'
                            }`}
                          >
                            <FlipVertical size={11} />
                            垂直翻转
                          </button>
                        </div>
                      </div>

                      {/* Digital Retro Filters Preset */}
                      <div className="border-t border-black/5 pt-4 space-y-3">
                        <h4 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">2. 数字艺术高定滤镜</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'none', label: '原始质感 (None)' },
                            { id: 'vintage', label: '📺 Vintage (复古胶片)' },
                            { id: 'darknoir', label: '🎬 Dark Noir (深邃墨白)' },
                            { id: 'neonvibrant', label: '🌌 Neon Vibrant (鲜艳霓虹)' },
                            { id: 'sepia', label: '⏳ Sepia (温暖岁色)' },
                            { id: 'grayscale', label: '📽️ Grayscale (灰度纪行)' },
                            { id: 'invert', label: '👽 Invert (迷幻反色)' },
                            { id: 'blur', label: '🪐 Gaussian Blur (朦胧模糊)' },
                          ].map((f) => (
                            <button
                              key={f.id}
                              onClick={() => setEditorFilter(f.id)}
                              className={`text-left p-2 border text-[11px] font-sans tracking-wide transition-all cursor-pointer truncate ${
                                editorFilter === f.id
                                  ? 'bg-neutral-950 font-semibold text-white border-neutral-950'
                                  : 'bg-white border-black/10 text-neutral-700 hover:bg-neutral-50'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Vector Painting Scribble Engine */}
                      <div className="border-t border-black/5 pt-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <h4 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">3. 矢量艺术画笔涂鸦</h4>
                          {drawingPathsRef.current.length > 0 && (
                            <button
                              onClick={handleClearDrawing}
                              className="text-[9px] text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-0.5 uppercase tracking-wider font-bold cursor-pointer"
                            >
                              清除所有涂画
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setDrawingMode((prev) => !prev)}
                            className={`border font-mono text-[10px] uppercase font-bold py-1.5 px-3 flex items-center gap-1.5 cursor-pointer transition-all ${
                              drawingMode ? 'bg-rose-600 border-rose-600 text-white animate-pulse' : 'bg-white hover:bg-neutral-100 border-black/10 text-neutral-800'
                            }`}
                          >
                            <Brush size={12} />
                            {drawingMode ? '画笔画画中 (在右侧图上滑拽)' : '开启手绘涂鸦线'}
                          </button>

                          {drawingMode && (
                            <div className="flex items-center gap-2 flex-grow">
                              <input
                                type="color"
                                value={brushColor}
                                onChange={(e) => setBrushColor(e.target.value)}
                                className="w-5 h-5 border border-black/10 bg-transparent rounded-none cursor-pointer"
                                title="色彩画笔"
                              />
                              <input
                                type="range"
                                min="2"
                                max="25"
                                value={brushSize}
                                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                                className="w-20 tracking-normal accent-neutral-950"
                                title="线宽控制"
                              />
                              <span className="text-[10.5px] font-mono text-neutral-500 font-bold">{brushSize}px</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Modern Watermark & Font Typography overlays */}
                      <div className="border-t border-black/5 pt-4 space-y-3">
                        <h4 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">4. 雅致水印与文字拓印 (微软雅黑字体)</h4>
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editorText}
                            onChange={(e) => setEditorText(e.target.value)}
                            placeholder="键入水印文本以印刻在图像上方..."
                            className="w-full border border-black/15 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-950 text-neutral-950"
                          />
                          
                          {editorText && (
                            <div className="bg-[#f0ede4]/40 p-3.5 space-y-3.5 text-xs">
                              <div className="grid grid-cols-2 gap-3.5">
                                <div>
                                  <label className="block text-[8px] font-bold text-neutral-400 mb-1">水平定位 X% (目前: {editorTextX}%)</label>
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={editorTextX}
                                    onChange={(e) => setEditorTextX(parseInt(e.target.value))}
                                    className="w-full accent-neutral-950"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] font-bold text-neutral-400 mb-1">垂直定位 Y% (目前: {editorTextY}%)</label>
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={editorTextY}
                                    onChange={(e) => setEditorTextY(parseInt(e.target.value))}
                                    className="w-full accent-neutral-950"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3.5 items-center">
                                <div className="flex items-center gap-2">
                                  <label className="text-[9px] font-bold text-neutral-500 font-mono">字号</label>
                                  <input
                                    type="number"
                                    min="10"
                                    max="120"
                                    value={editorTextSize}
                                    onChange={(e) => setEditorTextSize(parseInt(e.target.value) || 24)}
                                    className="w-14 border border-black/10 bg-white p-1 text-xs"
                                  />
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="text-[9px] font-bold text-neutral-500 font-mono">颜色</label>
                                  <input
                                    type="color"
                                    value={editorTextColor}
                                    onChange={(e) => setEditorTextColor(e.target.value)}
                                    className="w-5 h-5 border border-black/10 bg-transparent rounded-none cursor-pointer"
                                  />
                                  <span className="text-[9px] font-mono text-neutral-500 uppercase">{editorTextColor}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-6 border-t border-black/10">
                      <button
                        onClick={handleDownloadCanvas}
                        disabled={!editorImage}
                        className="w-full bg-neutral-950 hover:bg-neutral-800 disabled:opacity-40 text-white font-bold text-xs py-3.5 tracking-widest uppercase cursor-pointer flex items-center justify-center gap-2 font-bold"
                      >
                        <Download size={13} />
                        <span>导出并打包下载高保真 JPG 数据图像</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Intertwined Interactive Canvas Visualizer */}
                  <div className="lg:col-span-7 bg-white border border-black/10 p-5 shadow-sm flex flex-col justify-between min-h-[460px]">
                    <div className="text-[10px] font-bold text-neutral-600 tracking-widest uppercase font-mono border-b border-black/10 pb-2.5 mb-4 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Palette size={13} className="text-neutral-500" />
                        <span>高清画室编辑结果蓝图</span>
                      </div>
                      {editorImage && (
                        <span className="text-[8px] font-mono bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 uppercase tracking-wider font-bold">
                          实时沙盒渲染
                        </span>
                      )}
                    </div>

                    <div className="flex-1 flex items-center justify-center py-6 bg-neutral-50/50 border border-dashed border-black/10 overflow-auto min-h-[280px]">
                      {editorImage ? (
                        <div className="relative max-w-full">
                          <canvas
                            ref={canvasRef}
                            onMouseDown={handleStartDrawing}
                            onMouseMove={handleDrawing}
                            onMouseUp={handleStopDrawing}
                            onMouseLeave={handleStopDrawing}
                            className={`shadow-md border border-black/10 bg-white max-w-full ${
                              drawingMode ? 'cursor-crosshair' : 'cursor-default'
                            }`}
                          />
                          {drawingMode && (
                            <div className="absolute bottom-2 left-2 bg-rose-600 text-white text-[8px] px-1.5 py-0.5 tracking-wider uppercase font-bold font-mono">
                              手绘涂鸦已激活
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center font-sans py-16 text-neutral-450">
                          <Palette size={32} className="mx-auto text-neutral-300 mb-3.5" />
                          <h5 className="font-serif italic font-semibold text-neutral-800 text-sm">画布当前处于静置状态</h5>
                          <p className="text-[10px] mt-1 text-neutral-450 font-sans max-w-sm leading-relaxed">
                            请在上方 “创意画作展示栏” 中一键点击 “导入编辑画布”，或者上传您的本地摄影，以便在这里通过旋转、色调、画笔和微软雅黑拓字进行无限编辑。
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Section C: AI Draw Edit Advisor Workspace */}
                    <div className="mt-6 pt-5 border-t border-black/10 space-y-4">
                      <div className="flex items-center gap-1.5 pb-2 border-b border-black/5">
                        <Sparkles size={13} className="text-emerald-700" />
                        <h4 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">05.C • 大师级 AI 智能修图评鉴助理</h4>
                      </div>

                      <div className="space-y-3.5">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={aiEditPrompt}
                            onChange={(e) => setAiEditPrompt(e.target.value)}
                            className="flex-1 border border-black/15 bg-white px-3 py-2 text-xs focus:outline-none focus:border-neutral-950 text-neutral-950"
                            placeholder="告诉 AI 您的修饰诉求（如色度、景调变化、提示词重写、审美建议）..."
                          />
                          <button
                            onClick={handleAiEditAdvice}
                            disabled={aiEditLoading || !editorImage}
                            className="bg-neutral-900 border border-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-4 py-2 uppercase tracking-wider cursor-pointer disabled:opacity-40 font-bold"
                          >
                            {aiEditLoading ? '专家正在赏鉴分析中...' : '提交修图评鉴'}
                          </button>
                        </div>

                        {aiEditResult && (
                          <div className="bg-[#fcfbf7] border border-black/10 p-4 font-sans text-xs text-neutral-800 leading-relaxed whitespace-pre-wrap max-h-[180px] overflow-y-auto relative text-left">
                            <div className="sticky top-0 bg-[#fcfbf7] border-b border-black/5 pb-1 mb-2 flex justify-between items-center text-[9px] text-neutral-450 uppercase font-mono font-bold">
                              <span>AI 设计顾问专属报告与双语 Prompts 副本</span>
                              <button
                                onClick={() => handleCopyToClipboard(aiEditResult, 'ai_edit_copy')}
                                className="hover:text-black focus:text-emerald-700 uppercase tracking-wide cursor-pointer font-bold"
                              >
                                {copiedStates['ai_edit_copy'] ? '已复制' : '复制此修图企划'}
                              </button>
                            </div>
                            {aiEditResult}
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            )}

            {/* TAB 6: PROMPT OPTIMIZER WORKSPACE */}
            {activeTab === 'prompt' && (
              <div className="space-y-8 animate-fade-in" id="prompt-workspace">
                
                {/* Intro banner styled like news editorial column */}
                <div className="bg-[#fcfbf7] border border-black/10 p-6 shadow-sm">
                  <div className="flex items-center gap-2 pb-3.5 border-b border-black/10 mb-4">
                    <Brain size={18} className="text-neutral-900" />
                    <h3 className="font-serif italic font-semibold text-lg text-neutral-900">06 • AI 提示词智能优化与黄金重塑</h3>
                  </div>
                  <p className="text-xs text-neutral-500 leading-relaxed max-w-4xl">
                    针对不完善、模糊或片面的极简提示词，本工具调用大语言模型进行高维意图识别、上下文补全、逻辑架构重组及领域名词规范化。
                    重塑后的提示词将具备<strong>明确的目标指向</strong>、<strong>完整的执行条件</strong>和<strong>具体的操作步骤与可衡量指标</strong>，且始终忠实并锚定您最初的核心原意。
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left Column: Input Prompt & Workspace Presets */}
                  <div className="lg:col-span-5 bg-[#fcfbf7] border border-black/10 p-6 flex flex-col justify-between space-y-6" id="prompt-creator-controls">
                    <div className="space-y-6">
                      
                      {/* Section 1: Choose Domain / Category */}
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest mb-3 font-mono">1. 指明你的提示词领域场景</label>
                        <div className="grid grid-cols-2 gap-2" id="prompt-domain-grid">
                          {[
                            { id: 'tech', label: '💻 技术开发指令', type: 'tech' },
                            { id: 'debug', label: '🛠️ 问题解决请求', type: 'debug' },
                            { id: 'content', label: '📝 内容创作需求', type: 'content' },
                            { id: 'general', label: '🌟 通用任务优化', type: 'general' }
                          ].map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => loadPromptPreset(cat.type as any)}
                              className={`p-2.5 border text-left text-xs transition-all cursor-pointer truncate ${
                                optPromptType === cat.type
                                  ? 'bg-neutral-950 font-semibold text-white border-neutral-950'
                                  : 'bg-white border-black/10 text-neutral-700 hover:bg-neutral-50'
                              }`}
                            >
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Section 2: Input Textarea */}
                      <div className="border-t border-black/5 pt-4">
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-widest font-mono">2. 输入不够严密的原始提示词</label>
                          <button
                            onClick={() => setOptRawPrompt('')}
                            className="text-[9px] text-neutral-400 hover:text-rose-700 tracking-wider font-bold cursor-pointer"
                          >
                            清空内容
                          </button>
                        </div>
                        
                        <textarea
                          value={optRawPrompt}
                          onChange={(e) => setOptRawPrompt(e.target.value)}
                          className="w-full h-48 border border-black/15 bg-white p-3.5 text-xs focus:outline-none focus:border-neutral-950 text-neutral-950 leading-relaxed font-sans"
                          placeholder="例如: 帮我写个排序算法，或是微信朋友圈文案大纲..."
                        />
                        
                        {/* Preset Quick links */}
                        <div className="mt-2.5 flex items-center flex-wrap gap-2 text-[10px] text-neutral-400">
                          <span className="font-bold uppercase tracking-wider text-[8px] text-neutral-400 font-mono">点击试用经典示例:</span>
                          <button
                            onClick={() => {
                              setOptPromptType('tech');
                              setOptRawPrompt('我想实现一个快速排序（Quick Sort）函数，用 typescript 写。希望能有较好的性能。');
                            }}
                            className="underline hover:text-black transition-colors cursor-pointer"
                          >
                            Typescript快排
                          </button>
                          <span className="opacity-30">|</span>
                          <button
                            onClick={() => {
                              setOptPromptType('debug');
                              setOptRawPrompt('我的 Node.js 网页加载超级慢，CPU 偶尔飙高，怎么找出哪里慢，该怎么解决？');
                            }}
                            className="underline hover:text-black transition-colors cursor-pointer"
                          >
                            Node性能排查
                          </button>
                          <span className="opacity-30">|</span>
                          <button
                            onClick={() => {
                              setOptPromptType('content');
                              setOptRawPrompt('帮我写一个推销人机工学机械键盘的微信朋友圈广告文案，要幽默有趣。');
                            }}
                            className="underline hover:text-black transition-colors cursor-pointer"
                          >
                            机械键盘推销
                          </button>
                        </div>
                      </div>

                      {/* Section 3: Professional terms corrector info panel */}
                      <div className="border-t border-black/5 pt-4 bg-[#f0ede4]/20 p-3 flex gap-2">
                        <Sparkles size={14} className="text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-[10px] text-neutral-600 space-y-0.5 leading-normal">
                          <p className="font-bold">系统底层增强链 (Cognitive Enhancement Chain):</p>
                          <p>将智能提炼真实目标，矫正白话为权威术语，重构逻辑并配置严密边界，使回答质量产生阶跃。</p>
                        </div>
                      </div>

                    </div>

                    {/* Action Button */}
                    <div className="border-t border-black/10 pt-4 mt-6">
                      <button
                        onClick={handleOptimizePrompt}
                        disabled={optLoading || !optRawPrompt.trim()}
                        className="w-full bg-neutral-950 hover:bg-neutral-800 disabled:opacity-40 text-white font-bold text-xs py-3.5 tracking-widest uppercase cursor-pointer flex items-center justify-center gap-2"
                      >
                        {optLoading ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>正在智能重塑与黄金重组中...</span>
                          </>
                        ) : (
                          <>
                            <Brain size={13} />
                            <span>开始智能深度优化极简提示词</span>
                          </>
                        )}
                      </button>
                      
                      {optError && (
                        <div className="mt-3 bg-rose-50 text-rose-800 border-l-2 border-rose-600 p-3 text-[11px] font-sans">
                          {optError}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Comparison Display & Final Results Dashboard */}
                  <div className="lg:col-span-7 bg-white border border-black/10 p-5 shadow-sm flex flex-col justify-between min-h-[520px]" id="prompt-output-dashboard">
                    
                    <div>
                      {/* Result Header */}
                      <div className="text-[10px] font-bold text-neutral-600 tracking-widest uppercase font-mono border-b border-black/10 pb-2.5 mb-4 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Check size={13} className="text-emerald-650" />
                          <span>优化前后对比与多维度解析报告</span>
                        </div>
                        {optResult && (
                          <span className="text-[8px] font-mono bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 uppercase tracking-wider font-bold">
                            重塑完成 (A+ Quality)
                          </span>
                        )}
                      </div>

                      {/* Not Started / Loading States */}
                      {!optResult && !optLoading && (
                        <div className="text-center font-sans py-24 text-neutral-450 h-full flex flex-col justify-center items-center">
                          <Brain size={42} className="text-neutral-200 mb-4" />
                          <h5 className="font-serif italic font-semibold text-neutral-800 text-sm">提示词引擎闲置中</h5>
                          <p className="text-[10px] mt-1 text-neutral-450 font-sans max-w-sm leading-relaxed">
                            请在左侧指明所属场景，输入一段简短或不严密的原始提示词，随后点击“开始智能深度优化”按钮。
                            AI 指令工程系统将为你瞬间转换出逻辑严密、细节饱满的学术级黄金提示词！
                          </p>
                        </div>
                      )}

                      {optLoading && (
                        <div className="text-center font-sans py-24 text-neutral-450 h-full flex flex-col justify-center items-center">
                          <div className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mb-4"></div>
                          <h5 className="font-serif italic font-semibold text-neutral-800 text-sm">正在提炼用户本真诉求...</h5>
                          <p className="text-[10px] mt-1 text-neutral-450 font-sans max-w-sm leading-relaxed animate-pulse">
                            正在开展意图精确分析 &rarr; 规范专业术语 &rarr; 结构化封包封装 &rarr; 生产黄金指令...
                          </p>
                        </div>
                      )}

                      {/* Actual Optimized Results Display */}
                      {optResult && (
                        <div className="space-y-6 animate-fade-in text-left">
                          
                          {/* Comparison Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                            
                            {/* Raw Prompt before */}
                            <div className="md:col-span-5 bg-neutral-50/70 border border-black/10 p-4 relative">
                              <span className="absolute top-2 right-2 text-[8px] font-mono tracking-wider font-bold bg-neutral-200 text-neutral-700 px-1.5 py-0.5 uppercase">
                                原始输入 (不完善)
                              </span>
                              <h6 className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider font-mono mb-2">Before • 模糊粗糙</h6>
                              <div className="text-xs text-neutral-500 font-mono italic max-h-36 overflow-y-auto leading-relaxed whitespace-pre-wrap">
                                "{optRawPrompt}"
                              </div>
                              <div className="mt-3.5 pt-3 border-t border-dashed border-black/10 text-[9.5px] text-rose-700 font-sans leading-normal flex gap-1.5">
                                <AlertTriangle size={11} className="shrink-0 mt-0.5" />
                                <span>诊断缺陷：缺乏具体系统角色设定、缺乏前置边界约束、缺少明确执行步骤的输出格式规定。</span>
                              </div>
                            </div>

                            {/* Pointer Arrow */}
                            <div className="hidden md:flex md:col-span-1 items-center justify-center">
                              <span className="text-xl text-neutral-400 font-serif font-bold">&rarr;</span>
                            </div>

                            {/* Optimized Prompt after */}
                            <div className="md:col-span-6 bg-[#fcfbf7] border border-neutral-800 p-4 relative">
                              <span className="absolute top-2 right-2 text-[8px] font-mono tracking-wider font-bold bg-emerald-600 text-white px-1.5 py-0.5 uppercase">
                                黄金重塑 (已增强)
                              </span>
                              <h6 className="text-[9px] font-bold text-neutral-800 uppercase tracking-wider font-mono mb-2">After • 专业严密</h6>
                              <div className="text-xs text-neutral-800 font-sans font-medium bg-white border border-black/5 p-2 max-h-36 overflow-y-auto leading-relaxed whitespace-pre-wrap select-all">
                                {optResult.optimizedPrompt}
                              </div>
                              <div className="mt-3.5 pt-2 border-t border-dashed border-black/10 flex justify-between items-center text-[9.5px]">
                                <span className="text-emerald-700 font-bold">优势：高级架构重写，自带质量校验。</span>
                                <button
                                  onClick={() => handleCopyToClipboard(optResult.optimizedPrompt, 'optimized_prompt')}
                                  className="text-[9px] bg-neutral-900 hover:bg-neutral-800 text-white px-1.5 py-0.5 uppercase tracking-wider font-bold cursor-pointer flex items-center gap-0.5"
                                >
                                  {copiedStates['optimized_prompt'] ? '已复制' : '复制此项'}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Analysis and supplementations details */}
                          <div className="bg-neutral-50 border border-black/10 p-5 space-y-4">
                            <h4 className="text-[10px] font-bold text-neutral-800 uppercase tracking-widest font-mono border-b border-black/10 pb-2 flex items-center gap-1.5">
                              <Sliders size={12} className="text-neutral-600" />
                              <span>4 维度系统增强专报</span>
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                              
                              {/* Quadrant 1: Intent Recognition */}
                              <div className="space-y-1">
                                <h5 className="font-bold text-neutral-800 flex items-center gap-1 text-[11px]">
                                  <span className="inline-block w-1.5 h-1.5 bg-neutral-900 rounded-full"></span>
                                  1. 原始意图捕获 (Intent)
                                </h5>
                                <p className="text-[11.5px] text-neutral-600 pl-2.5 font-sans">
                                  {optResult.intent}
                                </p>
                              </div>

                              {/* Quadrant 2: Context supplementation */}
                              <div className="space-y-1">
                                <h5 className="font-bold text-neutral-800 flex items-center gap-1 text-[11px]">
                                  <span className="inline-block w-1.5 h-1.5 bg-neutral-900 rounded-full"></span>
                                  2. 科学上下文补充 (Context)
                                </h5>
                                <p className="text-[11.5px] text-neutral-600 pl-2.5 font-sans">
                                  {optResult.context}
                                </p>
                              </div>

                              {/* Quadrant 3: Logical Structure Explanation */}
                              <div className="space-y-1">
                                <h5 className="font-bold text-neutral-800 flex items-center gap-1 text-[11px]">
                                  <span className="inline-block w-1.5 h-1.5 bg-neutral-900 rounded-full"></span>
                                  3. 逻辑结构重构方案 (Structure)
                                </h5>
                                <p className="text-[11.5px] text-neutral-600 pl-2.5 font-sans">
                                  {optResult.logicalStructure}
                                </p>
                              </div>

                              {/* Quadrant 4: Terminology correctness */}
                              <div className="space-y-1">
                                <h5 className="font-bold text-neutral-800 flex items-center gap-1 text-[11px]">
                                  <span className="inline-block w-1.5 h-1.5 bg-neutral-900 rounded-full"></span>
                                  4. 专业术语标准化 (Nomenclatures)
                                </h5>
                                <p className="text-[11.5px] text-neutral-600 pl-2.5 font-sans">
                                  {optResult.professionalTerms}
                                </p>
                              </div>

                            </div>
                          </div>

                          {/* Section C: Real World Execution Guide and Quality indicators */}
                          <div className="bg-[#fcfbf7] border border-black/10 p-5 space-y-3">
                            <div className="flex items-center gap-1.5 pb-2 border-b border-black/5">
                              <HelpCircle size={13} className="text-neutral-700" />
                              <h5 className="text-[10px] font-bold text-neutral-700 uppercase tracking-widest font-mono">5. 实测运行保障 & 可测量效果预期</h5>
                            </div>
                            <div className="text-[11.5px] text-neutral-600 font-sans leading-relaxed whitespace-pre-wrap">
                              {optResult.executionGuide}
                            </div>
                          </div>

                        </div>
                      )}

                    </div>

                    {/* Integrated Hot Actions */}
                    {optResult && (
                      <div className="mt-8 pt-4 border-t border-black/10 flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={runOptimizedInChat}
                          className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs py-3 uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Send size={12} fill="currentColor" />
                          <span>一键传入“智能对话”测试</span>
                        </button>
                        
                        {optPromptType === 'content' && (
                          <button
                            onClick={runOptimizedInImageLab}
                            className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs py-3 uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
                          >
                            <ImageIcon size={12} />
                            <span>一键传入“AI图像创作”成画</span>
                          </button>
                        )}
                        
                        <button
                          onClick={() => handleCopyToClipboard(optResult.optimizedPrompt, 'optimized_prompt')}
                          className="px-5 bg-white hover:bg-neutral-50 border border-black/15 text-neutral-800 font-bold text-xs py-3 uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Copy size={12} />
                          <span>{copiedStates['optimized_prompt'] ? '已复制成功' : '复制终极提示词'}</span>
                        </button>
                      </div>
                    )}

                  </div>
                </div>

              </div>
            )}

          </div>
        </main>

        {/* Majestic Footer styled exactly from traditional editorial terms and copy blocks */}
        <footer className="border-t border-black bg-white mt-12 py-8 text-xs text-neutral-500 font-sans" id="main-footer">
          <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <span className="opacity-75 tracking-tight">交互式 AI 探索沙盒专报 &copy; 2026 观察者传媒集团 (Observer Media Group). 保留所有权利。</span>
            <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono uppercase text-[10px] tracking-wider text-neutral-700 font-bold">
              <span>第 12 卷</span>
              <span>&bull;</span>
              <span>服务使用说明与契约公约</span>
              <span>&bull;</span>
              <span>系统历史记录器</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
