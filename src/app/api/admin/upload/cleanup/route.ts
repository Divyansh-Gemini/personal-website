import { handleUnusedMediaCleanupRequest } from "@/lib/media/cleanup-route";

export async function POST(request: Request) {
  return handleUnusedMediaCleanupRequest(request);
}
