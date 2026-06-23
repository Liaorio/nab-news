import { NewsItem } from '@/types';

// Perigon API 的基础请求地址
const PERIGON_API_URL = 'https://api.perigon.io/v1/articles/all';

// 本地 Ollama 服务的 API 地址和模型配置
const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const OLLAMA_MODEL = 'qwen2.5:7b';

/**
 * 模拟的 Shams Charania 篮球新闻数据，用于开发和测试阶段（当 Perigon API Key 未设置时）
 */
const MOCK_NEWS: NewsItem[] = [
  {
    title: 'Shams: Anthony Davis and Lakers Agree to Max Contract Extension',
    summary: 'ESPN NBA insider Shams Charania reports that Anthony Davis and the Los Angeles Lakers have agreed on a three-year, $186 million maximum contract extension. The deal keeps the superstar big man in Los Angeles through the 2027-2028 season.',
    publishedAt: new Date().toISOString(),
    source: 'ESPN / Shams Charania',
    url: 'https://example.com/ Davis-extension'
  },
  {
    title: 'Shams: Paul George Plans to Sign with Philadelphia 76ers',
    summary: 'According to Shams Charania, free-agent forward Paul George has committed to signing a four-year, $212 million maximum contract with the Philadelphia 76ers. George joins Joel Embiid and Tyrese Maxey to form a formidable big three in the East.',
    publishedAt: new Date(Date.now() - 3600000 * 2).toISOString(), // 2小时前
    source: 'The Athletic / Shams Charania',
    url: 'https://example.com/george-sixers'
  },
  {
    title: 'Shams: NBA Investigating Player Participation Policy Compliance',
    summary: 'The NBA is opening an investigation into several franchises regarding player resting and compliance with the Player Participation Policy (PPP). Specifically, inquiries are focused on early-season game absences of key superstars, per sources.',
    publishedAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1天前
    source: 'ESPN / Shams Charania',
    url: 'https://example.com/nba-investigation'
  }
];

/**
 * 获取 NBA 新闻数据
 * @returns 统一的新闻条目数组
 */
export async function fetchNbaNews(): Promise<NewsItem[]> {
  const apiKey = process.env.PERIGON_API_KEY;

  // 如果没有配置 API Key 或者是默认的占位值，则使用模拟数据
  if (!apiKey || apiKey === 'your_perigon_api_key_here') {
    console.log('[Fetch News] PERIGON_API_KEY 未设置或使用占位符，切换到本地 Mock 数据模式');
    return MOCK_NEWS;
  }

  console.log('[Fetch News] 正在调用 Perigon API 获取 NBA 新闻...');
  
  try {
    const url = new URL(PERIGON_API_URL);
    // 配置 Perigon API 搜索参数
    url.searchParams.append('apiKey', apiKey);
    url.searchParams.append('q', 'Shams Charania NBA'); // 搜索关于 Shams Charania 的 NBA 新闻
    url.searchParams.append('sortBy', 'date');          // 按日期降序
    url.searchParams.append('size', '5');               // 限制获取 5 条，避免数据量过大
    url.searchParams.append('language', 'en');           // 只抓取英文源，随后用大模型翻译
    url.searchParams.append('showReprints', 'false');
    url.searchParams.append('showNumResults', 'true');
    url.searchParams.append('page', '0');

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 }, // 缓存一分钟
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Perigon API 请求失败: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const articles = result.articles || [];

    // 格式化 Perigon 的返回数据，并补充容错默认值
    return articles.map((article: any) => ({
      title: article.title || '无标题',
      summary: article.description || article.content || '无内容摘要',
      publishedAt: article.pubDate || new Date().toISOString(),
      source: article.source?.name || article.source?.domain || 'Perigon News',
      url: article.url || '',
    }));
  } catch (error: any) {
    console.error('[Fetch News] 获取 Perigon 新闻时捕获到错误:', error.message || error);
    // 在 API 失败时，我们也可以选择降级到 Mock 数据，这里我们选择抛出错误，让上层路由处理
    throw new Error(`获取 NBA 新闻失败: ${error.message || error}`);
  }
}

/**
 * 调用本地 Ollama 服务，利用大模型将新闻处理成小红书文案
 * @param newsText 拼接好的新闻文本
 * @returns 转换后的小红书风格文案
 */
export async function processNewsWithOllama(newsText: string): Promise<string> {
  console.log('[Process News] 正在调用本地 Ollama 生成小红书风格文案...');

  try {
    // 英文 System Prompt 用来指导 Qwen 翻译并改写成小红书风格
    const systemPrompt = `You are a professional social media editor. Your task is to rewrite the provided English NBA news into a Chinese XiaoHongShu (Redbook) style post. 
Follow these guidelines:
1. Translate and summarize the key facts accurately into Chinese.
2. The tone must be highly energetic, engaging, interactive, and friendly.
3. Use emojis liberally to separate points and add visual interest (e.g. 🏀, 🔥, 🚀, 😱).
4. Break down the content into clear, bulleted sections with catchy sub-headings.
5. End the post with a call-to-action inviting followers to share their comments (e.g. "大家怎么看？欢迎评论区讨论！").
6. Include relevant hashtags at the very bottom (e.g. #NBA #篮球 #詹姆斯 #库里 #Shams #小红书).
7. Respond ONLY with the final Chinese post content. Do not include any meta-text, introductions, or explanations.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 秒超时

    const response = await fetch(OLLAMA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        system: systemPrompt,
        prompt: `Here is the NBA news today:\n\n${newsText}`,
        stream: false, // 禁用流式传输，一次性返回
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Ollama 响应失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.response) {
      throw new Error('Ollama 返回的数据中未包含 response 字段');
    }

    return data.response.trim();
  } catch (error: any) {
    console.error('[Process News] 调用 Ollama 时捕获到错误:', error);
    
    // 如果是网络连接拒绝 (ECONNREFUSED) 或超时中止错误，给出针对性的友好提示
    if (error.name === 'AbortError') {
      throw new Error('本地 Ollama 模型生成超时，请确保本地 Ollama 运转正常。');
    }
    if (error.message && error.message.includes('fetch failed')) {
      throw new Error('无法连接到本地 Ollama 服务。请确保 Ollama 正在运行于 http://localhost:11434，并且已执行过 `ollama run qwen2.5:7b`。');
    }
    
    throw new Error(`本地大模型文案生成失败: ${error.message || error}`);
  }
}
