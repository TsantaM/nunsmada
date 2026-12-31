import { NextResponse } from "next/server";
import { getCharacterImage } from "@/lib/character-images";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const image = getCharacterImage(id);
  if (!image) {
    return NextResponse.json({ error: "Personnage inconnu" }, { status: 404 });
  }

  const body = typeof image.body === "string" ? image.body : new Uint8Array(image.body);
  return new NextResponse(body, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
