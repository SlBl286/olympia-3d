import { authenticateMcpToken } from "@/lib/mcp-auth";
import { buildCorsHeaders, handleMcpHttpPost } from "@/lib/mcp-server";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function GET() {
  return Response.json(
    {
      name: "olympia-3d-mcp",
      transport: "streamable-http",
      message: "MCP Streamable HTTP endpoint active. Send POST JSON-RPC 2.0 requests.",
    },
    { status: 405, headers: { ...buildCorsHeaders(), Allow: "POST, DELETE, OPTIONS" } }
  );
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function POST(request: Request, context: RouteContext) {
  const { token } = await context.params;
  const user = await authenticateMcpToken(token);

  if (!user) {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32001,
          message: "Unauthorized: Invalid or revoked Olympia 3D MCP token.",
        },
      },
      { status: 401, headers: buildCorsHeaders() }
    );
  }

  return handleMcpHttpPost(request, user);
}
