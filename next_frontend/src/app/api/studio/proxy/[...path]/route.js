import { forwardStudioRequest } from "@/lib/studioServer";

export async function GET(request, context) {
  const { path } = await context.params;
  return forwardStudioRequest(request, path);
}

export async function POST(request, context) {
  const { path } = await context.params;
  return forwardStudioRequest(request, path);
}

export async function PATCH(request, context) {
  const { path } = await context.params;
  return forwardStudioRequest(request, path);
}

export async function PUT(request, context) {
  const { path } = await context.params;
  return forwardStudioRequest(request, path);
}

export async function DELETE(request, context) {
  const { path } = await context.params;
  return forwardStudioRequest(request, path);
}
