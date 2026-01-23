import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation
const VALID_ANALYSIS_TYPES = ['pre_market', 'post_market', 'strategy_optimize', 'realtime_alert'] as const;
type AnalysisType = typeof VALID_ANALYSIS_TYPES[number];

interface RequestBody {
  type: string;
  data: unknown;
}

function validateRequest(body: unknown): { valid: true; type: AnalysisType; data: unknown } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a valid JSON object' };
  }

  const { type, data } = body as RequestBody;

  if (!type || typeof type !== 'string') {
    return { valid: false, error: 'Missing or invalid "type" field' };
  }

  if (!VALID_ANALYSIS_TYPES.includes(type as AnalysisType)) {
    return { valid: false, error: `Invalid type. Must be one of: ${VALID_ANALYSIS_TYPES.join(', ')}` };
  }

  if (data === undefined) {
    return { valid: false, error: 'Missing "data" field' };
  }

  // Limit data size to prevent abuse (max 50KB when stringified)
  const dataStr = JSON.stringify(data);
  if (dataStr.length > 50000) {
    return { valid: false, error: 'Data payload too large (max 50KB)' };
  }

  return { valid: true, type: type as AnalysisType, data };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const validation = validateRequest(body);
    if (!validation.valid) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { type, data } = validation;

    // 支持多种AI服务：智谱AI或通义千问
    const ZHIPU_API_KEY = Deno.env.get('ZHIPU_API_KEY');
    const DASHSCOPE_API_KEY = Deno.env.get('DASHSCOPE_API_KEY');

    const aiProvider = ZHIPU_API_KEY ? 'zhipu' : 'dashscope';
    const apiKey = ZHIPU_API_KEY || DASHSCOPE_API_KEY;

    if (!apiKey) {
      throw new Error('AI API Key is not configured. Please set ZHIPU_API_KEY or DASHSCOPE_API_KEY');
    }

    console.log(`AI analysis request: type=${type}, provider=${aiProvider}`);

    let systemPrompt = '';
    let userPrompt = '';

    switch (type) {
      case 'pre_market':
        systemPrompt = `你是一位资深的金融分析师，专门为基金经理提供盘前预测分析。
你需要综合分析以下信息来给出今日开盘预测：
1. 昨日美股相关股票的表现
2. 国内重要财经新闻
3. 券商晨会观点
4. 网络财经大V观点

请给出：
- 大盘走势预测（看涨/看跌/震荡）
- 具体关注股票的开盘预测
- 主要利好/利空因素
- 今日操作建议

保持分析简洁专业，重点突出，便于快速阅读决策。`;
        userPrompt = JSON.stringify(data, null, 2);
        break;

      case 'post_market':
        systemPrompt = `你是一位资深的金融分析师，专门为基金经理提供盘后复盘分析。
你需要分析今日交易情况：
1. 持仓股票今日表现
2. 重要涨跌原因分析
3. 成交量异动分析
4. 当日重要消息面回顾

请给出：
- 今日操作回顾与评价
- 各股票涨跌原因分析
- 明日需关注的风险点
- 后续操作建议

保持分析客观专业，总结教训，提炼经验。`;
        userPrompt = JSON.stringify(data, null, 2);
        break;

      case 'strategy_optimize':
        systemPrompt = `你是一位资深的量化策略分析师，专门为基金经理优化投资策略。
基于历史交易数据和当前持仓，分析：
1. 策略有效性评估
2. 仓位配置建议
3. 止损止盈点位优化
4. 风险敞口分析

请给出：
- 当前策略评分（1-10分）
- 具体优化建议
- 调仓方案
- 风险提示

分析要量化具体，建议可执行。`;
        userPrompt = JSON.stringify(data, null, 2);
        break;

      case 'realtime_alert':
        systemPrompt = `你是一位专业的市场监控助手，负责分析实时市场异动。
当发现异常情况时，快速评估：
1. 异动性质（利好/利空/中性）
2. 影响程度
3. 建议操作

回复要简洁明了，适合快速阅读。`;
        userPrompt = JSON.stringify(data, null, 2);
        break;

      default:
        throw new Error(`Unknown analysis type: ${type}`);
    }

    let response: Response;
    let content: string;

    if (aiProvider === 'zhipu') {
      // 使用智谱AI API
      response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ZHIPU_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'glm-4-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Zhipu AI API error:', response.status, errorText);
        throw new Error(`Zhipu AI API error: ${response.status} - ${errorText}`);
      }

      const aiResponse = await response.json();
      content = aiResponse.choices?.[0]?.message?.content || '';
      console.log('AI analysis completed successfully with Zhipu AI');

    } else {
      // 使用通义千问API (DashScope)
      response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DASHSCOPE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'qwen-plus',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Qwen API error:', response.status, errorText);
        throw new Error(`Qwen API error: ${response.status} - ${errorText}`);
      }

      const aiResponse = await response.json();
      content = aiResponse.choices?.[0]?.message?.content || '';
      console.log('AI analysis completed successfully with Qwen');
    }

    return new Response(JSON.stringify({
      analysis: content,
      type,
      provider: aiProvider,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('AI analysis error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
