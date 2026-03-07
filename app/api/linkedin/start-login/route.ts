import { NextRequest, NextResponse } from "next/server";

const getBaseUrl = () => {
  const baseUrl = process.env.LINKEDIN_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Missing LINKEDIN_API_BASE_URL environment variable.");
  }

  return baseUrl.replace(/\/$/, "");
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const response = await fetch(`${getBaseUrl()}/linkedin/start-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error: data?.message || "Failed to start LinkedIn login.",
        },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error while starting LinkedIn login.",
      },
      { status: 500 },
    );
  }
}
