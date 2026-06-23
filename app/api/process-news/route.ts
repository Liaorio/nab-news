import { NextRequest, NextResponse } from 'next/server';
import { processNewsWithOllama } from '@/lib/services';
import { ApiResponse, ProcessNewsResponse } from '@/types';

/**
 * POST /api/process-news
 * 输入: JSON { news: string }
 * 输出: JSON { success: true, data: { result: string } }
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ProcessNewsResponse>>> {
  try {
    // 尝试解析并捕获可能的 JSON 解析异常
    const body = await request.json().catch(() => null);
    
    // 输入校验：验证 news 字段是否为空
    if (!body || typeof body.news !== 'string' || !body.news.trim()) {
      return NextResponse.json({
        success: false,
        error: '参数校验失败：请在 JSON 请求体中提供有效的 "news" 字段',
      }, { status: 400 });
    }

    // 调用大模型生成文案
    const resultText = await processNewsWithOllama(body.news);

    return NextResponse.json({
      success: true,
      data: {
        result: resultText,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error('[API Process News Error]', error);

    return NextResponse.json({
      success: false,
      error: error.message || '处理新闻并生成文案时发生错误',
    }, { status: 500 });
  }
}
