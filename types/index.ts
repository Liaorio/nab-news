/**
 * 代表单条新闻的数据结构
 */
export interface NewsItem {
  title: string;       // 新闻标题
  summary: string;     // 新闻摘要或内容主体
  publishedAt: string; // 发布时间 (ISO 字符串)
  source: string;      // 来源媒体/作者 (如 ESPN, Shams Charania)
  url?: string;        // 原始新闻链接 (可选)
}

/**
 * 统一的 API 响应格式
 */
export interface ApiResponse<T = any> {
  success: boolean;    // 是否成功
  data?: T;            // 成功时返回的数据
  error?: string;      // 失败时返回的错误信息
}

/**
 * 处理文案接口的请求体结构
 */
export interface ProcessNewsRequest {
  news: string;        // 待处理的新闻文本内容
}

/**
 * 处理文案接口的响应结构
 */
export interface ProcessNewsResponse {
  result: string;      // Ollama 转换后的小红书文案
}

/**
 * 完整 Agent 工作流的响应结构
 */
export interface AgentRunResponse {
  news: NewsItem[];    // 获取到的新闻列表
  processed: string;   // 转换后的小红书总文案
}
