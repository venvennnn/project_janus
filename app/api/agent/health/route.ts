export async function GET() {
  const key = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  return Response.json({
    agent: 'chatgpt',
    status: key && model ? 'connected' : 'off',
  });
}
