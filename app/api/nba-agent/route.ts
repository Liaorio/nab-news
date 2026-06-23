import { NextRequest, NextResponse } from 'next/server';
import { fetchNbaNews, processNewsWithOllama } from '@/lib/services';
import { ApiResponse, AgentRunResponse } from '@/types';

// 强制路由为动态，防止数据被静态缓存
export const dynamic = 'force-dynamic';

/**
 * GET /api/nba-agent
 * 功能: 主工作流。串联整个流程 (获取新闻 -> 格式化拼装 -> 调用大模型翻译与改写 -> 返回结果)
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<AgentRunResponse>>> {
  try {
    // 1. 获取 Shams Charania NBA 新闻
    const news = await fetchNbaNews();

    if (!news || news.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          news: [],
          processed: '当前没有获取到任何 Shams NBA 新闻，无需生成文案。',
        },
      }, { status: 200 });
    }

    // 2. 将所有新闻格式化组合成一段文本输入，以便让大模型统一整理
    const formattedNewsText = news
      .map((item, index) => {
        return `[新闻 #${index + 1}]\n标题: ${item.title}\n来源: ${item.source}\n时间: ${item.publishedAt}\n摘要: ${item.summary}`;
      })
      .join('\n\n---\n\n');

    // 3. 调用本地 Ollama 服务，改写成合并的小红书推文文案
    const processedText = await processNewsWithOllama(formattedNewsText);

    // 4. 统一格式输出
    return NextResponse.json({
      success: true,
      data: {
        news,
        processed: processedText,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error('[API NBA Agent Workflow Error]', error);

    return NextResponse.json({
      success: false,
      error: error.message || 'NBA Agent 工作流执行期间出现故障',
    }, { status: 500 });
  }
}
