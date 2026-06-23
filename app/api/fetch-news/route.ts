import { NextRequest, NextResponse } from 'next/server';
import { fetchNbaNews } from '@/lib/services';
import { ApiResponse, NewsItem } from '@/types';

// 强制将路由设为动态（Next.js 15 默认 GET 不缓存，这里显式标注以利于维护）
export const dynamic = 'force-dynamic';

/**
 * GET /api/fetch-news
 * 用于获取 NBA 的 Shams Charania 新闻列表（支持 Mock 模式）
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<NewsItem[]>>> {
  try {
    // 调用封装好的新闻获取服务
    const news = await fetchNbaNews();
    
    // 返回统一的响应格式
    return NextResponse.json({
      success: true,
      data: news,
    }, { status: 200 });
  } catch (error: any) {
    console.error('[API Fetch News Error]', error);
    
    return NextResponse.json({
      success: false,
      error: error.message || '服务器内部错误，获取 NBA 新闻失败',
    }, { status: 500 });
  }
}
