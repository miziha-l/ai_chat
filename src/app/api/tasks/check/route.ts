import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const taskId = searchParams.get('taskId');

  if (!taskId) {
    return NextResponse.json({ error: 'Missing taskId' }, { status: 400 });
  }

  const apiKey = process.env.ZHIPU_API_KEY || '17646506d396a5d45eb0c563e414c77c.Yn9vU96Wc4x9Hj5V';

  try {
    const res = await fetch(`https://open.bigmodel.cn/api/paas/v4/async-result/${taskId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      }
    });

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Task Check Error:', error);
    return NextResponse.json({ error: 'Failed to check task status' }, { status: 500 });
  }
}
