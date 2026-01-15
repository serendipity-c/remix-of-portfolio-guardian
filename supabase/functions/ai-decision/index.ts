import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation
interface RequestBody {
  data: unknown;
}

function validateRequest(body: unknown): { valid: true; data: unknown } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a valid JSON object' };
  }

  const { data } = body as RequestBody;

  if (data === undefined) {
    return { valid: false, error: 'Missing "data" field' };
  }

  // Limit data size to prevent abuse (max 100KB when stringified)
  const dataStr = JSON.stringify(data);
  if (dataStr.length > 100000) {
    return { valid: false, error: 'Data payload too large (max 100KB)' };
  }

  return { valid: true, data };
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

    const { data } = validation;
    const DASHSCOPE_API_KEY = Deno.env.get('DASHSCOPE_API_KEY');

    if (!DASHSCOPE_API_KEY) {
      console.error('DASHSCOPE_API_KEY is not configured');
      return new Response(JSON.stringify({ error: 'AI service not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('AI decision request received, processing with Qwen...');

    const systemPrompt = `你是一位专业的私人投资助理，专门服务于时间碎片化的专业人士（如医生、教师、科研人员）。

你的核心任务是：
1. 整合所有市场信息（股价、新闻、机构动态、股东变动等）
2. 输出简洁明了的操作建议
3. 让用户在30秒内完成投资决策

重要原则：
- 只给结论，不解释复杂分析过程
- 建议必须可执行（买入/卖出/持有/加仓/减仓/观望）
- 用一句话说明原因
- 突出紧急事项

请根据提供的数据，输出JSON格式的决策建议。`;

    const userPrompt = `请分析以下持仓数据，给出投资建议：

${JSON.stringify(data, null, 2)}

请返回如下JSON格式（注意：必须是纯JSON，不要添加任何其他文字）：
{
  "marketOverview": "一句话描述市场/持仓整体情况",
  "portfolioAdvice": "一句话给出投资组合操作建议",
  "decisions": [
    {
      "symbol": "股票代码",
      "name": "股票名称",
      "action": "buy/add/hold/reduce/sell/watch其中之一",
      "confidence": 0-100的置信度数字,
      "reason": "一句话说明建议原因",
      "urgency": "immediate/today/week/none其中之一",
      "keyFactors": ["关键因素1", "关键因素2"]
    }
  ],
  "urgentAlerts": [
    {
      "message": "紧急提醒内容",
      "action": "建议操作",
      "severity": "critical或warning"
    }
  ]
}`;

    const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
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
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: '请求过于频繁，请稍后再试' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 401) {
        return new Response(JSON.stringify({ error: 'API密钥无效或已过期' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('Qwen API error:', response.status, errorText);
      return new Response(JSON.stringify({ error: 'AI服务暂时不可用' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || '';

    console.log('AI response received, parsing...');

    // 尝试解析JSON
    try {
      // 提取JSON部分（可能被markdown代码块包裹）
      let jsonContent = content;
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonContent = jsonMatch[1].trim();
      }
      
      const result = JSON.parse(jsonContent);
      
      console.log('AI decision completed successfully with Qwen');
      
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.log('Raw content:', content);
      
      // 返回原始内容让前端处理
      return new Response(JSON.stringify({ 
        error: 'Parse error',
        rawContent: content 
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('AI decision error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
