import { authenticateMcpToken, extractBearerOrQueryToken } from "@/lib/mcp-auth";
import { buildCorsHeaders, handleMcpHttpPost } from "@/lib/mcp-server";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function GET() {
  // Per MCP Streamable HTTP spec, return 405 when server uses POST-only stateless JSON-RPC
  return Response.json(
    {
      name: "olympia-3d-mcp",
      transport: "streamable-http",
      message: "Use POST with JSON-RPC 2.0 payload and Authorization: Bearer <token> or /api/mcp/<token>",
    },
    { status: 405, headers: { ...buildCorsHeaders(), Allow: "POST, DELETE, OPTIONS" } }
  );
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function POST(request: Request) {
  const token = extractBearerOrQueryToken(request);
  const user = await authenticateMcpToken(token);

  if (!user) {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32001,
          message: "Unauthorized: Invalid or missing Olympia 3D MCP token.",
        },
      },
      { status: 401, headers: buildCorsHeaders() }
    );
  }

  return handleMcpHttpPost(request, user);
}
